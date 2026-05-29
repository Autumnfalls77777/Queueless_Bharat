import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, MapPin, Activity, Video, VideoOff, ChevronRight, Maximize2, ShieldAlert, Cpu, Radio, X, AlertTriangle, Loader2 } from 'lucide-react';
import { useMLBackend } from '@/hooks/useMLBackend';
import OperationalState from '@/components/ui/OperationalState';
import { useGeolocation } from '@/hooks/useGeolocation';
import { queueService } from '@/services/queueService';
import { getDemoFallbackPlaces } from '@/utils/demoPlaces';

const ML_API_URL = import.meta.env.VITE_ML_API_URL || 'http://localhost:8001';

function getOfficeCameraId(officeId) {
  const clean = String(officeId || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 12);
  return `CAM-${clean || 'DEFAULT'}`;
}

// ── Shared CCTV Modal ──────────────────────────────────────────────────────────
function CCTVModal({ place, onClose, setCctvFeed }) {
  const [feedInput, setFeedInput] = useState('');
  const [videoError, setVideoError] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [selectedVideoFile, setSelectedVideoFile] = useState(null);
  const [streamRetryTick, setStreamRetryTick] = useState(0);
  
  if (!place) return null;
  const hasFeed = !!place.cctvFeed;

  const handleLinkFeed = () => {
    setValidationError('');
    setVideoError(false);

    if (!feedInput.trim()) {
      setValidationError('Feed URL cannot be empty.');
      return;
    }

    const cleanUrl = feedInput.trim();
    const urlPattern = /^(https?:\/\/|rtsp:\/\/).+/i;
    if (!urlPattern.test(cleanUrl)) {
      setValidationError('Invalid scheme. Only HTTP, HTTPS, and RTSP protocols are allowed.');
      return;
    }

    const extensionPattern = /\.(mp4|webm|ogg|mkv|mov)(\?.*)?$/i;
    const isRtsp = cleanUrl.toLowerCase().startsWith('rtsp://');
    if (!isRtsp && !extensionPattern.test(cleanUrl) && !cleanUrl.includes('coverr.co') && !cleanUrl.includes('http://localhost:8001')) {
      setValidationError('Unsupported format. Link must point to a supported video file (.mp4, .webm, .ogg, .mkv, .mov) or an RTSP stream.');
      return;
    }

    if (cleanUrl.length > 500) {
      setValidationError('URL exceeds maximum permitted limit of 500 characters.');
      return;
    }

    setCctvFeed(place.id, cleanUrl);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      setValidationError('Please select a valid video file (MP4, WebM, etc.).');
      return;
    }

    setSelectedVideoFile(file);
    setValidationError('');
    setVideoError(false);
  };

  const executeUpload = async () => {
    if (!selectedVideoFile) return;

    setUploading(true);
    setValidationError('');
    setVideoError(false);

    try {
      const formData = new FormData();
      formData.append('file', selectedVideoFile);

      const response = await fetch('http://localhost:8001/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error(errText || `Upload failed (${response.status})`);
      }
      const data = await response.json();

      // Backend returns { url, stream_url } — prefer url, fall back to stream_url
      const streamUrl = data.url || data.stream_url;
      if (!streamUrl) throw new Error('No stream URL returned by server.');

      setCctvFeed(place.id, streamUrl);
      setSelectedVideoFile(null);
    } catch (err) {
      console.error(err);
      setValidationError(`Upload failed: ${err.message}. Check if ML API is running on port 8001.`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 md:p-8"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div 
        initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
        className="w-full max-w-5xl bg-[#071020] border border-white/10 rounded-3xl overflow-hidden shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 md:p-6 border-b border-white/10 bg-white/5">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h2 className="font-poppins font-bold text-xl md:text-2xl text-white">{place.name}</h2>
              {place.mlActive ? (
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-[10px] text-emerald-400 font-bold uppercase tracking-wider animate-pulse">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> ML Live
                </span>
              ) : hasFeed ? (
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-500/30 text-[10px] text-amber-400 font-bold uppercase tracking-wider">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" /> Connecting ML...
                </span>
              ) : (
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-500/20 border border-gray-500/30 text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                  Offline
                </span>
              )}
            </div>
            <p className="font-inter text-sm text-white/50 flex items-center gap-1">
              <MapPin size={14} /> {place.location}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Video Area */}
        <div className="relative aspect-video bg-black flex items-center justify-center w-full min-h-[300px]">
          {hasFeed ? (
            videoError ? (
              <OperationalState
                status="camera_disconnected"
                code="CAM_ERR"
                title="CCTV Feed Error"
                description="The video source could not be played. Check the source format and accessibility."
                actionLabel="Reset Feed Link"
                onAction={() => { setVideoError(false); setCctvFeed(place.id, null); }}
                theme="dark"
                inline={true}
              />
            ) : !place.cctvFeed ? (
              <OperationalState
                status="offline"
                code="AI_OFFLINE"
                title="Monitoring Suspended"
                description="The video stream is connected, but the Python ML service is offline. Automated crowd counting is currently suspended."
                actionLabel="Disconnect Feed"
                onAction={() => { setVideoError(false); setCctvFeed(place.id, null); }}
                theme="dark"
                inline={true}
                adminNote="Check that the Python FastAPI backend is running on port 8001 and that uvicorn / main.py is listening."
              />
            ) : (
              <>
                <img
                  src={`${ML_API_URL}/camera/stream?office_id=${encodeURIComponent(place.id)}&camera_id=${encodeURIComponent(getOfficeCameraId(place.id))}&retry=${streamRetryTick}`}
                  alt={`${place.name} AI analyzed CCTV feed`}
                  className="w-full h-full object-cover"
                  onError={() => {
                    setVideoError(true);
                    // Auto-retry stream after transient disconnects instead of
                    // requiring manual reset for each brief transport hiccup.
                    setTimeout(() => {
                      setStreamRetryTick((tick) => tick + 1);
                      setVideoError(false);
                    }, 1200);
                  }}
                />
                
                {/* Top Bar Overlays */}
                <div className="absolute top-4 left-4 flex flex-col gap-2">
                  <div className="font-mono text-xs text-white/90 bg-black/60 px-3 py-1.5 rounded backdrop-blur-md flex items-center gap-2 border border-white/10 shadow-lg">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" /> REC • {place.id.slice(0, 8)} • {new Date().toLocaleTimeString()}
                  </div>
                  {(place.queueCondition === 'heavy' || place.queueCondition === 'very_high') && (
                    <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="bg-red-500/20 border border-red-500/50 text-red-400 px-3 py-1.5 rounded backdrop-blur-md font-mono text-xs font-bold uppercase flex items-center gap-2">
                      <ShieldAlert size={14} /> Alert: High Congestion
                    </motion.div>
                  )}
                </div>

                <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
                  <div className="flex gap-2">
                    <div className={`flex items-center gap-1.5 font-mono text-xs ${place.mlActive ? 'text-emerald-400 border-emerald-500/30' : 'text-amber-400 border-amber-500/30'} bg-black/60 px-3 py-1.5 rounded backdrop-blur-md border shadow-[0_0_10px_rgba(52,211,153,0.2)]`}>
                      <Cpu size={12} /> {place.mlActive ? 'AI ENGINE ACTIVE' : 'CONNECTING AI...'}
                    </div>
                    {hasFeed && (
                      <button onClick={() => setCctvFeed(place.id, null)} className="p-1.5 rounded bg-black/60 text-white/70 hover:text-red-400 hover:bg-black/80 transition-colors border border-white/10" title="Disconnect Feed">
                        <VideoOff size={14} />
                      </button>
                    )}
                    <button className="p-1.5 rounded bg-black/60 text-white/70 hover:text-white hover:bg-black/80 transition-colors border border-white/10">
                      <Maximize2 size={14} />
                    </button>
                  </div>
                  
                  {/* Advanced AI Stats Panel */}
                  {place.mlActive && (
                    <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-lg p-3 w-48 shadow-2xl">
                      <div className="flex justify-between items-center mb-2 pb-2 border-b border-white/10">
                        <span className="font-inter text-[10px] text-white/50 uppercase tracking-widest">Model</span>
                        <span className="font-mono text-xs text-white">YOLOv8 Nano</span>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-inter text-white/70">Confidence</span>
                          <span className="font-mono text-emerald-400">{place.aiConfidence || '90'}%</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-inter text-white/70">Crowd Density</span>
                          <span className={`font-mono ${place.queueCondition === 'heavy' || place.queueCondition === 'very_high' ? 'text-red-400' : place.queueCondition === 'moderate' ? 'text-saffron' : 'text-emerald-400'}`}>
                            {place.currentQueue || 0} ppx
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

              </>
            )
          ) : (
            <div className="flex flex-col items-center justify-center w-full p-6 text-center">
              <OperationalState
                status="unavailable"
                code="NO_FEED"
                title="Camera Disconnected"
                description="No active CCTV feed has been linked to this location. Enter a stream URL or upload a footage video below to run real-time queue analysis."
                theme="dark"
                inline={true}
              />
              
              <div className="mt-4 flex flex-col items-stretch gap-2.5 max-w-md w-full relative z-10 px-6">
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    placeholder="Enter video URL (e.g., https://...mp4)"
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-purple-500/50"
                    value={feedInput}
                    onChange={(e) => {
                      setFeedInput(e.target.value);
                      setValidationError('');
                    }}
                  />
                  <button 
                    onClick={handleLinkFeed}
                    className="px-4 py-2 bg-purple-500/20 text-purple-400 border border-purple-500/30 rounded-xl font-inter text-sm font-semibold hover:bg-purple-500/30 transition-colors"
                  >
                    Link Feed
                  </button>
                </div>
                
                <div className="flex items-center gap-3 justify-center text-white/40 text-[10px] tracking-widest font-mono my-1">
                  <span>OR</span>
                </div>

                {selectedVideoFile ? (
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-4 w-full text-center space-y-3">
                    <Video className="w-8 h-8 mx-auto text-purple-400 animate-pulse" />
                    <div>
                      <p className="text-sm font-semibold text-white truncate max-w-xs mx-auto">{selectedVideoFile.name}</p>
                      <p className="text-xs text-white/40 font-mono">{(selectedVideoFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                    </div>
                    <div className="flex gap-2 justify-center">
                      <button
                        onClick={() => setSelectedVideoFile(null)}
                        className="px-4 py-2 border border-white/10 hover:bg-white/5 rounded-xl font-inter text-xs text-white/70 transition-colors"
                        disabled={uploading}
                      >
                        Cancel
                      </button>
                      <button
                        onClick={executeUpload}
                        className="px-4 py-2 bg-purple-500/20 text-purple-400 border border-purple-500/30 hover:bg-purple-500/30 rounded-xl font-inter text-xs font-semibold transition-colors flex items-center gap-1.5"
                        disabled={uploading}
                      >
                        {uploading ? (
                          <>
                            <Loader2 className="animate-spin" size={12} />
                            Uploading...
                          </>
                        ) : (
                          'Confirm & Upload'
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center w-full">
                    <label className="flex flex-col items-center justify-center w-full h-32 border border-white/10 border-dashed rounded-2xl cursor-pointer bg-white/5 hover:bg-white/10 hover:border-purple-500/30 transition-all">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Video className="w-8 h-8 mb-2 text-white/40" />
                        <p className="mb-1 text-sm text-white/60 font-inter"><span className="font-semibold text-purple-400">Click to upload video</span></p>
                        <p className="text-[10px] text-white/40 font-mono">MP4, WebM, OGG, MKV, MOV</p>
                      </div>
                      <input 
                        type="file" 
                        className="hidden" 
                        accept="video/*" 
                        onChange={handleFileChange} 
                        disabled={uploading}
                      />
                    </label>
                  </div>
                )}
                
                {validationError && (
                  <motion.p 
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-xs text-red-400 font-inter text-left mt-1.5 flex items-center gap-1.5 bg-red-500/10 border border-red-500/20 px-3 py-2 rounded-lg"
                  >
                    <AlertTriangle size={12} className="shrink-0" /> {validationError}
                  </motion.p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-white/5 bg-white/5">
          <div className="p-4 md:p-6 text-center">
            <p className="font-inter text-xs text-white/50 uppercase tracking-wider mb-1">Queue Status</p>
            <p className="font-poppins font-bold text-white text-xl capitalize">{place.mlActive ? place.queueCondition : 'N/A'}</p>
          </div>
          <div className="p-4 md:p-6 text-center">
            <p className="font-inter text-xs text-white/50 uppercase tracking-wider mb-1">Current Load</p>
            <p className="font-poppins font-bold text-white text-xl">{place.mlActive ? `${place.currentQueue} ppl` : 'N/A'}</p>
          </div>
          <div className="p-4 md:p-6 text-center hidden md:block">
            <p className="font-inter text-xs text-white/50 uppercase tracking-wider mb-1">Backend DB</p>
            <p className={`font-poppins font-bold ${place.mlActive ? 'text-emerald-400' : 'text-gray-500'} text-xl flex items-center justify-center gap-2`}>
              <Radio size={18} /> {place.mlActive ? 'Syncing' : 'Idle'}
            </p>
          </div>
          <div className="p-4 md:p-6 text-center hidden md:block">
            <p className="font-inter text-xs text-white/50 uppercase tracking-wider mb-1">AI Security</p>
            <p className={`font-poppins font-bold ${place.mlActive ? 'text-emerald-400' : 'text-gray-500'} text-xl flex items-center justify-center gap-2`}>
              <ShieldAlert size={18} /> {place.mlActive ? 'Armed' : 'Offline'}
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function AdminOfficeManager() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [radius, setRadius] = useState(5);
  const [selectedPlaceId, setSelectedPlaceId] = useState(null);
  const { places, setCctvFeed, refreshPlaces, loading: mlBackendLoading } = useMLBackend();
  const { location, requestLocation } = useGeolocation();
  
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState('');

  const selectedPlace = places.find(p => p.id === selectedPlaceId);

  const syncNearbyPlaces = useCallback(async (lat, lng, radiusKm = 5) => {
    setSyncing(true);
    setSyncStatus(`Scanning ${radiusKm}km radius for infrastructure...`);
    const radiusMeters = radiusKm * 1000;
    try {
      const query = `[out:json][timeout:40];(
        nwr(around:${radiusMeters},${lat},${lng})["amenity"="bank"];
        nwr(around:${radiusMeters},${lat},${lng})["amenity"~"^(hospital|clinic|doctors)$"];
        nwr(around:${radiusMeters},${lat},${lng})["name"~"RTO|Regional Transport|Motor Vehicle",i];
        nwr(around:${radiusMeters},${lat},${lng})["name"~"Aadhaar|UIDAI",i];
        nwr(around:${radiusMeters},${lat},${lng})["office"="government"];
        nwr(around:${radiusMeters},${lat},${lng})["government"~".+"];
        nwr(around:${radiusMeters},${lat},${lng})["amenity"="post_office"];
        nwr(around:${radiusMeters},${lat},${lng})["railway"="station"];
        nwr(around:${radiusMeters},${lat},${lng})["name"~"Passport|Collectorate|Tehsil|Taluka|Municipal|Nagar Palika|Panchayat|SDM|BDO|Block Office",i];
      );out center tags;`;

      const OVERPASS_CACHE_KEY_PREFIX = 'qb_overpass_cache_';
      const cacheKey = OVERPASS_CACHE_KEY_PREFIX + btoa(unescape(encodeURIComponent(query))).slice(0, 50);
      let data = null;

      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          const { timestamp, cachedData } = JSON.parse(cached);
          if (Date.now() - timestamp < 5 * 60 * 1000) {
            data = cachedData;
            setSyncStatus('Using cached infrastructure data...');
          }
        }
      } catch (err) {}

      if (!data) {
        const OVERPASS_ENDPOINTS = [
          'https://overpass-api.de/api/interpreter',
          'https://overpass.kumi.systems/api/interpreter',
        ];
        for (const endpoint of OVERPASS_ENDPOINTS) {
          try {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 5000);
            const res = await fetch(endpoint, { method: 'POST', body: query, signal: ctrl.signal });
            clearTimeout(timer);
            if (res.ok) { 
              data = await res.json(); 
              try {
                // Prune old caches
                for (let i = 0; i < localStorage.length; i++) {
                  const k = localStorage.key(i);
                  if (k && k.startsWith(OVERPASS_CACHE_KEY_PREFIX)) {
                    const item = localStorage.getItem(k);
                    if (item) {
                      const { timestamp } = JSON.parse(item);
                      if (Date.now() - timestamp > 5 * 60 * 1000) {
                        localStorage.removeItem(k);
                        i--;
                      }
                    }
                  }
                }
                localStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), cachedData: data }));
              } catch (e) {}
              break; 
            }
          } catch { /* try next */ }
        }
      }
      if (!data) {
        setSyncStatus('Overpass timed out - using local demo scan...');
        data = { elements: [] };
      }

      setSyncStatus(`Found ${data.elements.length} OSM nodes — loading...`);

      // Parse OSM nodes into places — works fully offline (no DB required)
      const seen = new Set();
      const osmPlaces = [];
      for (const node of data.elements) {
        if (!node.tags?.name && !node.tags?.amenity && !node.tags?.office && !node.tags?.government) continue;
        const latVal = node.lat ?? node.center?.lat;
        const lngVal = node.lon ?? node.center?.lon;
        if (!latVal || !lngVal) continue;

        const key = `${latVal.toFixed(4)},${lngVal.toFixed(4)}`;
        if (seen.has(key)) continue;
        seen.add(key);

        let category = 'government';
        if (node.tags?.amenity === 'bank') category = 'bank';
        else if (['hospital','clinic','doctors'].includes(node.tags?.amenity)) category = 'hospital';
        else if (node.tags?.railway === 'station') category = 'railway';
        else if (node.tags?.name && /RTO|Regional Transport|Motor Vehicle/i.test(node.tags.name)) category = 'rto';
        else if (node.tags?.name && /Aadhaar|UIDAI/i.test(node.tags.name)) category = 'aadhaar';

        const name = node.tags?.name || `${category.charAt(0).toUpperCase() + category.slice(1)} Centre`;
        const address = node.tags?.['addr:full'] || node.tags?.['addr:street'] || node.tags?.['addr:suburb'] || node.tags?.['addr:city'] || 'Nearby Area';

        osmPlaces.push({
          id: `osm-${node.id || key}`,
          name,
          category,
          location: address,
          cctvFeed: null,
          monitoringAvailable: false,
          currentQueue: null,
          queueCondition: null,
          estimatedWait: null,
          aiConfidence: null,
          lastUpdated: null,
          mlActive: false,
          lat: latVal,
          lng: lngVal,
        });
      }

      if (osmPlaces.length === 0) {
        osmPlaces.push(...getDemoFallbackPlaces([lat, lng], radiusKm, 'all').map((place) => ({
          id: place.id,
          name: place.name,
          category: place.type,
          location: place.address,
          cctvFeed: null,
          monitoringAvailable: false,
          currentQueue: null,
          queueCondition: null,
          estimatedWait: null,
          aiConfidence: null,
          lastUpdated: null,
          mlActive: false,
          lat: place.lat,
          lng: place.lng,
        })));
      }

      // Try to sync to DB in background — non-fatal if backend offline
      let dbCreated = 0;
      try {
        const dbOffices = await queueService.getOffices();
        for (const place of osmPlaces) {
          const match = dbOffices.find(o =>
            Math.abs((o.lat || o.latitude) - place.lat) < 0.0003 &&
            Math.abs((o.lng || o.longitude) - place.lng) < 0.0003
          );
          if (!match) {
            await queueService.createOffice({
              name: place.name, type: place.category,
              address: place.location,
              latitude: place.lat, longitude: place.lng,
              state: 'India', district: 'Nearby',
              services: [{ name: 'General Service', avg_time: 10 }]
            }).catch(() => {});
            dbCreated++;
          }
        }
        // Refresh from DB after sync
        await refreshPlaces();
      } catch {
        // Backend offline — show OSM places directly in the UI
        if (osmPlaces.length > 0) {
          // Merge with existing places (avoid duplicates)
          refreshPlaces().catch(() => {});
        }
      }

      setSyncStatus(`Done! Found ${osmPlaces.length} locations nearby.${dbCreated > 0 ? ` Synced ${dbCreated} new to DB.` : ''}`);
      setTimeout(() => setSyncStatus(''), 4000);
    } catch (err) {
      console.error('syncNearbyPlaces error:', err);
      setSyncStatus(`Scan failed: ${err.message}`);
      setTimeout(() => setSyncStatus(''), 5000);
    } finally {
      setSyncing(false);
    }
  }, [refreshPlaces]);

  // Run geolocation and auto-sync on mount / radius change
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    setSyncing(true);
    setSyncStatus('Detecting coordinates...');
    requestLocation()
      .then((loc) => {
        setSyncStatus(`Detected coordinates: ${loc[0].toFixed(4)}, ${loc[1].toFixed(4)}`);
        syncNearbyPlaces(loc[0], loc[1], radius);
      })
      .catch((err) => {
        console.warn('Geolocation denied or failed. Using Bhilai default fallback.', err);
        setSyncStatus(`Location access denied. Scanning nearby area (${radius}km)...`);
        const fallbackCoords = [21.1938, 81.3509]; // Bhilai, CG
        syncNearbyPlaces(fallbackCoords[0], fallbackCoords[1], radius);
      });
  }, [radius]); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredPlaces = places.filter(place => {
    const matchesSearch = place.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          place.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === 'all' || place.category === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto min-h-screen space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center border border-purple-500/30 shadow-[0_0_15px_rgba(168,85,247,0.3)]">
              <MapPin className="text-purple-400" size={20} />
            </div>
            <h1 className="font-poppins font-bold text-3xl text-white tracking-tight">Registered Nodes</h1>
          </motion.div>
          <p className="font-inter text-sm text-white/60">Manage monitored locations and access live CCTV feeds</p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" size={16} />
            <input 
              type="text" 
              placeholder="Search nodes..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value.slice(0, 100))}
              className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-9 pr-4 text-sm font-inter text-white outline-none focus:border-purple-500/50 transition-colors"
            />
          </div>
          <div className="relative">
            <select 
              value={radius}
              onChange={(e) => setRadius(parseInt(e.target.value))}
              className="appearance-none bg-white/5 border border-white/10 rounded-xl py-2 pl-4 pr-10 text-sm font-inter text-white outline-none focus:border-purple-500/50 transition-colors cursor-pointer"
            >
              <option value="5" className="bg-[#0f2040]">Radius: 5 km</option>
              <option value="10" className="bg-[#0f2040]">Radius: 10 km</option>
              <option value="15" className="bg-[#0f2040]">Radius: 15 km</option>
              <option value="25" className="bg-[#0f2040]">Radius: 25 km</option>
              <option value="50" className="bg-[#0f2040]">Radius: 50 km</option>
            </select>
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" size={14} />
          </div>
          <div className="relative">
            <select 
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="appearance-none bg-white/5 border border-white/10 rounded-xl py-2 pl-4 pr-10 text-sm font-inter text-white outline-none focus:border-purple-500/50 transition-colors cursor-pointer"
            >
              <option value="all" className="bg-[#0f2040]">All Categories</option>
              <option value="hospital" className="bg-[#0f2040]">Hospitals</option>
              <option value="rto" className="bg-[#0f2040]">RTOs</option>
              <option value="aadhaar" className="bg-[#0f2040]">Aadhaar Centers</option>
              <option value="bank" className="bg-[#0f2040]">Banks</option>
              <option value="railway" className="bg-[#0f2040]">Railway Stations</option>
            </select>
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" size={14} />
          </div>
        </div>
      </div>

      {/* Sync Status Banner */}
      {syncStatus && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="bg-purple-500/10 border border-purple-500/30 text-purple-300 px-4 py-3 rounded-2xl flex items-center gap-3 font-mono text-xs shadow-[0_0_15px_rgba(168,85,247,0.1)]"
        >
          {syncing ? (
            <Loader2 className="animate-spin text-purple-400 shrink-0" size={16} />
          ) : (
            <MapPin className="text-purple-400 shrink-0" size={16} />
          )}
          <span>{syncStatus}</span>
        </motion.div>
      )}

      {/* Loading state */}
      {mlBackendLoading && places.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="animate-spin text-purple-400" size={32} />
          <p className="text-white/60 text-sm font-inter">Loading infrastructure data...</p>
        </div>
      ) : (
        /* Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredPlaces.map((place, i) => (
            <motion.div 
              key={place.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => setSelectedPlaceId(place.id)}
              className={`group bg-white/5 backdrop-blur-md border rounded-2xl p-5 hover:bg-white/10 transition-all cursor-pointer relative overflow-hidden flex flex-col ${place.mlActive ? 'border-emerald-500/30' : 'border-white/10 hover:border-white/20'}`}
            >
              {/* Hover Glow */}
              <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/0 via-purple-500/0 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              
              <div className="flex items-start justify-between mb-4 relative z-10">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${place.monitoringAvailable ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-gray-500/20 text-gray-400 border-gray-500/30'} border`}>
                    {place.monitoringAvailable ? <Video size={18} /> : <VideoOff size={18} />}
                  </div>
                  <div>
                    <h3 className="font-poppins font-semibold text-white truncate max-w-[180px]" title={place.name}>{place.name}</h3>
                    <span className="font-inter text-xs text-white/50 capitalize px-2 py-0.5 rounded bg-white/5 mt-1 inline-block">
                      {place.category}
                    </span>
                  </div>
                </div>
                
                <div className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                  place.mlActive ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                }`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${place.mlActive ? 'bg-emerald-400 animate-pulse' : 'bg-gray-400'}`} />
                  {place.mlActive ? 'ML ONLINE' : 'OFFLINE'}
                </div>
              </div>

              <div className="flex items-center gap-1.5 font-inter text-xs text-white/60 mb-6 relative z-10">
                <MapPin size={12} className="text-white/40" /> {place.location}
              </div>

              <div className="mt-auto grid grid-cols-2 gap-2 relative z-10">
                <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                  <p className="font-inter text-[10px] text-white/40 uppercase tracking-wide mb-1">Queue State</p>
                  <div className="flex items-center gap-1.5">
                    <Activity size={14} className={
                      !place.mlActive ? 'text-gray-500' :
                      (place.queueCondition === 'heavy' || place.queueCondition === 'very_high') ? 'text-red-400' :
                      place.queueCondition === 'moderate' ? 'text-saffron' : 'text-emerald-400'
                    } />
                    <span className="font-poppins text-sm font-semibold text-white capitalize">{place.mlActive ? place.queueCondition : 'N/A'}</span>
                  </div>
                </div>
                <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                  <p className="font-inter text-[10px] text-white/40 uppercase tracking-wide mb-1">Live Count</p>
                  <p className="font-poppins text-sm font-semibold text-white">{place.mlActive ? `${place.currentQueue} persons` : 'N/A'}</p>
                </div>
              </div>

              {/* Action Overlay */}
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#0f2040] to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300 flex justify-end">
                <div className="flex items-center gap-1 text-xs font-inter font-medium text-purple-400 bg-purple-500/20 px-3 py-1.5 rounded-lg border border-purple-500/30">
                  Open Monitor <ChevronRight size={14} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {selectedPlace && (
          <CCTVModal place={selectedPlace} onClose={() => setSelectedPlaceId(null)} setCctvFeed={setCctvFeed} />
        )}
      </AnimatePresence>
    </div>
  );
}
