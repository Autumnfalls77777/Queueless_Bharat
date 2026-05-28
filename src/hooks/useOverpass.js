import { useState, useCallback, useRef } from 'react';
import { generateMockMetadata } from '@/data/mockDataFactory';
import { queueService } from '@/services/queueService';

// Fallback chain: primary → mirror → CORS proxy
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

async function overpassFetch(query) {
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000); // 12s per endpoint
      const response = await fetch(endpoint, {
        method: 'POST',
        body: query,
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!response.ok) continue;
      return await response.json();
    } catch {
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

  const fetchNearby = useCallback((bounds, activeCategory, radiusKm = null, center = null) => {
    if (!bounds && !center) return;

    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    debounceTimer.current = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        let locationFilter = '';
        if (radiusKm && center) {
          locationFilter = `(around:${radiusKm * 1000},${center[0]},${center[1]})`;
        } else if (bounds) {
          const { _southWest: sw, _northEast: ne } = bounds;
          locationFilter = `(${sw.lat},${sw.lng},${ne.lat},${ne.lng})`;
        } else {
          setLoading(false);
          return;
        }

        let queryStr = '';
        if (activeCategory === 'All') {
          // Comprehensive "All" query — includes banks, hospitals, govt offices, RTO, Aadhaar, railways
          queryStr = `
            node["amenity"="bank"]${locationFilter};
            node["amenity"~"hospital|clinic"]${locationFilter};
            node["office"="government"]${locationFilter};
            node["name"~"RTO|Transport Office|Regional Transport",i]${locationFilter};
            node["name"~"Aadhaar|UIDAI",i]${locationFilter};
            node["railway"="station"]${locationFilter};
            way["amenity"="bank"]${locationFilter};
            way["amenity"~"hospital|clinic"]${locationFilter};
            way["office"="government"]${locationFilter};
          `;
        } else {
          const catKey = activeCategory.toLowerCase();
          let catQuery = '';
          if (catKey === 'bank') {
            catQuery = `node["amenity"="bank"]${locationFilter};\nway["amenity"="bank"]${locationFilter};`;
          } else if (catKey === 'hospital') {
            catQuery = `node["amenity"~"hospital|clinic"]${locationFilter};\nway["amenity"~"hospital|clinic"]${locationFilter};`;
          } else if (catKey === 'rto') {
            catQuery = `node["name"~"RTO|Transport Office|Regional Transport",i]${locationFilter};\nway["name"~"RTO|Transport Office|Regional Transport",i]${locationFilter};`;
          } else if (catKey === 'aadhaar') {
            catQuery = `node["name"~"Aadhaar|UIDAI",i]${locationFilter};\nway["name"~"Aadhaar|UIDAI",i]${locationFilter};`;
          } else if (catKey === 'railway') {
            catQuery = `node["railway"="station"]${locationFilter};\nway["railway"="station"]${locationFilter};`;
          } else {
            // government (default)
            catQuery = `node["office"="government"]${locationFilter};\nway["office"="government"]${locationFilter};`;
          }
          queryStr = catQuery;
        }

        const query = `[out:json][timeout:30];(${queryStr});out center;`;

        const data = await overpassFetch(query);

        // Fetch database offices to match OSM nodes
        const dbOffices = await queueService.getOffices().catch(() => []);

        const parsed = data.elements
          .filter(el => el.lat != null || el.center != null) // skip elements without coords
          .map(node => {
            const lat = node.lat ?? node.center?.lat;
            const lon = node.lon ?? node.center?.lon;

            let cat = activeCategory.toLowerCase();
            if (cat === 'all') {
              if (node.tags?.amenity === 'bank') cat = 'bank';
              else if (node.tags?.amenity === 'hospital' || node.tags?.amenity === 'clinic') cat = 'hospital';
              else if (node.tags?.railway === 'station') cat = 'railway';
              else if (node.tags?.name?.match(/RTO|Transport/i)) cat = 'rto';
              else if (node.tags?.name?.match(/Aadhaar|UIDAI/i)) cat = 'aadhaar';
              else cat = 'government';
            }

            const nodeData = generateMockMetadata({ ...node, lat, lon }, cat);

            // Match OSM node with database office by coordinates (diff < ~20m / 0.0002 deg)
            const match = dbOffices.find(dbOff =>
              Math.abs(dbOff.lat - lat) < 0.0002 &&
              Math.abs(dbOff.lng - lon) < 0.0002
            );

            if (match) {
              nodeData.id = match.id;
              nodeData.crowdLevel = match.crowdLevel;
              nodeData.currentQueue = match.currentQueue;
              nodeData.avgWait = match.avgWait;
              nodeData.mlActive = match.rawCameras && match.rawCameras.some(c => c.status?.toLowerCase() === 'online');
              nodeData.rawCameras = match.rawCameras;
            }

            return nodeData;
          });

        setLocations(parsed);
      } catch (err) {
        setError(err.message);
        console.error('Overpass fetch failed:', err);
      } finally {
        setLoading(false);
      }
    }, 1000);
  }, []);

  return { locations, loading, error, fetchNearby, setLocations };
}
