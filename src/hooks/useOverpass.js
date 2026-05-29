import { useState, useCallback, useRef } from 'react';
import { generateMockMetadata } from '@/data/mockDataFactory';
import { queueService } from '@/services/queueService';
import { getDemoFallbackPlaces, haversineKm, isNearShahdol } from '@/utils/demoPlaces';

// Only endpoints that actually work reliably from India
// overpass.openstreetmap.ru is ERR_CONNECTION_TIMED_OUT — removed
// maps.mail.ru returns 403 — removed
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

// Per-endpoint timeout — keep short so we fail fast and move on
const ENDPOINT_TIMEOUT_MS = 5000;

let _lastFetchController = null;

function normalizeName(value = '') {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function compatibleType(a, b) {
  if (!a || !b) return true;
  if (a === b) return true;
  return (a === 'government' && b === 'aadhaar') || (a === 'aadhaar' && b === 'government');
}

function findLiveOfficeMatch(nodeData, dbOffices) {
  const nodeId = String(nodeData.id || '');
  if (nodeId) {
    const exactIdMatch = dbOffices.find((office) => String(office.id) === nodeId);
    if (exactIdMatch) return exactIdMatch;
  }

  const lat = Number(nodeData.lat ?? nodeData.latitude);
  const lng = Number(nodeData.lng ?? nodeData.longitude);
  const nodeName = normalizeName(nodeData.name);

  let best = null;
  let bestDistance = Infinity;

  for (const office of dbOffices) {
    const officeLat = Number(office.lat ?? office.latitude);
    const officeLng = Number(office.lng ?? office.longitude);
    if (!Number.isFinite(officeLat) || !Number.isFinite(officeLng)) continue;

    const distance = Number.isFinite(lat) && Number.isFinite(lng)
      ? haversineKm(lat, lng, officeLat, officeLng)
      : Infinity;
    const officeName = normalizeName(office.name);
    const nameMatches = nodeName && officeName && (nodeName.includes(officeName) || officeName.includes(nodeName));
    const typeMatches = compatibleType(nodeData.type, office.type);

    if ((nameMatches || (typeMatches && distance <= 0.75)) && distance < bestDistance) {
      best = office;
      bestDistance = distance;
    }
  }

  return best;
}

function applyLiveOfficeData(place, match) {
  if (!match) return place;
  return {
    ...place,
    id: match.id,
    name: match.name || place.name,
    type: match.type || place.type,
    category: match.type || place.category,
    address: match.address || place.address,
    lat: match.lat ?? match.latitude ?? place.lat,
    lng: match.lng ?? match.longitude ?? place.lng,
    crowdLevel: match.crowdLevel ?? place.crowdLevel ?? null,
    currentQueue: match.currentQueue ?? place.currentQueue ?? null,
    avgWait: match.avgWait ?? place.avgWait ?? null,
    maxCapacity: match.maxCapacity ?? place.maxCapacity,
    currentOccupancy: match.currentOccupancy ?? place.currentOccupancy,
    mlActive: match.mlActive ?? place.mlActive ?? false,
    monitoringAvailable: !!match.monitoringAvailable,
    rawCameras: match.rawCameras || [],
    cctvFeeds: match.cctvFeeds || [],
    aiPrediction: match.aiPrediction,
  };
}

function dedupePlacesByIdOrLocation(places) {
  const merged = new Map();
  for (const place of places) {
    const lat = Number(place.lat ?? place.latitude);
    const lng = Number(place.lng ?? place.longitude);
    const hasValidCoords = Number.isFinite(lat) && Number.isFinite(lng);
    const key = place.id
      ? `id:${String(place.id)}`
      : `loc:${hasValidCoords ? lat.toFixed(4) : 'na'}:${hasValidCoords ? lng.toFixed(4) : 'na'}:${normalizeName(place.name || '')}`;

    if (!merged.has(key)) {
      merged.set(key, place);
      continue;
    }

    const existing = merged.get(key);
    // Prefer entries that are ML-active/monitoring-enabled when a duplicate appears.
    if ((place.mlActive && !existing.mlActive) || (place.monitoringAvailable && !existing.monitoringAvailable)) {
      merged.set(key, place);
    }
  }
  return Array.from(merged.values());
}

const OVERPASS_CACHE_KEY_PREFIX = 'qb_overpass_cache_';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function pruneOverpassCache() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(OVERPASS_CACHE_KEY_PREFIX)) {
        const item = localStorage.getItem(key);
        if (item) {
          const { timestamp } = JSON.parse(item);
          if (Date.now() - timestamp > CACHE_TTL_MS) {
            localStorage.removeItem(key);
            i--; // Adjust index after deletion
          }
        }
      }
    }
  } catch (err) {}
}

async function overpassFetch(query) {
  // Cancel any in-flight request
  if (_lastFetchController) {
    _lastFetchController.abort();
  }

  // Generate a safe cache key from query string
  const cacheKey = OVERPASS_CACHE_KEY_PREFIX + btoa(unescape(encodeURIComponent(query))).slice(0, 50);

  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const { timestamp, data } = JSON.parse(cached);
      if (Date.now() - timestamp < CACHE_TTL_MS) {
        console.log('[Overpass Cache] Serving response from local cache.');
        return data;
      }
    }
  } catch (err) {}

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    _lastFetchController = controller;
    const timer = setTimeout(() => controller.abort(), ENDPOINT_TIMEOUT_MS);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        body: query,
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!response.ok) continue;
      const data = await response.json();
      _lastFetchController = null;

      // Cache the successful response
      try {
        pruneOverpassCache();
        localStorage.setItem(cacheKey, JSON.stringify({
          timestamp: Date.now(),
          data
        }));
      } catch (err) {}

      return data;
    } catch (err) {
      clearTimeout(timer);
      if (err.name === 'AbortError' && controller.signal.aborted && _lastFetchController !== controller) {
        // Cancelled by a newer request — silently bail
        throw err;
      }
      // Try next endpoint
    }
  }
  throw new Error('All Overpass endpoints failed');
}

export function useOverpass() {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const debounceTimer = useRef(null);
  const lastQueryRef = useRef('');
  const liveRefreshInFlightRef = useRef(false);
  const lastLiveRefreshAtRef = useRef(0);
  const cachedDbOfficesRef = useRef([]);

  const fetchNearby = useCallback((bounds, activeCategory, radiusKm = null, center = null, refreshKey = null) => {
    if (!bounds && !center) return;

    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    debounceTimer.current = setTimeout(async () => {
      let locationFilter = '';
      if (radiusKm && center) {
        locationFilter = `(around:${radiusKm * 1000},${center[0]},${center[1]})`;
      } else if (bounds) {
        const sw = bounds._southWest || (bounds.getSouthWest?.());
        const ne = bounds._northEast || (bounds.getNorthEast?.());
        if (!sw || !ne) return;
        locationFilter = `(${sw.lat},${sw.lng},${ne.lat},${ne.lng})`;
      } else {
        return;
      }

      // Build query string — use nwr for way+relation coverage
      let queryStr = '';
      const cat = activeCategory?.toLowerCase() || 'all';

      if (cat === 'all') {
        queryStr = `
          nwr["amenity"="bank"]${locationFilter};
          nwr["amenity"~"^(hospital|clinic|doctors)$"]${locationFilter};
          nwr["office"="government"]${locationFilter};
          nwr["government"~".+"]${locationFilter};
          nwr["name"~"RTO|Regional Transport|Motor Vehicle",i]${locationFilter};
          nwr["name"~"Aadhaar|UIDAI",i]${locationFilter};
          nwr["railway"="station"]${locationFilter};
          nwr["amenity"="post_office"]${locationFilter};
        `;
      } else if (cat === 'bank') {
        queryStr = `nwr["amenity"="bank"]${locationFilter};`;
      } else if (cat === 'hospital') {
        queryStr = `nwr["amenity"~"^(hospital|clinic|doctors)$"]${locationFilter};`;
      } else if (cat === 'rto') {
        queryStr = `nwr["name"~"RTO|Regional Transport|Motor Vehicle",i]${locationFilter};`;
      } else if (cat === 'aadhaar') {
        queryStr = `nwr["name"~"Aadhaar|UIDAI",i]${locationFilter};`;
      } else if (cat === 'railway') {
        queryStr = `nwr["railway"="station"]${locationFilter};`;
      } else {
        queryStr = `nwr["office"="government"]${locationFilter};\nnwr["government"~".+"]${locationFilter};`;
      }

      const query = `[out:json][timeout:25];(${queryStr});out center tags qt;`;

      // Deduplicate only identical query within the same refresh cycle.
      // refreshKey lets callers force a re-fetch for live status updates.
      const queryCacheKey = `${query}::${refreshKey ?? 'static'}`;
      if (queryCacheKey === lastQueryRef.current) return;
      lastQueryRef.current = queryCacheKey;

      setLoading(true);
      setError(null);

      try {
        let data = null;
        try {
          data = await overpassFetch(query);
        } catch (err) {
          if (err?.name !== 'AbortError') {
            console.warn('Overpass fetch failed; using local demo scan fallback:', err);
          }
          data = { elements: [] };
        }

        // Fetch DB offices to enrich OSM nodes with live data
        const dbOffices = await queueService.getOffices().catch(() => []);

        const seen = new Set();
        const parsed = data.elements
          .filter(el => {
            const lat = el.lat ?? el.center?.lat;
            const lon = el.lon ?? el.center?.lon;
            if (lat == null || lon == null) return false;
            const key = `${lat.toFixed(4)},${lon.toFixed(4)}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          })
          .map(node => {
            const lat = node.lat ?? node.center?.lat;
            const lon = node.lon ?? node.center?.lon;

            let nodeCat = cat;
            if (cat === 'all') {
              if (node.tags?.amenity === 'bank') nodeCat = 'bank';
              else if (['hospital','clinic','doctors'].includes(node.tags?.amenity)) nodeCat = 'hospital';
              else if (node.tags?.railway === 'station') nodeCat = 'railway';
              else if (node.tags?.amenity === 'post_office') nodeCat = 'government';
              else if (node.tags?.name?.match(/RTO|Regional Transport|Motor Vehicle/i)) nodeCat = 'rto';
              else if (node.tags?.name?.match(/Aadhaar|UIDAI/i)) nodeCat = 'aadhaar';
              else nodeCat = 'government';
            }

            const nodeData = generateMockMetadata({ ...node, lat, lon }, nodeCat);

            return applyLiveOfficeData(nodeData, findLiveOfficeMatch(nodeData, dbOffices));
          });

        const centerLat = center?.[0];
        const centerLng = center?.[1];
        const liveDbPlaces = Number.isFinite(centerLat) && Number.isFinite(centerLng)
          ? dbOffices
              .filter(o => (cat === 'all' || o.type === cat) && haversineKm(centerLat, centerLng, o.lat, o.lng) <= (radiusKm || 10))
              .map(o => ({
                ...o,
                id: o.id,
                type: o.type,
                address: o.address,
                crowdLevel: o.crowdLevel,
                currentQueue: o.currentQueue,
                avgWait: o.avgWait,
                mlActive: o.mlActive,
              }))
          : [];

        const fallbackPlaces = center && (parsed.length === 0 || isNearShahdol(center))
          ? getDemoFallbackPlaces(center, radiusKm || 5, cat)
              .map((place) => applyLiveOfficeData(place, findLiveOfficeMatch(place, dbOffices)))
          : [];

        const merged = dedupePlacesByIdOrLocation([...parsed, ...liveDbPlaces, ...fallbackPlaces]);

        setLocations(merged);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message);
          console.error('Overpass fetch failed:', err);
        }
      } finally {
        setLoading(false);
      }
    }, 800); // debounce — wait for map to stop moving
  }, []);

  const refreshLiveData = useCallback(async (activeCategory = 'all', radiusKm = null, center = null) => {
    try {
      const now = Date.now();
      if (liveRefreshInFlightRef.current) return;
      if (now - lastLiveRefreshAtRef.current < 2200) return;
      liveRefreshInFlightRef.current = true;
      lastLiveRefreshAtRef.current = now;

      const cat = (activeCategory || 'all').toLowerCase();
      const dbOffices = await queueService.getOffices().catch(() => cachedDbOfficesRef.current);
      if (Array.isArray(dbOffices) && dbOffices.length > 0) {
        cachedDbOfficesRef.current = dbOffices;
      }
      const centerLat = center?.[0];
      const centerLng = center?.[1];

      const visibleDbOffices = dbOffices
        .filter((office) => cat === 'all' || office.type === cat)
        .filter((office) => {
          if (!Number.isFinite(centerLat) || !Number.isFinite(centerLng)) return true;
          return haversineKm(centerLat, centerLng, office.lat, office.lng) <= (radiusKm || 10);
        });

      setLocations((prev) => {
        const mergedPrev = prev.map((place) =>
          applyLiveOfficeData(place, findLiveOfficeMatch(place, visibleDbOffices))
        );

        const seenIds = new Set(mergedPrev.map((place) => String(place.id)));
        const appended = visibleDbOffices
          .filter((office) => !seenIds.has(String(office.id)))
          .map((office) => ({
            ...office,
            id: office.id,
            type: office.type,
            category: office.type,
            address: office.address,
          }));

        return dedupePlacesByIdOrLocation([...mergedPrev, ...appended]);
      });
    } catch (err) {
      console.warn('Live map refresh failed:', err);
    } finally {
      liveRefreshInFlightRef.current = false;
    }
  }, []);

  return { locations, loading, error, fetchNearby, refreshLiveData, setLocations };
}
