import { useState, useEffect, useCallback } from 'react';
import { queueService } from '../services/queueService';
import { useOfficeStore } from '../context/OfficeStoreContext';
import { config } from '../config';

const ML_API_URL = 'http://localhost:8001';

// ── Upload a video file to the ML API and return its served URL ────────────
export async function uploadVideoFile(file) {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${ML_API_URL}/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Upload failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  // ML API returns { filename, url } — fall back to constructing the URL
  return data.url ?? `${ML_API_URL}/static/${data.filename ?? file.name}`;
}

export function useMLBackend() {
  const { refreshOffices, addCamera: storeAddCamera, updateCameraLiveData } = useOfficeStore();
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);

  const [predictions, setPredictions] = useState({
    overallRisk: null, crowdSurgeProb: null, trafficRisk: null, emergencyProb: null, topDangerZones: []
  });
  const [incidents, setIncidents] = useState([]);
  const [insights, setInsights] = useState({ busiestOffices: [], queueReduction: null, monitoringEfficiency: null, regionalRisks: [] });
  const [heatmapData, setHeatmapData] = useState([]);
  const [stats, setStats] = useState({ activeIncidents: 0, crowdedOffices: 0, avgWaitTime: 0, activeAlerts: 0, registeredLocations: 0, monitoringZones: 0 });

  // ── Refresh office list from DB (or mock store) ─────────────────────────
  const refreshPlaces = useCallback(async () => {
    try {
      if (config.useMockData) {
        // In mock mode we don't have DB offices — places stay empty until
        // the admin creates offices through OfficeStoreContext
        setLoading(false);
        return;
      }

      const dbOffices = await queueService.getOffices();
      refreshOffices().catch(() => {});
      const mapped = dbOffices.map(office => {
        const primaryCamera = office.rawCameras && office.rawCameras[0];
        return {
          id: office.id,
          name: office.name,
          category: office.type,
          location: office.address,
          cctvFeed: primaryCamera ? primaryCamera.cameraUrl : null,
          monitoringAvailable: !!primaryCamera,
          currentQueue: null,
          queueCondition: null,
          estimatedWait: null,
          aiConfidence: null,
          lastUpdated: null,
          mlActive: false,
          lat: office.lat,
          lng: office.lng,
          raw: office
        };
      });
      setPlaces(mapped);
      setLoading(false);
    } catch (err) {
      console.error('Failed to load database offices in useMLBackend:', err);
      setLoading(false);
    }
  }, [refreshOffices]);

  // ── Link / unlink a CCTV feed for an office ─────────────────────────────
  const setCctvFeed = async (officeId, urlOrNull) => {
    const targetPlace = places.find(p => p.id === officeId);
    if (!targetPlace) return;

    try {
      if (urlOrNull) {
        // ── MOCK MODE: just persist the camera in the local store ──────────
        if (config.useMockData) {
          await storeAddCamera(officeId, {
            name: 'Camera 1',
            sourceType: urlOrNull.startsWith('rtsp') ? 'rtsp' : 'url',
            source: urlOrNull,
            officeType: targetPlace.category || 'government',
          });
          setPlaces(prev => prev.map(p =>
            p.id === officeId ? { ...p, cctvFeed: urlOrNull, monitoringAvailable: true } : p
          ));
          // Best-effort: also tell Python ML to start processing
          fetch(`${ML_API_URL}/camera/start`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              office_id: officeId,
              camera_id: 'CAM1',
              office_type: targetPlace.category || 'government',
              source: urlOrNull,
            }),
          }).catch(() => {});
          return;
        }

        // ── DB MODE ────────────────────────────────────────────────────────
        // Find serviceId — fall back gracefully if none exists
        const services = targetPlace.raw?.rawServices ?? [];
        const serviceId = services[0]?.id ?? null;

        const cameraPayload = {
          rtsp_url: urlOrNull,
          status: 'ONLINE',
          ...(serviceId ? { service_id: serviceId } : {}),
        };

        await queueService.createCamera(officeId, cameraPayload);

        // Tell the Python ML backend to start processing
        await fetch(`${ML_API_URL}/camera/start`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            office_id: officeId,
            camera_id: 'CAM1',
            office_type: targetPlace.category,
            source: urlOrNull,
          }),
        }).catch(err => console.warn('Failed to start ML camera thread:', err));

      } else {
        // ── Disconnect feed ────────────────────────────────────────────────
        if (config.useMockData) {
          setPlaces(prev => prev.map(p =>
            p.id === officeId ? { ...p, cctvFeed: null, monitoringAvailable: false } : p
          ));
          fetch(`${ML_API_URL}/camera/stop`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ office_id: officeId }),
          }).catch(() => {});
          return;
        }

        const cameras = targetPlace.raw?.rawCameras ?? [];
        const primaryCamera = cameras[0];
        if (primaryCamera) {
          await queueService.deleteCamera(officeId, primaryCamera.id);
        }

        await fetch(`${ML_API_URL}/camera/stop`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ office_id: officeId }),
        }).catch(err => console.warn('Failed to stop ML camera thread:', err));
      }

      await refreshPlaces();
    } catch (err) {
      console.error('Failed to set CCTV feed:', err);
      throw err; // re-throw so the UI can show the error
    }
  };

  // ── Poll live snapshots from ML API ─────────────────────────────────────
  const fetchLiveSnapshots = useCallback(async () => {
    if (places.length === 0) return;

    try {
      const updatedPlaces = await Promise.all(
        places.map(async (place) => {
          if (!place.monitoringAvailable) return place;

          try {
            const res = await fetch(
              `${ML_API_URL}/queue/snapshot?office_id=${place.id}&office_type=${place.category}`,
              { signal: AbortSignal.timeout(3000) }
            );
            if (!res.ok) throw new Error('API failed');
            const data = await res.json();

            // Self-healing: if camera is online but ML thread dropped, restart it
            if (place.monitoringAvailable && !data.ml_active && place.cctvFeed) {
              fetch(`${ML_API_URL}/camera/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  office_id: place.id,
                  camera_id: 'CAM1',
                  office_type: place.category,
                  source: place.cctvFeed,
                }),
              }).catch(() => {});
            }

            return {
              ...place,
              currentQueue: data.people_in_queue,
              queueCondition: data.crowd_level || 'low',
              estimatedWait: data.estimated_wait_minutes,
              aiConfidence: data.wait_time_confidence === 'high' ? 95
                : data.wait_time_confidence === 'medium' ? 75 : 50,
              lastUpdated: data.snapshot_timestamp,
              mlActive: data.ml_active,
            };
          } catch {
            return { ...place, currentQueue: null, queueCondition: null, estimatedWait: null, mlActive: false };
          }
        })
      );

      const hasChanged =
        JSON.stringify(updatedPlaces.map(p => ({ id: p.id, q: p.currentQueue, active: p.mlActive }))) !==
        JSON.stringify(places.map(p => ({ id: p.id, q: p.currentQueue, active: p.mlActive })));

      if (hasChanged) setPlaces(updatedPlaces);

      const activeOffices = updatedPlaces.filter(p => p.mlActive && p.currentQueue !== null);

      setStats({
        registeredLocations: updatedPlaces.length,
        monitoringZones: activeOffices.length,
        crowdedOffices: activeOffices.filter(p => p.queueCondition === 'heavy' || p.queueCondition === 'very_high').length,
        avgWaitTime: activeOffices.length > 0
          ? Math.round(activeOffices.reduce((acc, curr) => acc + (curr.estimatedWait || 0), 0) / activeOffices.length)
          : 0,
        activeIncidents: incidents.length,
        activeAlerts: incidents.length,
      });

      if (activeOffices.length > 0) {
        const sorted = [...activeOffices].sort((a, b) => b.currentQueue - a.currentQueue).slice(0, 3);

        setInsights({
          busiestOffices: sorted.map(p => ({
            name: p.name,
            load: Math.min(100, Math.round((p.currentQueue / 150) * 100)),
            trend: (p.queueCondition === 'heavy' || p.queueCondition === 'very_high') ? 'up' : 'stable',
          })),
          queueReduction: 12,
          monitoringEfficiency: 96,
          regionalRisks: [
            { region: 'Monitored Sectors', risk: sorted.some(p => p.queueCondition === 'heavy') ? 'High' : 'Moderate' },
          ],
        });

        try {
          const realIncidents = await queueService.getIncidentReports();
          setIncidents(realIncidents);
        } catch {
          // non-critical
        }

        setHeatmapData(activeOffices.map(p => [p.lat || 28.6139, p.lng || 77.2090, Math.min(1, p.currentQueue / 100)]));

        const crowdedCount = activeOffices.filter(p => p.queueCondition === 'heavy' || p.queueCondition === 'very_high').length;
        const risk = Math.min(100, Math.round((crowdedCount / activeOffices.length) * 100));
        setPredictions({
          overallRisk: risk,
          crowdSurgeProb: Math.min(100, risk + 15),
          trafficRisk: Math.min(100, risk + 5),
          emergencyProb: Math.min(100, Math.round(risk / 2)),
          topDangerZones: sorted
            .filter(p => p.queueCondition === 'heavy' || p.queueCondition === 'very_high')
            .map(p => ({
              id: `dz-live-${p.id}`,
              location: p.name,
              riskScore: Math.min(100, Math.round((p.currentQueue / 100) * 100)),
              reason: 'Critical Crowd Buildup',
              confidence: p.aiConfidence || 88,
              lat: p.lat || 28.6139,
              lng: p.lng || 77.2090,
            })),
        });
      } else {
        setInsights({ busiestOffices: [], queueReduction: null, monitoringEfficiency: null, regionalRisks: [] });
        setIncidents([]);
        setHeatmapData([]);
        setPredictions({ overallRisk: null, crowdSurgeProb: null, trafficRisk: null, emergencyProb: null, topDangerZones: [] });
      }
    } catch (error) {
      console.error('ML Backend Polling Error:', error);
    }
  }, [places, incidents.length]);

  useEffect(() => { refreshPlaces(); }, [refreshPlaces]);

  useEffect(() => {
    if (places.length > 0) {
      fetchLiveSnapshots();
      const interval = setInterval(fetchLiveSnapshots, 5000);
      return () => clearInterval(interval);
    }
  }, [places.length, fetchLiveSnapshots]);

  return {
    places,
    predictions,
    incidents,
    insights,
    heatmapData,
    stats,
    setCctvFeed,
    refreshPlaces,
    loading,
    uploadVideoFile, // expose so the camera modal can call it directly
  };
}
