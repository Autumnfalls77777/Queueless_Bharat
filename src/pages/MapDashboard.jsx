import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, X, Navigation2, Clock, Users, Zap,
  MapPin, ChevronRight, Locate, Star, Loader2
} from 'lucide-react';

import { CROWD_COLORS, OFFICE_TYPES } from '@/data/mockOffices';
import CrowdBadge from '@/components/ui/CrowdBadge';
import { SkeletonList } from '@/components/ui/SkeletonCard';
import EmptyState from '@/components/ui/emptyState';
import { useLanguage } from '@/context/LanguageContext';
import { toast } from 'sonner';

import { MapLayerProvider } from '@/context/MapLayerContext';
import FuturisticMap from '@/components/ui/map/FuturisticMap';
import { useGeolocation } from '@/hooks/useGeolocation';
import { TYPE_ICONS } from '@/utils/mapUtils';
import { useOverpass } from '@/hooks/useOverpass';
import { useNominatim } from '@/hooks/useNominatim';

const FILTERS = ['All', 'Aadhaar', 'RTO', 'Bank', 'Railway', 'Hospital'];

const OfficeListItem = React.memo(function OfficeListItem({ office, onClick }) {
  const { t } = useLanguage();
  const isOffline = office.crowdLevel == null;
  const crowdConfig = isOffline ? { light: '#f3f4f6', bg: '#9ca3af' } : CROWD_COLORS[office.crowdLevel];
  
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
            ) : (
              <CrowdBadge level={office.crowdLevel} size="xs" />
            )}
          </div>
          <p className="font-inter text-xs text-muted-foreground truncate">{office.address}</p>
          <div className="flex items-center gap-3 mt-2">
            <span className="flex items-center gap-1 text-xs font-inter text-foreground">
              <Clock size={10} className="text-muted-foreground" />
              <span className="font-medium">{isOffline ? 'N/A' : `${office.avgWait} ${t('map.minWait')}`}</span>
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
  const isOffline = office.crowdLevel == null;
  const crowdConfig = isOffline ? { light: '#f3f4f6', bg: '#9ca3af' } : CROWD_COLORS[office.crowdLevel];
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
            { val: isOffline ? 'N/A' : office.currentQueue, label: t('map.sheet.inQueue'), color: isOffline ? '#9ca3af' : '#FF9933' },
            { val: isOffline ? 'N/A' : `${office.avgWait}m`, label: t('map.sheet.estWait'), color: isOffline ? '#9ca3af' : '#1FA971' },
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
              {isOffline ? 'Monitoring Offline' : `${pct}% full`}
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
            {isOffline && (
               <div className="h-full w-full bg-gray-300" />
            )}
          </div>
        </div>

        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#0B1F3A]/5 border border-[#0B1F3A]/10">
          <Zap size={14} className={`${isOffline ? 'text-gray-400' : 'text-saffron'} shrink-0 mt-0.5`} />
          <p className="font-inter text-xs text-foreground/70 leading-relaxed">
            {isOffline ? 'No live CCTV feeds found for this location. ML engine offline.' : office.aiPrediction}
          </p>
        </div>

        <div className="flex gap-2.5 pb-2">
          <Link to={`/office/${office.id}`} className="flex-1">
            <button className="w-full py-3.5 rounded-2xl bg-[#0B1F3A] text-white font-poppins font-semibold text-sm hover:opacity-90 transition-opacity">
              {t('map.sheet.fullDetails')}
            </button>
          </Link>
          <Link to={`/office/${office.id}`} className="flex-1">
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
  const cachedLocStr = localStorage.getItem('locationCache');
  const cachedLoc = cachedLocStr ? JSON.parse(cachedLocStr) : null;

  const [mapCenter, setMapCenter] = useState(cachedLoc || [20.5937, 78.9629]);
  const [mapZoom, setMapZoom] = useState(cachedLoc ? 13 : 5);
  const [showLocationPopup, setShowLocationPopup] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [mapBounds, setMapBounds] = useState(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMapLoaded(true), 1200);
    return () => clearTimeout(t);
  }, []);

  const { t } = useLanguage();
  const { location, requestLocation } = useGeolocation();
  const { locations: overpassLocations, loading: overpassLoading, fetchNearby } = useOverpass();
  const { results: searchResults, loading: searchLoading, search, setResults: setSearchResults } = useNominatim();

  const handleMapClick = () => {
    if (!localStorage.getItem('locationSet') && !cachedLoc) {
      setShowLocationPopup(true);
    }
  };

  // Fetch nearby places when map bounds, category filter, or radius changes
  useEffect(() => {
    if (mapBounds) {
      const sw = mapBounds._southWest || (mapBounds.getSouthWest && mapBounds.getSouthWest());
      const ne = mapBounds._northEast || (mapBounds.getNorthEast && mapBounds.getNorthEast());
      if (sw && ne) {
        const centerLat = (sw.lat + ne.lat) / 2;
        const centerLng = (sw.lng + ne.lng) / 2;
        fetchNearby(mapBounds, filter, radius, [centerLat, centerLng]);
      } else {
        fetchNearby(mapBounds, filter, radius);
      }
    }
  }, [mapBounds, filter, radius, fetchNearby]);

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
      })
      .catch(() => {
        setLocationError("Location access denied. Please enable it in your browser settings to automatically center the map, or continue to search manually.");
      });
  };

  return (
    <div className="flex flex-col relative overflow-hidden h-[calc(100vh-80px)] md:h-[calc(100vh-120px)] w-full md:rounded-3xl shadow-xl border-0 md:border md:border-border/30 z-0">
      <div className="flex-1 relative">
        <FuturisticMap
          offices={overpassLocations}
          onSelect={o => { setSelectedOffice(o); setShowList(false); }}
          userLocation={location}
          center={mapCenter}
          zoom={mapZoom}
          onBoundsChange={setMapBounds}
          onMapClick={handleMapClick}
          onMapInit={() => setMapLoaded(true)}
        />
        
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

        {/* Floating search + filters */}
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

            {/* Search Results Dropdown */}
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

          <div className="overflow-hidden cursor-grab active:cursor-grabbing w-full">
            <motion.div drag="x" dragConstraints={{ left: -250, right: 0 }} className="flex gap-2 pb-0.5 w-max pr-4">
            {FILTERS.map(f => (
              <motion.button
                key={f}
                whileTap={{ scale: 0.93 }}
                onClick={() => { setFilter(f); setSelectedOffice(null); }}
                className={`shrink-0 px-3 py-1.5 rounded-full font-inter text-xs font-medium transition-all ${
                  filter === f
                    ? 'bg-saffron text-[#0B1F3A] shadow-md font-semibold'
                    : 'bg-white dark:bg-[#1a3a5f]/70 text-foreground dark:text-white shadow-sm backdrop-blur-sm'
                }`}
              >
                {f === 'All' ? t('map.filters.all') : t(`category.${f}`)}
              </motion.button>
            ))}
            </motion.div>
          </div>
        </div>

        {/* Fetch Location & Radius Selector (Top Right) */}
        <div className="absolute top-4 right-4 z-[500] hidden md:flex items-center gap-2">
          <select 
            value={radius}
            onChange={(e) => setRadius(parseInt(e.target.value))}
            className="appearance-none bg-white dark:bg-[#1a3a5f]/90 backdrop-blur-md rounded-2xl shadow-xl px-4 py-2.5 border border-border/20 dark:border-white/10 font-poppins font-semibold text-sm text-foreground cursor-pointer outline-none text-foreground dark:text-white"
          >
            <option value="5" className="bg-[#1a3a5f] text-white">Radius: 5 km</option>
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
        
        {/* Mobile Radius & Fetch Location Button */}
        <div className="absolute top-[100px] right-4 z-[500] md:hidden flex gap-2">
          <select 
            value={radius}
            onChange={(e) => setRadius(parseInt(e.target.value))}
            className="appearance-none bg-white dark:bg-[#1a3a5f]/90 backdrop-blur-md rounded-xl shadow-xl px-3 py-2 border border-border/20 dark:border-white/10 font-poppins font-semibold text-xs text-foreground cursor-pointer outline-none text-foreground dark:text-white"
          >
            <option value="5" className="bg-[#1a3a5f] text-white">5 km</option>
            <option value="10" className="bg-[#1a3a5f] text-white">10 km</option>
            <option value="15" className="bg-[#1a3a5f] text-white">15 km</option>
            <option value="25" className="bg-[#1a3a5f] text-white">25 km</option>
            <option value="50" className="bg-[#1a3a5f] text-white">50 km</option>
          </select>
          <button
            onClick={handleLocationRequest}
            className="w-10 h-10 flex items-center justify-center bg-white dark:bg-[#1a3a5f]/90 backdrop-blur-md rounded-xl shadow-xl border border-border/20 dark:border-white/10 text-foreground hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
          >
            <Locate size={18} className="text-[#4F46E5]" />
          </button>
        </div>

        {/* Legend */}
        <div className="absolute top-32 right-4 z-20 bg-white dark:bg-[#1a3a5f]/90 backdrop-blur-sm rounded-2xl p-2.5 shadow-lg space-y-1.5 dark:border dark:border-white/10">
          {[
            { color: '#1FA971', label: t('map.legend.low') },
            { color: '#F5B700', label: t('map.legend.moderate') },
            { color: '#E63946', label: t('map.legend.crowded') },
          ].map(l => (
            <div key={l.label} className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: l.color }} />
              <span className="font-inter text-[10px] text-foreground/70 dark:text-white/70">{l.label}</span>
            </div>
          ))}
        </div>

        {/* Fetching overlay indicator */}
        <AnimatePresence>
          {overpassLoading && (
             <motion.div 
               initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
               className="absolute bottom-5 right-1/2 translate-x-1/2 md:translate-x-0 md:right-20 z-[400] bg-[#0B1F3A]/80 backdrop-blur-sm text-white px-4 py-2 rounded-full text-xs flex items-center gap-2 border border-white/10"
             >
               <Loader2 size={12} className="animate-spin text-saffron" />
               Scanning area...
             </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => { setShowList(true); setSelectedOffice(null); }}
          className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-5 py-3 rounded-2xl shadow-xl font-inter font-semibold text-sm"
          style={{ background: 'linear-gradient(135deg, #0B1F3A, #1a3a6b)' }}
        >
          <Users size={15} className="text-white" />
          <span className="text-white">{overpassLocations.length} {t('map.bottom.offices')}</span>
          <ChevronRight size={14} className="text-white/60" />
        </motion.button>

        <AnimatePresence>
          {selectedOffice && !showList && (
            <OfficeBottomSheet
              office={selectedOffice}
              onClose={() => setSelectedOffice(null)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showList && (
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="absolute bottom-0 left-0 right-0 md:left-auto md:right-4 md:top-4 md:bottom-4 md:w-[400px] bg-white dark:bg-[#0f2040] rounded-t-[28px] md:rounded-[28px] shadow-2xl z-30 flex flex-col border border-border/20 dark:border-white/10"
            >
              <div className="sticky top-0 bg-white dark:bg-[#0f2040] rounded-t-[28px] md:rounded-t-[28px] z-10 shrink-0">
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
                  <EmptyState 
                    icon="📍" 
                    title={t('map.empty.title')} 
                    description={t('map.empty.desc')} 
                  />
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
                    <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-left">
                      <p className="font-inter text-xs text-red-600 dark:text-red-400 leading-relaxed">
                        {locationError}
                      </p>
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
                    onClick={() => {
                      localStorage.setItem('locationSet', 'true');
                      setShowLocationPopup(false);
                    }}
                    className="w-full py-3.5 rounded-2xl bg-white border border-border/50 text-foreground font-poppins font-semibold text-sm hover:bg-gray-50 transition-colors"
                  >
                    {t('map.locationPopup.enterManually')}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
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