import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, X, Navigation2, Clock, Users, Zap,
  MapPin, ChevronRight, Locate, Star, Loader2, Activity
} from 'lucide-react';

import { CROWD_COLORS } from '@/data/mockOffices';
import CrowdBadge from '@/components/ui/CrowdBadge';
import { SkeletonList } from '@/components/ui/SkeletonCard';
import EmptyState from '@/components/ui/emptyState';
import { useLanguage } from '@/context/LanguageContext';
import { toast } from 'sonner';

import { MapLayerProvider } from '@/context/MapLayerContext';
import FuturisticMap from '@/components/ui/map/FuturisticMap';
import { useGeolocation } from '@/hooks/useGeolocation';
import { TYPE_ICONS } from '@/utils/mapUtils';
import { officePath } from '@/utils/routes';
import { useOverpass } from '@/hooks/useOverpass';
import { useNominatim } from '@/hooks/useNominatim';

const FILTERS = ['All', 'Aadhaar', 'RTO', 'Bank', 'Railway', 'Hospital'];
const DEFAULT_MAP_CENTER = [23.3022, 81.3568];

const INDIAN_CITIES = [
  { name: 'Mumbai', lat: 19.0760, lng: 72.8777 },
  { name: 'Delhi', lat: 28.7041, lng: 77.1025 },
  { name: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { name: 'Hyderabad', lat: 17.3850, lng: 78.4867 },
  { name: 'Ahmedabad', lat: 23.0225, lng: 72.5714 },
  { name: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { name: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  { name: 'Surat', lat: 21.1702, lng: 72.8311 },
  { name: 'Pune', lat: 18.5204, lng: 73.8567 },
  { name: 'Jaipur', lat: 26.9124, lng: 75.7873 },
  { name: 'Lucknow', lat: 26.8467, lng: 80.9462 },
  { name: 'Kanpur', lat: 26.4499, lng: 80.3319 },
  { name: 'Nagpur', lat: 21.1458, lng: 79.0882 },
  { name: 'Indore', lat: 22.7196, lng: 75.8577 },
  { name: 'Thane', lat: 19.2183, lng: 72.9781 },
  { name: 'Bhopal', lat: 23.2599, lng: 77.4126 },
  { name: 'Visakhapatnam', lat: 17.6868, lng: 83.2185 },
  { name: 'Patna', lat: 25.5941, lng: 85.1376 },
  { name: 'Vadodara', lat: 22.3072, lng: 73.1812 },
  { name: 'Ghaziabad', lat: 28.6692, lng: 77.4538 },
  { name: 'Ludhiana', lat: 30.9010, lng: 75.8573 },
  { name: 'Agra', lat: 27.1767, lng: 78.0081 },
  { name: 'Nashik', lat: 19.9975, lng: 73.7898 },
  { name: 'Ranchi', lat: 23.3441, lng: 85.3096 },
  { name: 'Guwahati', lat: 26.1445, lng: 91.7362 },
  { name: 'Chandigarh', lat: 30.7333, lng: 76.7794 },
  { name: 'Shahdol', lat: 23.3022, lng: 81.3568 }
].sort((a, b) => a.name.localeCompare(b.name));

const OfficeListItem = React.memo(function OfficeListItem({ office, onClick }) {
  const { t } = useLanguage();
  const hasMonitoring = office.monitoringAvailable || office.mlActive || (office.cctvFeeds?.length ?? 0) > 0 || (office.rawCameras?.length ?? 0) > 0;
  const isOffline = office.crowdLevel == null && !hasMonitoring;
  const crowdConfig = isOffline ? { light: '#f3f4f6', bg: '#9ca3af' } : (CROWD_COLORS[office.crowdLevel] || CROWD_COLORS.low);
  
  return (
    <motion.button
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="w-full text-left p-4 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors border-b border-border/30 dark:border-white/10 last:border-0 focus:outline-none"
    >
      <div className="flex items-start gap-3">
        <div
          className="w-11 h-11 rounded-2xl flex items-center justify-center text-lg shrink-0"
          style={{ backgroundColor: crowdConfig.light }}
        >
          {TYPE_ICONS[office.type] || '🏛️'}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <p className="font-poppins font-semibold text-sm text-foreground truncate">{office.name}</p>
            {isOffline ? (
              <span className="text-[10px] font-bold text-gray-400 bg-gray-100 dark:bg-white/10 px-2 py-0.5 rounded-full uppercase tracking-wider">Offline</span>
            ) : !office.crowdLevel && hasMonitoring ? (
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded-full uppercase tracking-wider">Processing</span>
            ) : (
              <CrowdBadge level={office.crowdLevel} size="xs" />
            )}
          </div>
          <p className="font-inter text-xs text-muted-foreground truncate">{office.address}</p>
          <div className="flex items-center gap-3 mt-2">
            <span className="flex items-center gap-1 text-xs font-inter text-foreground">
              <Clock size={10} className="text-muted-foreground" />
              <span className="font-medium">{isOffline ? 'N/A' : `${office.avgWait ?? 0} ${t('map.minWait')}`}</span>
            </span>
            <span className="flex items-center gap-1 text-xs font-inter text-muted-foreground">
              <Navigation2 size={10} />
              {office.distance}
            </span>
            <span className="flex items-center gap-1 text-xs font-inter text-muted-foreground">
              <Star size={10} className="text-saffron fill-saffron" />
              {office.rating}
            </span>
          </div>
        </div>
      </div>
    </motion.button>
  );
});

function OfficeBottomSheet({ office, onClose }) {
  const { t } = useLanguage();
  const hasMonitoring = office.monitoringAvailable || office.mlActive || (office.cctvFeeds?.length ?? 0) > 0 || (office.rawCameras?.length ?? 0) > 0;
  const isOffline = office.crowdLevel == null && !hasMonitoring;
  const crowdConfig = isOffline ? { light: '#f3f4f6', bg: '#9ca3af' } : (CROWD_COLORS[office.crowdLevel] || CROWD_COLORS.low);
  const pct = isOffline ? 0 : Math.round((office.currentOccupancy / office.maxCapacity) * 100);

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
      className="absolute bottom-0 left-0 right-0 md:left-auto md:right-4 md:top-4 md:bottom-4 md:w-[400px] z-30 rounded-t-[28px] md:rounded-[28px] bg-white dark:bg-[#0f2040] shadow-2xl flex flex-col border border-border/20 dark:border-white/10"
      style={{ maxHeight: '70vh' }}
    >
      <div className="sticky top-0 bg-white dark:bg-[#0f2040] rounded-t-[28px] md:rounded-t-[28px] z-10 pt-3 md:pt-4 pb-1 shrink-0">
        <div className="flex justify-center mb-2 md:hidden">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>
        <div className="flex items-start justify-between px-5 pb-3 border-b border-border/30">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl"
              style={{ backgroundColor: crowdConfig.light }}
            >
              {TYPE_ICONS[office.type] || '🏛️'}
            </div>
            <div>
              <h3 className="font-poppins font-bold text-base text-foreground leading-tight max-w-[200px] truncate">{office.name}</h3>
              <p className="font-inter text-xs text-muted-foreground mt-0.5">{office.city} • {office.distance}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors shrink-0"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="px-5 py-4 space-y-4 overflow-y-auto flex-1">
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { val: isOffline ? 'N/A' : office.currentQueue ?? 0, label: t('map.sheet.inQueue'), color: isOffline ? '#9ca3af' : '#FF9933' },
            { val: isOffline ? 'N/A' : `${office.avgWait ?? 0}m`, label: t('map.sheet.estWait'), color: isOffline ? '#9ca3af' : '#1FA971' },
            { val: isOffline ? 'N/A' : `${pct}%`, label: t('map.sheet.capacity'), color: isOffline ? '#9ca3af' : '#4F46E5' },
          ].map((s, i) => (
            <div key={i} className="bg-[#F8FAFC] dark:bg-white/8 rounded-2xl p-3 text-center">
              <p className="font-poppins font-bold text-xl" style={{ color: s.color }}>{s.val}</p>
              <p className="font-inter text-xs text-muted-foreground mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        <div>
          <div className="flex justify-between mb-1.5">
            <span className="font-inter text-xs text-muted-foreground">{t('map.sheet.occupancy')}</span>
            <span className="font-inter text-xs font-medium" style={{ color: crowdConfig.bg }}>
              {isOffline ? 'Monitoring Offline' : office.crowdLevel ? `${pct}% full` : 'CCTV processing'}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-gray-100 relative overflow-hidden">
            {!isOffline && (
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className="h-full rounded-full"
                style={{ backgroundColor: crowdConfig.bg }}
              />
            )}
            {isOffline && <div className="h-full w-full bg-gray-300" />}
          </div>
        </div>

        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#0B1F3A]/5 border border-[#0B1F3A]/10">
          <Zap size={14} className={`${isOffline ? 'text-gray-400' : 'text-saffron'} shrink-0 mt-0.5`} />
          <p className="font-inter text-xs text-foreground/70 leading-relaxed">
            {isOffline ? 'No live CCTV feeds found for this location. ML engine offline.' : office.aiPrediction || 'CCTV footage is linked. Live crowd status will update as the ML engine processes frames.'}
          </p>
        </div>

        <div className="flex gap-2.5 pb-2">
          <Link to={officePath(office)} className="flex-1">
            <button className="w-full py-3.5 rounded-2xl bg-[#0B1F3A] text-white font-poppins font-semibold text-sm hover:opacity-90 transition-opacity">
              {t('map.sheet.fullDetails')}
            </button>
          </Link>
          <Link to={officePath(office)} className="flex-1">
            <button className="w-full py-3.5 rounded-2xl bg-saffron text-[#0B1F3A] font-poppins font-bold text-sm saffron-glow hover:opacity-95 transition-opacity">
              {t('map.sheet.bookToken')}
            </button>
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

function MapDashboardContent() {
  const [filter, setFilter] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [selectedOffice, setSelectedOffice] = useState(null);
  const [showList, setShowList] = useState(false);
  const [radius, setRadius] = useState(5);
  const [selectedCity, setSelectedCity] = useState('');

  const cachedLocStr = localStorage.getItem('locationCache');
  let cachedLoc = null;
  try {
    const parsed = cachedLocStr ? JSON.parse(cachedLocStr) : null;
    cachedLoc = Array.isArray(parsed) ? parsed : null;
  } catch {
    cachedLoc = null;
  }

  const [mapCenter, setMapCenter] = useState(cachedLoc || DEFAULT_MAP_CENTER);
  const [mapZoom, setMapZoom] = useState(13);
  const [showLocationPopup, setShowLocationPopup] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [mapBounds, setMapBounds] = useState(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [liveRefreshTick, setLiveRefreshTick] = useState(0);

  // Double click location feature
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingLocation, setPendingLocation] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setMapLoaded(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setLiveRefreshTick(tick => tick + 1), 2500);
    return () => clearInterval(interval);
  }, []);

  const { t } = useLanguage();
  const { location, requestLocation } = useGeolocation();
  const { locations: overpassLocations, loading: overpassLoading, fetchNearby, refreshLiveData } = useOverpass();
  const { results: searchResults, loading: searchLoading, search, setResults: setSearchResults } = useNominatim();

  const handleMapClick = () => {
    if (!localStorage.getItem('locationSet') && !cachedLoc) {
      setShowLocationPopup(true);
    }
  };

  const handleMapDblClick = (e) => {
    setPendingLocation([e.latlng.lat, e.latlng.lng]);
    setShowConfirmDialog(true);
  };

  const confirmLocation = () => {
    if (pendingLocation) {
      setMapCenter(pendingLocation);
      setMapZoom(14);
      localStorage.setItem('locationSet', 'true');
      localStorage.setItem('locationCache', JSON.stringify(pendingLocation));
      toast.success("Location set successfully!");
    }
    setShowConfirmDialog(false);
    setPendingLocation(null);
  };

  useEffect(() => {
    if (!cachedLoc && location) {
      setMapCenter(location);
      setMapZoom(13);
      // Try to match location to a city
      const closest = INDIAN_CITIES.find(c => 
        Math.abs(c.lat - location[0]) < 0.1 && Math.abs(c.lng - location[1]) < 0.1
      );
      if (closest) setSelectedCity(closest.name);
    }
  }, [cachedLoc, location]);

  const handleCityChange = (e) => {
    const cityName = e.target.value;
    setSelectedCity(cityName);
    if (cityName) {
      const city = INDIAN_CITIES.find(c => c.name === cityName);
      if (city) {
        const loc = [city.lat, city.lng];
        setMapCenter(loc);
        setMapZoom(13);
        localStorage.setItem('locationSet', 'true');
        localStorage.setItem('locationCache', JSON.stringify(loc));
      }
    }
  };

  const lastFetchCenter = useRef(null);
  useEffect(() => {
    if (!mapBounds) return;
    const sw = mapBounds._southWest || (mapBounds.getSouthWest?.());
    const ne = mapBounds._northEast || (mapBounds.getNorthEast?.());
    if (!sw || !ne) return;
    const centerLat = (sw.lat + ne.lat) / 2;
    const centerLng = (sw.lng + ne.lng) / 2;
    if (lastFetchCenter.current) {
      const [lastLat, lastLng, lastFilter, lastRadius] = lastFetchCenter.current;
      const moved = Math.abs(centerLat - lastLat) > 0.005 || Math.abs(centerLng - lastLng) > 0.005;
      if (!moved && filter === lastFilter && radius === lastRadius) return;
    }
    lastFetchCenter.current = [centerLat, centerLng, filter, radius];
    fetchNearby(mapBounds, filter, radius, [centerLat, centerLng], `${centerLat.toFixed(3)}:${centerLng.toFixed(3)}:${filter}:${radius}`);
  }, [mapBounds, filter, radius, fetchNearby]);

  useEffect(() => {
    if (!mapBounds) return;
    const sw = mapBounds._southWest || (mapBounds.getSouthWest?.());
    const ne = mapBounds._northEast || (mapBounds.getNorthEast?.());
    if (!sw || !ne) return;
    const centerLat = (sw.lat + ne.lat) / 2;
    const centerLng = (sw.lng + ne.lng) / 2;
    refreshLiveData(filter, radius, [centerLat, centerLng]);
  }, [liveRefreshTick, mapBounds, filter, radius, refreshLiveData]);

  useEffect(() => {
    if (!selectedOffice) return;
    const updated = overpassLocations.find((office) => office.id === selectedOffice.id);
    if (updated) setSelectedOffice(updated);
  }, [overpassLocations, selectedOffice]);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchInput(val);
    search(val);
  };

  const handleSelectSearchResult = (result) => {
    setMapCenter([parseFloat(result.lat), parseFloat(result.lon)]);
    setMapZoom(15);
    setSearchInput('');
    setSearchResults([]);
  };

  const handleLocationRequest = () => {
    setLocationError(null);
    requestLocation()
      .then((loc) => {
        toast.success("Location loaded successfully!");
        localStorage.setItem('locationSet', 'true');
        localStorage.setItem('locationCache', JSON.stringify(loc));
        setShowLocationPopup(false);
        setMapCenter(loc);
        setMapZoom(13);
        
        // Auto-select city if match found
        const closest = INDIAN_CITIES.find(c => 
          Math.abs(c.lat - loc[0]) < 0.1 && Math.abs(c.lng - loc[1]) < 0.1
        );
        if (closest) setSelectedCity(closest.name);
      })
      .catch(() => {
        setLocationError("Location access denied. Please enable it in your browser settings to automatically center the map, or continue to search manually.");
      });
  };

  const liveCount = overpassLocations.filter(o => o.crowdLevel != null || o.monitoringAvailable || o.mlActive || (o.cctvFeeds?.length ?? 0) > 0 || (o.rawCameras?.length ?? 0) > 0).length;
  const offlineCount = overpassLocations.length - liveCount;

  return (
    <div className="w-full flex flex-col" style={{ minHeight: 'calc(100vh - 80px)' }}>

      {/* ── Desktop page header ── */}
      <div className="hidden md:flex items-center justify-between mb-4 px-1">
        <div>
          <h1 className="font-poppins font-bold text-xl text-foreground dark:text-white flex items-center gap-2">
            <MapPin size={20} className="text-saffron" />
            Live Office Map
          </h1>
          <p className="font-inter text-xs text-muted-foreground mt-0.5">
            Real-time crowd monitoring across government offices
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1FA971]/10 border border-[#1FA971]/20">
            <span className="w-2 h-2 rounded-full bg-[#1FA971] pulse-green inline-block" />
            <span className="font-inter text-xs font-medium text-[#1FA971]">{liveCount} Live</span>
          </div>
          {offlineCount > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gray-100 dark:bg-white/8 border border-gray-200 dark:border-white/10">
              <span className="w-2 h-2 rounded-full bg-gray-400 inline-block" />
              <span className="font-inter text-xs font-medium text-gray-500 dark:text-white/50">{offlineCount} Offline</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#4F46E5]/10 border border-[#4F46E5]/20">
            <Activity size={12} className="text-[#4F46E5]" />
            <span className="font-inter text-xs font-medium text-[#4F46E5]">{overpassLocations.length} in view</span>
          </div>
        </div>
      </div>

      {/* ── Map wrapper: border styling via CSS class, NO overflow:hidden, NO border-radius on inner map ── */}
      <div className="map-page-wrapper flex-1 relative">

        {/* Corner bracket accents */}
        <div className="map-corner map-corner-tl" />
        <div className="map-corner map-corner-tr" />
        <div className="map-corner map-corner-bl" />
        <div className="map-corner map-corner-br" />

        {/* The actual map — full bleed, no radius clipping */}
        <div className="relative w-full h-full min-h-[620px]" style={{ height: 'calc(100vh - 180px)' }}>
          <FuturisticMap
            offices={overpassLocations}
            onSelect={o => { setSelectedOffice(o); setShowList(false); }}
            userLocation={location}
            center={mapCenter}
            zoom={mapZoom}
            onBoundsChange={setMapBounds}
            onMapClick={handleMapClick}
            onMapDblClick={handleMapDblClick}
            onMapInit={() => setMapLoaded(true)}
          />

          {/* Map loading overlay */}
          <AnimatePresence>
            {!mapLoaded && (
              <motion.div
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-[1000] bg-[#071020] flex items-center justify-center"
              >
                <div className="flex flex-col items-center gap-4">
                  <Loader2 size={32} className="text-saffron animate-spin" />
                  <p className="text-white font-poppins text-sm">Initializing Map...</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Floating search + filters (top-left) ── */}
          <div className="absolute top-4 left-4 right-4 md:w-[350px] z-[500] space-y-2">
            <div className="bg-white dark:bg-[#1a3a5f]/90 backdrop-blur-md rounded-2xl shadow-xl flex items-center gap-2 px-4 py-3 border border-border/20 dark:border-white/10 relative">
              <Search size={15} className="text-muted-foreground shrink-0" />
              <input
                type="text"
                placeholder={t('map.search')}
                value={searchInput}
                onChange={handleSearchChange}
                className="flex-1 font-inter text-sm bg-transparent outline-none placeholder:text-muted-foreground dark:placeholder:text-white/40 w-full text-foreground dark:text-white"
              />
              {searchLoading ? (
                <Loader2 size={14} className="text-saffron animate-spin" />
              ) : searchInput ? (
                <button onClick={() => { setSearchInput(''); setSearchResults([]); }}>
                  <X size={14} className="text-muted-foreground hover:text-foreground transition-colors" />
                </button>
              ) : (
                <Locate size={14} className="text-[#4F46E5] cursor-pointer" onClick={handleLocationRequest} />
              )}

              <AnimatePresence>
                {searchResults.length > 0 && searchInput.length >= 3 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-[#0f2040] rounded-2xl shadow-2xl border border-border/20 dark:border-white/10 overflow-hidden"
                  >
                    {searchResults.map((res) => (
                      <button
                        key={res.place_id}
                        onClick={() => handleSelectSearchResult(res)}
                        className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-white/5 border-b border-border/10 dark:border-white/5 last:border-0"
                      >
                        <p className="font-poppins font-medium text-sm text-foreground truncate">{res.display_name.split(',')[0]}</p>
                        <p className="font-inter text-xs text-muted-foreground truncate">{res.display_name}</p>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="w-full mt-1">
              <div className="flex flex-wrap gap-2 pb-0.5">
                {FILTERS.map(f => (
                  <button
                    key={f}
                    onClick={() => { setFilter(f); setSelectedOffice(null); }}
                    className={`shrink-0 px-3 py-1.5 rounded-full font-inter text-xs font-medium transition-all ${
                      filter === f
                        ? 'bg-saffron text-[#0B1F3A] shadow-md font-semibold'
                        : 'bg-white dark:bg-[#1a3a5f]/70 text-foreground dark:text-white shadow-sm backdrop-blur-sm'
                    }`}
                  >
                    {f === 'All' ? t('map.filters.all') : t(`category.${f}`)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ── Desktop: City + Radius + Fetch Location (top-right) ── */}
          <div className="absolute top-4 right-4 z-[500] hidden md:flex items-center gap-2">
            <select
              value={selectedCity}
              onChange={handleCityChange}
              className="appearance-none bg-white dark:bg-[#1a3a5f]/90 backdrop-blur-md rounded-2xl shadow-xl px-4 py-2.5 border border-border/20 dark:border-white/10 font-poppins font-semibold text-sm cursor-pointer outline-none text-foreground dark:text-white max-w-[150px] truncate"
            >
              <option value="" className="bg-[#1a3a5f] text-white">Select City...</option>
              {INDIAN_CITIES.map(city => (
                <option key={city.name} value={city.name} className="bg-[#1a3a5f] text-white">{city.name}</option>
              ))}
            </select>
            <select
              value={radius}
              onChange={(e) => setRadius(parseInt(e.target.value))}
              className="appearance-none bg-white dark:bg-[#1a3a5f]/90 backdrop-blur-md rounded-2xl shadow-xl px-4 py-2.5 border border-border/20 dark:border-white/10 font-poppins font-semibold text-sm cursor-pointer outline-none text-foreground dark:text-white"
            >
              <option value="5"  className="bg-[#1a3a5f] text-white">Radius: 5 km</option>
              <option value="10" className="bg-[#1a3a5f] text-white">Radius: 10 km</option>
              <option value="15" className="bg-[#1a3a5f] text-white">Radius: 15 km</option>
              <option value="25" className="bg-[#1a3a5f] text-white">Radius: 25 km</option>
              <option value="50" className="bg-[#1a3a5f] text-white">Radius: 50 km</option>
            </select>
            <button
              onClick={handleLocationRequest}
              className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-[#1a3a5f]/90 backdrop-blur-md rounded-2xl shadow-xl border border-border/20 dark:border-white/10 font-poppins font-semibold text-sm text-foreground hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
            >
              <Locate size={16} className="text-[#4F46E5]" />
              Fetch Location
            </button>
          </div>

          {/* ── Mobile: City + Radius + Fetch Location ── */}
          <div className="absolute top-[100px] right-4 z-[500] md:hidden flex gap-2">
            <select
              value={selectedCity}
              onChange={handleCityChange}
              className="appearance-none bg-white dark:bg-[#1a3a5f]/90 backdrop-blur-md rounded-xl shadow-xl px-3 py-2 border border-border/20 dark:border-white/10 font-poppins font-semibold text-xs cursor-pointer outline-none text-foreground dark:text-white max-w-[100px] truncate"
            >
              <option value="" className="bg-[#1a3a5f] text-white">City...</option>
              {INDIAN_CITIES.map(city => (
                <option key={city.name} value={city.name} className="bg-[#1a3a5f] text-white">{city.name}</option>
              ))}
            </select>
            <select
              value={radius}
              onChange={(e) => setRadius(parseInt(e.target.value))}
              className="appearance-none bg-white dark:bg-[#1a3a5f]/90 backdrop-blur-md rounded-xl shadow-xl px-3 py-2 border border-border/20 dark:border-white/10 font-poppins font-semibold text-xs cursor-pointer outline-none text-foreground dark:text-white"
            >
              <option value="5"  className="bg-[#1a3a5f] text-white">5 km</option>
              <option value="10" className="bg-[#1a3a5f] text-white">10 km</option>
              <option value="15" className="bg-[#1a3a5f] text-white">15 km</option>
              <option value="25" className="bg-[#1a3a5f] text-white">25 km</option>
              <option value="50" className="bg-[#1a3a5f] text-white">50 km</option>
            </select>
            <button
              onClick={handleLocationRequest}
              className="w-10 h-10 flex items-center justify-center bg-white dark:bg-[#1a3a5f]/90 backdrop-blur-md rounded-xl shadow-xl border border-border/20 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
            >
              <Locate size={18} className="text-[#4F46E5]" />
            </button>
          </div>

          {/* ── Legend (below radius on mobile, fixed position on desktop) ── */}
          <div className="absolute top-[148px] md:top-20 right-4 z-20">
            <div className="bg-white/92 dark:bg-[#0B1F3A]/92 backdrop-blur-sm rounded-2xl px-3 py-2.5 shadow-lg border border-border/20 dark:border-white/10 space-y-1.5">
              <p className="font-inter text-[9px] font-bold uppercase tracking-widest text-muted-foreground dark:text-white/40 mb-1.5">Crowd Level</p>
              {[
                { color: '#1FA971', label: t('map.legend.low'),      glow: 'rgba(31,169,113,0.4)' },
                { color: '#F5B700', label: t('map.legend.moderate'), glow: 'rgba(245,183,0,0.4)' },
                { color: '#E63946', label: t('map.legend.crowded'),  glow: 'rgba(230,57,70,0.4)' },
                { color: '#9ca3af', label: 'Offline',                glow: 'rgba(156,163,175,0.3)' },
              ].map(l => (
                <div key={l.label} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: l.color, boxShadow: `0 0 5px 1px ${l.glow}` }} />
                  <span className="font-inter text-[10px] text-foreground/70 dark:text-white/70">{l.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Scanning indicator ── */}
          <AnimatePresence>
            {overpassLoading && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute bottom-20 right-1/2 translate-x-1/2 md:translate-x-0 md:right-20 md:bottom-5 z-[400] bg-[#0B1F3A]/80 backdrop-blur-sm text-white px-4 py-2 rounded-full text-xs flex items-center gap-2 border border-white/10"
              >
                <Loader2 size={12} className="animate-spin text-saffron" />
                Scanning area...
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── "X Offices" button — fixed width, no translate to avoid jump on tap ── */}
          <div className="absolute bottom-5 left-0 right-0 z-20 flex justify-center pointer-events-none">
            <button
              onClick={() => { setShowList(true); setSelectedOffice(null); }}
              className="pointer-events-auto flex items-center gap-2 px-5 py-3 rounded-2xl shadow-xl font-inter font-semibold text-sm active:scale-95 transition-transform"
              style={{ background: 'linear-gradient(135deg, #0B1F3A, #1a3a6b)' }}
            >
              <Users size={15} className="text-white" />
              <span className="text-white">{overpassLocations.length} {t('map.bottom.offices')}</span>
              <ChevronRight size={14} className="text-white/60" />
            </button>
          </div>

          {/* ── Office detail sheet ── */}
          <AnimatePresence>
            {selectedOffice && !showList && (
              <OfficeBottomSheet
                office={selectedOffice}
                onClose={() => setSelectedOffice(null)}
              />
            )}
          </AnimatePresence>

          {/* ── Office list sheet ── */}
          <AnimatePresence>
            {showList && (
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                className="absolute bottom-0 left-0 right-0 md:left-auto md:right-4 md:top-4 md:bottom-4 md:w-[400px] bg-white dark:bg-[#0f2040] rounded-t-[28px] md:rounded-[28px] shadow-2xl z-30 flex flex-col border border-border/20 dark:border-white/10"
              >
                <div className="sticky top-0 bg-white dark:bg-[#0f2040] rounded-t-[28px] z-10 shrink-0">
                  <div className="flex justify-center pt-3 pb-1 md:hidden">
                    <div className="w-10 h-1 rounded-full bg-gray-200" />
                  </div>
                  <div className="flex items-center justify-between px-5 py-4 border-b border-border/30">
                    <div>
                      <h3 className="font-poppins font-bold text-base">{t('map.bottom.nearby')}</h3>
                      <p className="font-inter text-xs text-muted-foreground">{overpassLocations.length} {t('map.bottom.found')}</p>
                    </div>
                    <button
                      onClick={() => setShowList(false)}
                      className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
                <div className="overflow-y-auto flex-1 pb-4">
                  {overpassLoading && overpassLocations.length === 0 ? (
                    <div className="p-4"><SkeletonList count={3} /></div>
                  ) : overpassLocations.length === 0 ? (
                    <EmptyState icon="📍" title={t('map.empty.title')} description={t('map.empty.desc')} />
                  ) : (
                    overpassLocations.map(office => (
                      <OfficeListItem
                        key={office.id}
                        office={office}
                        onClick={() => { setSelectedOffice(office); setShowList(false); }}
                      />
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Location permission popup ── */}
          <AnimatePresence>
            {showLocationPopup && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B1F3A]/60 backdrop-blur-sm p-4">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="bg-white rounded-3xl p-6 md:p-8 shadow-2xl max-w-sm w-full border border-border/20 text-center"
                >
                  <div className="mb-6">
                    <div className="w-16 h-16 bg-[#1FA971]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                      <MapPin size={32} color="#1FA971" />
                    </div>
                    <h2 className="font-poppins font-bold text-xl text-foreground mb-2">{t('map.locationPopup.title')}</h2>
                    <p className="font-inter text-sm text-muted-foreground">{t('map.locationPopup.desc')}</p>
                    {locationError && (
                      <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-left">
                        <p className="font-inter text-xs text-red-600 leading-relaxed">{locationError}</p>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-3">
                    <button
                      onClick={handleLocationRequest}
                      className="w-full py-3.5 rounded-2xl bg-[#0B1F3A] text-white font-poppins font-semibold text-sm shadow-md hover:opacity-90 transition-opacity"
                    >
                      {t('map.locationPopup.allow')}
                    </button>
                    <button
                      onClick={() => { localStorage.setItem('locationSet', 'true'); setShowLocationPopup(false); }}
                      className="w-full py-3.5 rounded-2xl bg-white border border-border/50 text-foreground font-poppins font-semibold text-sm hover:bg-gray-50 transition-colors"
                    >
                      {t('map.locationPopup.enterManually')}
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* ── Confirm Location DblClick Popup ── */}
          <AnimatePresence>
            {showConfirmDialog && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B1F3A]/60 backdrop-blur-sm p-4">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="bg-white dark:bg-[#0f2040] rounded-3xl p-6 md:p-8 shadow-2xl max-w-sm w-full border border-border/20 dark:border-white/10 text-center"
                >
                  <div className="mb-6">
                    <div className="w-16 h-16 bg-[#1FA971]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Navigation2 size={32} color="#1FA971" />
                    </div>
                    <h2 className="font-poppins font-bold text-xl text-foreground dark:text-white mb-2">Set as Location?</h2>
                    <p className="font-inter text-sm text-muted-foreground dark:text-white/70">
                      Do you want to set this pinned point as your current location to fetch nearby offices?
                    </p>
                  </div>
                  <div className="flex flex-col gap-3">
                    <button
                      onClick={confirmLocation}
                      className="w-full py-3.5 rounded-2xl bg-saffron text-[#0B1F3A] font-poppins font-semibold text-sm shadow-md hover:opacity-95 transition-opacity"
                    >
                      Yes, Set Location
                    </button>
                    <button
                      onClick={() => { setShowConfirmDialog(false); setPendingLocation(null); }}
                      className="w-full py-3.5 rounded-2xl bg-transparent border border-border/50 dark:border-white/20 text-foreground dark:text-white font-poppins font-semibold text-sm hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export default function MapDashboard() {
  return (
    <MapLayerProvider>
      <MapDashboardContent />
    </MapLayerProvider>
  );
}
