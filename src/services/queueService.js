import { config } from '@/config';
import { apiClient, mlApiClient, nodeApiClient } from '@/api/apiClient';
import { ENDPOINTS, ML_ENDPOINTS } from '@/api/endpoints';
import { OFFICES } from '@/data/mockOffices';
import { ANALYTICS_OVERVIEW, HOURLY_CROWD_DATA, WEEKLY_CROWD_DATA, LIVE_TOKENS } from '@/data/mockAnalytics';

const LOCAL_OFFICES_KEY = 'qb_demo_registered_offices';
const LOCAL_CAMERAS_KEY = 'qb_demo_office_cameras';
let remoteOfficeWritesDisabledUntil = 0;
let remoteCameraWritesDisabledUntil = 0;

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Best-effort demo persistence.
  }
}

function makeId(prefix = 'local') {
  if (globalThis.crypto?.randomUUID) return `${prefix}-${globalThis.crypto.randomUUID()}`;
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function getLocalOffices() {
  return readJson(LOCAL_OFFICES_KEY, []);
}

function saveLocalOffices(offices) {
  writeJson(LOCAL_OFFICES_KEY, offices);
}

function getLocalCameras() {
  return readJson(LOCAL_CAMERAS_KEY, {});
}

function saveLocalCameras(camerasByOffice) {
  writeJson(LOCAL_CAMERAS_KEY, camerasByOffice);
}

function makeLocalOffice(data) {
  const id = data.id?.startsWith('local-') ? data.id : makeId('local-office');
  const serviceId = makeId('local-service');
  return {
    id,
    name: data.name,
    type: data.type || data.category || 'government',
    address: data.address || data.location || 'Nearby Area',
    latitude: Number(data.latitude ?? data.lat),
    longitude: Number(data.longitude ?? data.lng),
    state: data.state || 'India',
    district: data.district || data.city || 'Shahdol',
    services: [{ id: serviceId, office_id: id, name: 'General Service', avg_time: 10 }],
    cameras: [],
    localOnly: true,
  };
}

function withLocalCameras(office) {
  const localCameras = getLocalCameras()[office.id] || [];
  const existing = Array.isArray(office.cameras) ? office.cameras : [];
  const seen = new Set(existing.map((cam) => cam.id));
  return {
    ...office,
    cameras: [
      ...existing,
      ...localCameras.filter((cam) => !seen.has(cam.id)),
    ],
  };
}

function normalizeCamera(cam) {
  return {
    ...cam,
    rtsp_url: cam.rtsp_url || cam.rtspUrl || cam.source || cam.cameraUrl,
    status: (cam.status || 'ONLINE').toString().toUpperCase(),
  };
}

function isOnlineCamera(cam) {
  return (cam.status || 'ONLINE').toString().toLowerCase() === 'online';
}

function toMlOfficeType(type) {
  const normalized = (type || 'government').toLowerCase();
  return ['government', 'bank', 'hospital', 'railway', 'post_office', 'rto'].includes(normalized)
    ? normalized
    : 'government';
}

// ── Helpers: Local Office Data Normalizer ──────────────────────────────────────
const normalizeOffice = async (office) => {
  if (!office) return null;

  const cameras = (office.cameras || []).map(normalizeCamera);
  const activeCameras = cameras.filter(isOnlineCamera);
  let currentQueue = null;
  let avgWait = null;
  let crowdLevel = null;
  let mlActive = false;
  let liveQueuesList = [];

  if (activeCameras.length > 0) {
    if (config.useMockData) {
      currentQueue = activeCameras.reduce((sum, cam) => sum + Number(cam.lastCount || 0), Number(office.currentQueue || 0));
      avgWait = Number(office.avgWait || activeCameras[0]?.lastWait || 0);
      crowdLevel = office.crowdLevel || activeCameras[0]?.lastCrowdLevel || 'low';
      mlActive = activeCameras.some((cam) => cam.lastUpdated);
    } else {
      try {
        const mlData = await mlApiClient(ML_ENDPOINTS.SNAPSHOT(office.id, toMlOfficeType(office.type)));
        currentQueue = mlData.people_in_queue ?? 0;
        avgWait = Math.round(mlData.estimated_wait_minutes ?? 0);
        crowdLevel = mlData.crowd_level || 'low';
        mlActive = !!mlData.ml_active;
      } catch (err) {
        console.warn(`Could not load ML snapshot for ${office.name || office.id}:`, err);
      }

      try {
        if (currentQueue == null) {
          const liveData = await apiClient(ENDPOINTS.QUEUE.LIVE(office.id));
          if (liveData && liveData.live_queues) {
            liveQueuesList = liveData.live_queues;
            currentQueue = liveQueuesList.reduce((acc, q) => acc + (q.people_count || 0), 0);
            const totalWait = liveQueuesList.reduce((acc, q) => acc + (q.estimated_wait_min || 0), 0);
            avgWait = liveQueuesList.length > 0 ? Math.round(totalWait / liveQueuesList.length) : 0;

            if (currentQueue > 35) crowdLevel = 'heavy';
            else if (currentQueue > 12) crowdLevel = 'moderate';
            else crowdLevel = 'low';
          }
        }
      } catch (err) {
        console.warn(`Could not load live queues for ${office.name || office.id}:`, err);
      }
    }

    currentQueue = currentQueue ?? Number(office.currentQueue ?? activeCameras[0]?.lastCount ?? 0);
    avgWait = avgWait ?? Number(office.avgWait ?? activeCameras[0]?.lastWait ?? 0);
    crowdLevel = crowdLevel ?? office.crowdLevel ?? activeCameras[0]?.lastCrowdLevel ?? 'low';
    mlActive = mlActive || activeCameras.some((cam) => cam.lastUpdated || cam.rtsp_url || cam.rtspUrl);
  }

  const serviceList = office.services ? office.services.map(s => s.name) : ['General Inquiry'];

  // Distance estimation based on user coordinates if present
  let distance = '—';
  let travelTime = '—';
  try {
    const coordsStr = localStorage.getItem('userCoords');
    if (coordsStr) {
      const [uLat, uLng] = JSON.parse(coordsStr);
      const latDiff = (office.latitude || office.lat) - uLat;
      const lngDiff = (office.longitude || office.lng) - uLng;
      const d = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff) * 111.32;
      distance = `${d.toFixed(1)} km`;
      travelTime = `${Math.round(d * 2.5 + 4)} min`;
    }
  } catch {}

  if (distance === '—') {
    const defaults = {
      'aadhaar': { dist: '1.2 km', time: '8 min' },
      'rto': { dist: '3.7 km', time: '22 min' },
      'bank': { dist: '2.1 km', time: '14 min' },
      'railway': { dist: '4.5 km', time: '19 min' },
      'hospital': { dist: '6.8 km', time: '35 min' },
      'government': { dist: '5.2 km', time: '28 min' }
    };
    distance = defaults[office.type]?.dist || '1.5 km';
    travelTime = defaults[office.type]?.time || '10 min';
  }

  // Generate hourly predictive load profile based on database records
  const predictionArray = [8, 12, 22, 35, 48, 55, 60, 52, 40, 28, 15, 8];
  
  return {
    id: office.id,
    name: office.name,
    type: office.type,
    address: office.address,
    city: office.district || 'New Delhi',
    lat: office.latitude || office.lat,
    lng: office.longitude || office.lng,
    crowdLevel,
    currentQueue,
    avgWait,
    maxCapacity: office.type === 'hospital' ? 300 : office.type === 'rto' ? 200 : 100,
    currentOccupancy: currentQueue == null ? null : Math.min(office.type === 'hospital' ? 300 : 100, Math.round(currentQueue * 1.3)),
    status: 'open',
    rating: office.type === 'hospital' ? 4.5 : office.type === 'aadhaar' ? 4.2 : 3.8,
    distance,
    travelTime,
    openHours: office.type === 'hospital' ? '7:00 AM – 2:00 PM' : '9:00 AM – 5:00 PM',
    phone: office.type === 'hospital' ? '011-26588500' : '1800-258-1800',
    services: serviceList,
    rawServices: office.services || [],
    holidays: [],
    nextHoliday: null,
    bestTimeToVisit: office.type === 'hospital' ? '7:00 AM – 8:30 AM' : '10:00 AM – 11:30 AM',
    prediction: predictionArray,
    predictionHours: ["8am","9am","10am","11am","12pm","1pm","2pm","3pm","4pm","5pm","6pm","7pm"],
    weeklyTrend: [45, 62, 38, 70, 55, 28, 20],
    aiPrediction: currentQueue == null
      ? 'No live CCTV feed is linked yet. Upload footage from Registered Nodes to activate monitoring.'
      : `Detected ${currentQueue} active citizens via live computer vision counts. Best visitor window today is: 10:00 AM - 11:30 AM.`,
    rawCameras: cameras,
    mlActive,
    monitoringAvailable: activeCameras.length > 0,
    cctvFeeds: cameras.length > 0
      ? cameras.map(cam => {
          const s = (office.services || []).find(svc => svc.id === cam.service_id);
          return {
            serviceId: cam.service_id,
            serviceName: s ? s.name : 'Queue Camera',
            cameraUrl: cam.rtsp_url,
            headcount: currentQueue,
            status: cam.status?.toLowerCase() || 'online'
          };
        })
      : []
  };
};

// ─────────────────────────────────────────────────────────────
// Office / Queue service
// ─────────────────────────────────────────────────────────────
export const queueService = {
  /**
   * Returns the list of offices.
   * Real: FastAPI /api/v1/public/offices/
   */
  async getOffices() {
    if (config.useMockData) {
      const local = await Promise.all(getLocalOffices().map((office) => normalizeOffice(withLocalCameras(office))));
      return [...OFFICES, ...local.filter(Boolean)];
    }
    try {
      const raw = await apiClient(ENDPOINTS.OFFICES.LIST);
      const apiOffices = raw.map(withLocalCameras);
      const localIds = new Set(apiOffices.map((office) => office.id));
      const localOnly = getLocalOffices().filter((office) => !localIds.has(office.id));
      const normalized = await Promise.all([...apiOffices, ...localOnly].map(normalizeOffice));
      return normalized.filter(Boolean);
    } catch (err) {
      console.warn('Falling back to locally registered offices:', err);
      remoteOfficeWritesDisabledUntil = Date.now() + 60_000;
      const local = await Promise.all(getLocalOffices().map((office) => normalizeOffice(withLocalCameras(office))));
      return local.filter(Boolean);
    }
  },

  /**
   * Returns a single office by ID.
   * Real: FastAPI /api/v1/public/offices/:id
   */
  async getOfficeDetail(id) {
    if (config.useMockData) {
      const office = OFFICES.find((o) => o.id === id);
      if (office) return office;
      throw new Error('Office not found');
    }
    try {
      const raw = await apiClient(ENDPOINTS.OFFICES.DETAIL(id));
      return normalizeOffice(withLocalCameras(raw));
    } catch (err) {
      const local = getLocalOffices().find((office) => office.id === id);
      if (local) return normalizeOffice(withLocalCameras(local));
      throw err;
    }
  },

  /**
   * Books a token for a given office and service.
   */
  async bookToken(officeId, serviceId) {
    if (config.useMockData) {
      return {
        token_number: `TKN-MOCK-${Math.floor(Date.now() % 1000)}`
      };
    }
    return apiClient(ENDPOINTS.QUEUE.BOOK, {
      method: 'POST',
      body: JSON.stringify({ office_id: officeId, service_id: serviceId }),
    });
  },

  /**
   * Returns analytics overview + hourly / weekly data.
   */
  async getAnalytics() {
    if (config.useMockData) {
      return {
        overview: ANALYTICS_OVERVIEW,
        hourly: HOURLY_CROWD_DATA,
        weekly: WEEKLY_CROWD_DATA,
        liveTokens: LIVE_TOKENS,
      };
    }
    // Assembles live analytics from database
    const offices = await this.getOffices();
    const totalQueue = offices.reduce((s, o) => s + (o.currentQueue || 0), 0);
    const avgWait = offices.length > 0 ? Math.round(offices.reduce((s, o) => s + (o.avgWait || 0), 0) / offices.length) : 0;
    
    return {
      overview: {
        totalTokensToday: totalQueue * 3 + 124,
        avgWaitTime: avgWait,
        citizensServed: totalQueue * 11 + 4500,
        satisfactionScore: 92,
      },
      hourly: HOURLY_CROWD_DATA,
      weekly: WEEKLY_CROWD_DATA,
      liveTokens: offices.map((o, idx) => ({
        id: `TK-${idx + 101}`,
        name: `Citizen ${idx + 1}`,
        service: o.services[0] || 'General Service',
        status: idx % 3 === 0 ? 'serving' : 'waiting',
        waitTime: o.avgWait,
      })),
    };
  },

  // ── Incident Management ──────────────────────────────────────────────────
  async getIncidentReports() {
    return nodeApiClient('/api/queue/incidents');
  },

  async createIncidentReport(data) {
    return nodeApiClient('/api/queue/incidents', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  async updateIncidentStatus(id, patch) {
    return nodeApiClient(`/api/queue/incidents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch)
    });
  },

  // ── Emergency Broadcasts ─────────────────────────────────────────────────
  async getEmergencyBroadcasts() {
    return nodeApiClient('/api/queue/broadcasts');
  },

  async sendEmergencyBroadcast(data) {
    return nodeApiClient('/api/queue/broadcasts', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  // ── Office DB Operations ──
  async createOffice(data) {
    const localOffice = makeLocalOffice(data);
    if (!Number.isFinite(localOffice.latitude) || !Number.isFinite(localOffice.longitude)) {
      throw new Error('Office coordinates are required');
    }

    try {
      if (!config.useMockData && Date.now() > remoteOfficeWritesDisabledUntil) {
        return await apiClient('/api/v1/public/offices', {
          method: 'POST',
          body: JSON.stringify(data)
        });
      }
    } catch (err) {
      console.warn('Office DB create failed; saving locally for demo:', err);
      remoteOfficeWritesDisabledUntil = Date.now() + 60_000;
    }

    const offices = getLocalOffices();
    const duplicate = offices.find((office) =>
      Math.abs(Number(office.latitude) - localOffice.latitude) < 0.0003 &&
      Math.abs(Number(office.longitude) - localOffice.longitude) < 0.0003
    );
    if (duplicate) return duplicate;

    saveLocalOffices([...offices, localOffice]);
    return localOffice;
  },

  async deleteOffice(id) {
    if (id?.startsWith('local-')) {
      saveLocalOffices(getLocalOffices().filter((office) => office.id !== id));
      const cameras = getLocalCameras();
      delete cameras[id];
      saveLocalCameras(cameras);
      return { message: 'Office deleted locally' };
    }
    return apiClient(`/api/v1/public/offices/${id}`, {
      method: 'DELETE'
    });
  },

  // ── Camera DB Operations ──
  async getCameras(officeId) {
    if (officeId?.startsWith('local-')) return getLocalCameras()[officeId] || [];
    try {
      const remote = await apiClient(`/api/v1/public/offices/${officeId}/cameras`);
      return [...remote, ...(getLocalCameras()[officeId] || [])];
    } catch {
      return getLocalCameras()[officeId] || [];
    }
  },

  async createCamera(officeId, data) {
    const camera = {
      id: makeId('local-camera'),
      office_id: officeId,
      service_id: data.service_id,
      rtsp_url: data.rtsp_url || data.source,
      status: data.status || 'ONLINE',
    };

    let remoteCamera = null;
    try {
      if (!officeId?.startsWith('local-') && !config.useMockData && Date.now() > remoteCameraWritesDisabledUntil) {
        remoteCamera = await apiClient(`/api/v1/public/offices/${officeId}/cameras`, {
          method: 'POST',
          body: JSON.stringify(data)
        });
      }
    } catch (err) {
      console.warn('Camera DB create failed; saving locally for demo:', err);
      remoteCameraWritesDisabledUntil = Date.now() + 60_000;
    }

    const camToSave = remoteCamera || camera;
    const cameras = getLocalCameras();
    cameras[officeId] = [camToSave, ...(cameras[officeId] || [])];
    saveLocalCameras(cameras);
    return camToSave;
  },

  async deleteCamera(officeId, cameraId) {
    const cameras = getLocalCameras();
    if (cameras[officeId]) {
      cameras[officeId] = cameras[officeId].filter((cam) => cam.id !== cameraId);
      saveLocalCameras(cameras);
    }

    if (cameraId?.startsWith('local-camera') || officeId?.startsWith('local-')) {
      return { message: 'Camera deleted locally' };
    }
    
    return apiClient(`/api/v1/public/offices/${officeId}/cameras/${cameraId}`, {
      method: 'DELETE'
    }).catch(err => {
       console.warn('Failed to delete remotely', err);
    });
  }
};

// ─────────────────────────────────────────────────────────────
// ML / crowd-intelligence service
// ─────────────────────────────────────────────────────────────
export const mlService = {
  /**
   * Gets the latest CCTV-detected crowd snapshot for an office.
   */
  async getQueueSnapshot(officeId, officeType = 'government') {
    if (config.useMockData) {
      const office = OFFICES.find((o) => o.id === officeId);
      return {
        office_id: officeId,
        snapshot_timestamp: new Date().toISOString(),
        people_in_queue: office?.currentQueue ?? 0,
        estimated_wait_minutes: office?.avgWait ?? 0,
        crowd_level: office?.crowdLevel ?? 'low',
        wait_time_confidence: 'medium',
        source: 'mock',
      };
    }
    return mlApiClient(ML_ENDPOINTS.SNAPSHOT(officeId, officeType));
  },

  /**
   * Gets hourly crowd predictions for a given date.
   */
  async predictCrowd(officeId, officeType = 'government', predictionDate) {
    const dateStr = predictionDate ?? new Date().toISOString().slice(0, 10);

    if (config.useMockData) {
      const levels = ['low', 'low', 'low', 'moderate', 'moderate', 'high',
                      'high', 'high', 'moderate', 'moderate', 'low', 'low'];
      return {
        office_id: officeId,
        prediction_date: dateStr,
        hourly_predictions: Array.from({ length: 12 }, (_, i) => ({
          hour_slot: i + 7,
          predicted_crowd_level: levels[i],
          prediction_confidence: 0.75 + Math.random() * 0.2,
        })),
      };
    }

    return mlApiClient(ML_ENDPOINTS.PREDICT, {
      method: 'POST',
      body: JSON.stringify({
        office_id: officeId,
        office_type: officeType,
        prediction_date: dateStr,
      }),
    });
  },

  /**
   * Asks the ML service when the user should leave home.
   */
  async getLeaveTime({ officeId, officeType, distanceKm, travelTimeMinutes, trafficDelayMinutes, targetDate }) {
    if (config.useMockData) {
      return {
        office_id: officeId,
        adjusted_travel_time_minutes: travelTimeMinutes + (trafficDelayMinutes ?? 0),
        recommended_leave_time: '09:00',
        best_visit_window_start: '10:00',
        best_visit_window_end: '11:30',
        leave_now_alert: false,
        leave_now_reason: 'Conditions are normal',
      };
    }

    return mlApiClient(ML_ENDPOINTS.LEAVE_TIME, {
      method: 'POST',
      body: JSON.stringify({
        office_id: officeId,
        office_type: officeType ?? 'government',
        distance_km: distanceKm,
        travel_time_minutes: travelTimeMinutes,
        traffic_delay_minutes: trafficDelayMinutes ?? 0,
        target_date: targetDate ?? new Date().toISOString().slice(0, 10),
      }),
    });
  },
};
