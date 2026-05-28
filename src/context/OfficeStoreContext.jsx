/**
 * OfficeStoreContext
 *
 * A lightweight client-side store backed by localStorage that lets the admin
 * add demo offices, attach cameras with video footage URLs, and read back
 * the combined list (mock + admin-created) from any page in the app.
 */
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { OFFICES as MOCK_OFFICES, OFFICE_TYPES } from '@/data/mockOffices';
import { queueService } from '@/services/queueService';
import { config } from '@/config';

const LS_KEY = 'qb_admin_offices';
const LS_CAM_KEY = 'qb_admin_cameras';

// ── Helpers ───────────────────────────────────────────────────────────────────
function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

function makeId(name) {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();
}

// ── Context ───────────────────────────────────────────────────────────────────
const OfficeStoreContext = createContext(null);

export function OfficeStoreProvider({ children }) {
  const [adminOffices, setAdminOffices] = useState(() => load(LS_KEY, []));
  const [cameras, setCameras]           = useState(() => load(LS_CAM_KEY, {}));
  const [dbOffices, setDbOffices]       = useState([]);

  // Load database offices on mount if not using mock data
  useEffect(() => {
    async function loadDbOffices() {
      if (!config.useMockData) {
        try {
          const list = await queueService.getOffices();
          setDbOffices(list);
        } catch (err) {
          console.error("Failed to load offices from database in OfficeStore:", err);
        }
      }
    }
    loadDbOffices();
  }, []);

  // Persist whenever state changes
  useEffect(() => save(LS_KEY, adminOffices),   [adminOffices]);
  useEffect(() => save(LS_CAM_KEY, cameras),    [cameras]);

  // All offices = mock seed data + admin-created, or DB-loaded offices
  const allOffices = config.useMockData ? [...MOCK_OFFICES, ...adminOffices] : dbOffices;

  // ── Office CRUD ─────────────────────────────────────────────────────────────
  const addOffice = useCallback(async (formData) => {
    if (!config.useMockData) {
      try {
        const payload = {
          name: formData.name,
          type: formData.type,
          address: formData.address,
          latitude: parseFloat(formData.lat) || 28.6315,
          longitude: parseFloat(formData.lng) || 77.2167,
          state: formData.state || formData.city || 'Delhi',
          district: formData.city || 'New Delhi'
        };
        const newOffice = await queueService.createOffice(payload);
        const list = await queueService.getOffices();
        setDbOffices(list);
        return newOffice.id;
      } catch (err) {
        console.error("Failed to add office in DB:", err);
        return null;
      }
    }

    const id = makeId(formData.name);
    const office = {
      id,
      name:            formData.name,
      type:            formData.type,
      address:         formData.address,
      city:            formData.city,
      lat:             parseFloat(formData.lat)  || 20.5937,
      lng:             parseFloat(formData.lng)  || 78.9629,
      crowdLevel:      'low',
      currentQueue:    0,
      avgWait:         10,
      maxCapacity:     parseInt(formData.maxCapacity) || 100,
      currentOccupancy:0,
      status:          'open',
      rating:          4.0,
      distance:        formData.distance  || '—',
      travelTime:      formData.travelTime|| '—',
      openHours:       formData.openHours || '9:00 AM – 5:00 PM',
      phone:           formData.phone     || '',
      services:        formData.services
                         ? formData.services.split(',').map(s => s.trim()).filter(Boolean)
                         : ['General Service'],
      holidays:        [],
      nextHoliday:     null,
      bestTimeToVisit: formData.bestTime  || '10:00 AM – 11:30 AM',
      aiPrediction:    'Live data will populate once cameras are online.',
      prediction:      [5,10,15,20,18,15,12,10,8,6,4,2],
      predictionHours: ['8am','9am','10am','11am','12pm','1pm','2pm','3pm','4pm','5pm','6pm','7pm'],
      weeklyTrend:     [15, 20, 18, 25, 22, 10, 5],
      images:          [],
      isAdminCreated:  true,
    };
    setAdminOffices(prev => [...prev, office]);
    return id;
  }, [dbOffices]);

  const updateOffice = useCallback((id, patch) => {
    setAdminOffices(prev => prev.map(o => o.id === id ? { ...o, ...patch } : o));
  }, []);

  const deleteOffice = useCallback(async (id) => {
    if (!config.useMockData) {
      try {
        await queueService.deleteOffice(id);
        const list = await queueService.getOffices();
        setDbOffices(list);
      } catch (err) {
        console.error("Failed to delete office in DB:", err);
      }
      return;
    }

    setAdminOffices(prev => prev.filter(o => o.id !== id));
    setCameras(prev => { const next = { ...prev }; delete next[id]; return next; });
  }, []);

  // ── Camera CRUD ─────────────────────────────────────────────────────────────
  const getCamerasForOffice = useCallback((officeId) => {
    if (!config.useMockData) {
      const office = dbOffices.find(o => o.id === officeId);
      if (office && office.rawCameras) {
        return office.rawCameras.map(cam => ({
          id: cam.id,
          name: `Camera - ${office.name}`,
          sourceType: 'rtsp',
          source: cam.rtspUrl || cam.rtsp_url,
          status: cam.status?.toLowerCase() || 'online',
          lastCount: office.currentQueue,
          lastCrowdLevel: office.crowdLevel,
          lastWait: office.avgWait,
          lastUpdated: new Date().toISOString()
        }));
      }
      return [];
    }
    return cameras[officeId] ?? [];
  }, [cameras, dbOffices]);

  const addCamera = useCallback(async (officeId, camData) => {
    if (!config.useMockData) {
      try {
        const office = dbOffices.find(o => o.id === officeId);
        if (!office) return null;
        // link to the first service id or office id
        const serviceId = office.rawServices?.[0]?.id || office.services?.[0]?.id || officeId;
        const payload = {
          service_id: serviceId,
          rtsp_url: camData.source || 'rtsp://192.168.1.100:554/stream',
          status: 'ONLINE'
        };
        const newCam = await queueService.createCamera(officeId, payload);
        const list = await queueService.getOffices();
        setDbOffices(list);
        return newCam.id;
      } catch (err) {
        console.error("Failed to add camera in DB:", err);
        return null;
      }
    }

    const cam = {
      id:         'CAM-' + Date.now(),
      name:       camData.name || 'Camera 1',
      sourceType: camData.sourceType || 'file',   // 'file' | 'url' | 'rtsp' | 'webcam'
      source:     camData.source || '',            // file URL / RTSP URL / 0 for webcam
      officeType: camData.officeType || 'government',
      status:     'online',
      addedAt:    new Date().toISOString(),
      // ML detection stats — updated by polling
      lastCount:      0,
      lastCrowdLevel: 'low',
      lastWait:       0,
      lastUpdated:    null,
    };
    setCameras(prev => ({
      ...prev,
      [officeId]: [...(prev[officeId] ?? []), cam],
    }));
    return cam.id;
  }, [cameras, dbOffices]);

  const updateCamera = useCallback((officeId, camId, patch) => {
    setCameras(prev => ({
      ...prev,
      [officeId]: (prev[officeId] ?? []).map(c => c.id === camId ? { ...c, ...patch } : c),
    }));
  }, []);

  const deleteCamera = useCallback(async (officeId, camId) => {
    if (!config.useMockData) {
      try {
        await queueService.deleteCamera(officeId, camId);
        const list = await queueService.getOffices();
        setDbOffices(list);
      } catch (err) {
        console.error("Failed to delete camera in DB:", err);
      }
      return;
    }

    setCameras(prev => ({
      ...prev,
      [officeId]: (prev[officeId] ?? []).filter(c => c.id !== camId),
    }));
  }, []);

  // Update live ML count for a camera (called by the polling hook)
  const updateCameraLiveData = useCallback((officeId, camId, liveData) => {
    if (!config.useMockData) {
      setDbOffices(prev => prev.map(o => {
        if (o.id !== officeId) return o;
        return {
          ...o,
          currentQueue: liveData.people_in_queue ?? o.currentQueue,
          avgWait: liveData.estimated_wait_minutes ?? o.avgWait,
          crowdLevel: liveData.crowd_level ?? o.crowdLevel
        };
      }));
      return;
    }

    setCameras(prev => ({
      ...prev,
      [officeId]: (prev[officeId] ?? []).map(c =>
        c.id === camId
          ? { ...c, lastCount: liveData.people_in_queue, lastCrowdLevel: liveData.crowd_level,
                    lastWait: liveData.estimated_wait_minutes, lastUpdated: new Date().toISOString() }
          : c
      ),
    }));
    // Also update the parent office's live stats
    setAdminOffices(prev => prev.map(o => {
      if (o.id !== officeId) return o;
      const allCams = cameras[officeId] ?? [];
      const total = allCams.reduce((s, c) => s + (c.id === camId ? liveData.people_in_queue : c.lastCount), 0);
      return { ...o, currentQueue: total, avgWait: liveData.estimated_wait_minutes, crowdLevel: liveData.crowd_level };
    }));
  }, [cameras]);

  const refreshOffices = useCallback(async () => {
    if (!config.useMockData) {
      try {
        const list = await queueService.getOffices();
        setDbOffices(list);
      } catch (err) {
        console.error("Failed to refresh offices from database in OfficeStore:", err);
      }
    }
  }, []);

  const value = {
    allOffices,
    adminOffices,
    cameras,
    addOffice, updateOffice, deleteOffice,
    getCamerasForOffice, addCamera, updateCamera, deleteCamera,
    updateCameraLiveData,
    OFFICE_TYPES,
    refreshOffices,
  };

  return (
    <OfficeStoreContext.Provider value={value}>
      {children}
    </OfficeStoreContext.Provider>
  );
}

export function useOfficeStore() {
  const ctx = useContext(OfficeStoreContext);
  if (!ctx) throw new Error('useOfficeStore must be used inside OfficeStoreProvider');
  return ctx;
}
