import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, X, Navigation2, Clock, Users, Layers, Zap, ArrowRight,
  MapPin, ChevronRight, TrendingUp, AlertTriangle, CheckCircle2,
  Locate, Filter, Star
} from 'lucide-react';
import { OFFICES, CROWD_COLORS, OFFICE_TYPES } from '@/data/mockOffices';
import CrowdBadge from '@/components/ui/CrowdBadge';
import { SkeletonList } from '@/components/ui/SkeletonCard';
import EmptyState from '@/components/ui/emptyState';
import { useLanguage } from '@/context/LanguageContext';
import { toast } from 'sonner';

const FILTERS = ['All', 'Aadhaar', 'RTO', 'Bank', 'Railway', 'Hospital'];

const TYPE_ICONS = {
  aadhaar: '🪪',
  rto: '🚗',
  bank: '🏦',
  railway: '🚂',
  hospital: '🏥',
  government: '🏛️',
};

// Futuristic SVG map with roads, grid, and heatmap areas
function FuturisticMap({ offices, onSelect, selectedId }) {
  const heatAreas = [
    { cx: '60%', cy: '45%', r: 60, office: offices[1], level: 'heavy' },
    { cx: '45%', cy: '62%', r: 45, office: offices[4], level: 'heavy' },
    { cx: '30%', cy: '28%', r: 38, office: offices[0], level: 'low' },
    { cx: '70%', cy: '35%', r: 35, office: offices[3], level: 'moderate' },
    { cx: '55%', cy: '72%', r: 30, office: offices[2], level: 'moderate' },
    { cx: '22%', cy: '58%', r: 25, office: offices[5], level: 'low' },
  ];

  const pinPositions = [
    { top: '25%', left: '28%' },
    { top: '40%', left: '58%' },
    { top: '58%', left: '42%' },
    { top: '30%', left: '68%' },
    { top: '68%', left: '53%' },
    { top: '53%', left: '20%' },
  ];

  const crowdColors = { low: '#1FA97140', moderate: '#F5B70040', heavy: '#E6394640' };
  const crowdBorder = { low: '#1FA971', moderate: '#F5B700', heavy: '#E63946' };

  const constraintsRef = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = constraintsRef.current;
    if (!el) return;
    const handleWheel = (e) => {
      e.preventDefault();
      if (e.deltaY < 0) setScale(s => Math.min(s + 0.1, 3));
      else setScale(s => Math.max(s - 0.1, 0.5));
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden" ref={constraintsRef} style={{ background: 'linear-gradient(160deg, #0d1f35 0%, #0a1628 50%, #071020 100%)' }}>
      <motion.div 
        drag 
        dragConstraints={constraintsRef} 
        dragElastic={0.2}
        dragTransition={{ bounceStiffness: 100, bounceDamping: 10 }}
        style={{ scale }}
        className="w-full h-full cursor-grab active:cursor-grabbing origin-center touch-none"
      >
        {/* Grid overlay */}
      <svg className="absolute inset-0 w-full h-full opacity-10" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="mapgrid" width="50" height="50" patternUnits="userSpaceOnUse">
            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#4F7FBA" strokeWidth="0.5"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#mapgrid)" />
      </svg>

      {/* Fake roads */}
      <svg className="absolute inset-0 w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
        <line x1="0%" y1="37%" x2="100%" y2="40%" stroke="#4F7FBA" strokeWidth="2"/>
        <line x1="0%" y1="62%" x2="100%" y2="58%" stroke="#4F7FBA" strokeWidth="1.5"/>
        <line x1="32%" y1="0%" x2="28%" y2="100%" stroke="#4F7FBA" strokeWidth="2"/>
        <line x1="65%" y1="0%" x2="62%" y2="100%" stroke="#4F7FBA" strokeWidth="1.5"/>
        <line x1="0%" y1="20%" x2="50%" y2="45%" stroke="#2D5A8E" strokeWidth="1"/>
        <line x1="50%" y1="45%" x2="100%" y2="70%" stroke="#2D5A8E" strokeWidth="1"/>
        <line x1="20%" y1="0%" x2="55%" y2="100%" stroke="#2D5A8E" strokeWidth="0.8"/>
        <circle cx="32%" cy="38%" r="5" fill="#1e3a5f" stroke="#4F7FBA" strokeWidth="1"/>
        <circle cx="65%" cy="40%" r="4" fill="#1e3a5f" stroke="#4F7FBA" strokeWidth="1"/>
        <circle cx="30%" cy="62%" r="3" fill="#1e3a5f" stroke="#4F7FBA" strokeWidth="0.8"/>
      </svg>

      {/* City labels */}
      <div className="absolute top-[16%] left-[18%] font-inter text-[9px] text-white/20 tracking-widest uppercase">Delhi NCR</div>
      <div className="absolute top-[42%] left-[64%] font-inter text-[9px] text-white/20 tracking-widest uppercase">Mumbai</div>
      <div className="absolute top-[66%] left-[35%] font-inter text-[9px] text-white/20 tracking-widest uppercase">Bengaluru</div>

      {/* Heatmap areas */}
      {heatAreas.map((area, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: i * 0.1, duration: 0.5 }}
          className="absolute rounded-full pointer-events-none"
          style={{
            width: area.r * 2,
            height: area.r * 2,
            left: `calc(${area.cx} - ${area.r}px)`,
            top: `calc(${area.cy} - ${area.r}px)`,
            background: `radial-gradient(circle, ${crowdColors[area.level]} 0%, transparent 70%)`,
          }}
        />
      ))}

      {/* User location dot */}
      <motion.div
        animate={{ scale: [1, 1.3, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="absolute"
        style={{ top: '47%', left: '38%', transform: 'translate(-50%, -50%)' }}
      >
        <div className="w-4 h-4 rounded-full bg-[#60A5FA] border-2 border-white shadow-lg relative">
          <div className="absolute inset-0 rounded-full bg-[#60A5FA]/40 animate-ping" />
        </div>
      </motion.div>

      {/* Office Pins */}
      {offices.slice(0, 6).map((office, i) => {
        const pos = pinPositions[i];
        const color = CROWD_COLORS[office.crowdLevel].bg;
        const isSelected = office.id === selectedId;

        return (
          <motion.button
            key={office.id}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3 + i * 0.08, type: 'spring', stiffness: 350 }}
            style={{ top: pos.top, left: pos.left, position: 'absolute', transform: 'translate(-50%, -50%)' }}
            onClick={() => onSelect(office)}
            className="focus:outline-none group"
          >
            <motion.div
              animate={isSelected ? { scale: 1.2 } : { scale: 1 }}
              className="relative"
            >
              {/* Pulse ring */}
              <motion.div
                className="absolute inset-0 rounded-full pointer-events-none z-0"
                style={{ backgroundColor: office.crowdLevel === 'heavy' ? '#FF4500' : office.crowdLevel === 'moderate' ? '#FFB703' : '#1FA971' }}
                animate={{ scale: [1, 2.5], opacity: [0.4, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              />
              {/* Pin body */}
              <div
                className="relative z-10 flex flex-col items-center"
              >
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center border-2 border-white/30 shadow-xl backdrop-blur-sm"
                  style={{ backgroundColor: color + 'DD' }}
                >
                  <span className="text-lg">{TYPE_ICONS[office.type] || '🏛️'}</span>
                </div>
                {/* Wait bubble */}
                <div
                  className="mt-1 px-2 py-0.5 rounded-full text-white font-poppins font-bold text-[10px] shadow-lg"
                  style={{ backgroundColor: color }}
                >
                  {office.avgWait}m
                </div>
              </div>

              {isSelected && (
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="absolute -inset-2 rounded-3xl border-2"
                  style={{ borderColor: color }}
                />
              )}
            </motion.div>
          </motion.button>
        );
      })}
      </motion.div>
    </div>
  );
}

function OfficeListItem({ office, onClick }) {
  const crowdConfig = CROWD_COLORS[office.crowdLevel];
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
            <CrowdBadge level={office.crowdLevel} size="xs" />
          </div>
          <p className="font-inter text-xs text-muted-foreground truncate">{office.address}</p>
          <div className="flex items-center gap-3 mt-2">
            <span className="flex items-center gap-1 text-xs font-inter text-foreground">
              <Clock size={10} className="text-muted-foreground" />
              <span className="font-medium">{office.avgWait} {t('map.minWait')}</span>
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
}

function OfficeBottomSheet({ office, onClose }) {
  const { t } = useLanguage();
  const crowdConfig = CROWD_COLORS[office.crowdLevel];
  const pct = Math.round((office.currentOccupancy / office.maxCapacity) * 100);

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
      className="absolute bottom-0 left-0 right-0 md:left-auto md:right-4 md:top-4 md:bottom-4 md:w-[400px] z-30 rounded-t-[28px] md:rounded-[28px] bg-white dark:bg-[#0f2040] shadow-2xl flex flex-col border border-border/20 dark:border-white/10"
      style={{ maxHeight: '70vh' }}
    >
      {/* Drag handle - mobile only */}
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
              <h3 className="font-poppins font-bold text-base text-foreground leading-tight">{office.name}</h3>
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
        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { val: office.currentQueue, label: t('map.sheet.inQueue'), color: '#FF9933' },
            { val: `${office.avgWait}m`, label: t('map.sheet.estWait'), color: '#1FA971' },
            { val: `${pct}%`, label: t('map.sheet.capacity'), color: '#4F46E5' },
          ].map((s, i) => (
            <div key={i} className="bg-[#F8FAFC] dark:bg-white/8 rounded-2xl p-3 text-center">
              <p className="font-poppins font-bold text-xl" style={{ color: s.color }}>{s.val}</p>
              <p className="font-inter text-xs text-muted-foreground mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Occupancy bar */}
        <div>
          <div className="flex justify-between mb-1.5">
            <span className="font-inter text-xs text-muted-foreground">{t('map.sheet.occupancy')}</span>
            <span className="font-inter text-xs font-medium" style={{ color: crowdConfig.bg }}>{pct}% full</span>
          </div>
          <div className="w-full h-2 rounded-full bg-gray-100">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="h-full rounded-full"
              style={{ backgroundColor: crowdConfig.bg }}
            />
          </div>
        </div>

        {/* AI prediction */}
        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#0B1F3A]/5 border border-[#0B1F3A]/10">
          <Zap size={14} className="text-saffron shrink-0 mt-0.5" />
          <p className="font-inter text-xs text-foreground/70 leading-relaxed">{office.aiPrediction}</p>
        </div>

        {/* CTA Buttons */}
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

export default function MapDashboard() {
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedOffice, setSelectedOffice] = useState(null);
  const [showList, setShowList] = useState(false);
  const { t } = useLanguage();
  const [showLocationPopup, setShowLocationPopup] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('locationSet')) {
      setShowLocationPopup(true);
    }
    const t = setTimeout(() => setLoading(false), 1000);
    return () => clearTimeout(t);
  }, []);

  const filteredOffices = OFFICES.filter(o => {
    const matchType = filter === 'All' || OFFICE_TYPES[o.type]?.label === filter;
    const matchSearch = search === '' || o.name.toLowerCase().includes(search.toLowerCase()) || o.city.toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  return (
    <div className="flex flex-col relative overflow-hidden h-[calc(100vh-80px)] md:h-[calc(100vh-120px)] w-full md:rounded-3xl shadow-xl border-0 md:border md:border-border/30 z-0">
      {/* Map area */}
      <div className="flex-1 relative">
        {loading ? (
          <div className="w-full h-full flex items-center justify-center" style={{ background: 'linear-gradient(160deg, #0d1f35 0%, #071020 100%)' }}>
            <div className="text-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                className="w-10 h-10 border-4 border-saffron/20 border-t-saffron rounded-full mx-auto mb-3"
              />
              <p className="font-inter text-sm text-white/50">{t('map.loading')}</p>
            </div>
          </div>
        ) : (
          <FuturisticMap
            offices={filteredOffices}
            onSelect={o => { setSelectedOffice(o); setShowList(false); }}
            selectedId={selectedOffice?.id}
          />
        )}

        {/* Floating search + filters */}
        {!loading && (
          <div className="absolute top-4 left-4 right-4 z-20 space-y-2">
            <div className="bg-white dark:bg-[#1a3a5f]/90 backdrop-blur-md rounded-2xl shadow-xl flex items-center gap-2 px-4 py-3 border border-border/20 dark:border-white/10">
              <Search size={15} className="text-muted-foreground shrink-0" />
              <input
                type="search"
                placeholder={t('map.search')}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="flex-1 font-inter text-sm bg-transparent outline-none placeholder:text-muted-foreground dark:placeholder:text-white/40 w-full text-foreground dark:text-white"
              />
              {search ? (
                <button onClick={() => setSearch('')}>
                  <X size={14} className="text-muted-foreground hover:text-foreground transition-colors" />
                </button>
              ) : (
                <Locate size={14} className="text-[#4F46E5]" />
              )}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-0.5 no-scrollbar">
              {FILTERS.map(f => (
                <motion.button
                  key={f}
                  whileTap={{ scale: 0.93 }}
                  onClick={() => setFilter(f)}
                  className={`shrink-0 px-3 py-1.5 rounded-full font-inter text-xs font-medium transition-all ${
                    filter === f
                      ? 'bg-saffron text-[#0B1F3A] shadow-md font-semibold'
                      : 'bg-white dark:bg-[#1a3a5f]/70 text-foreground dark:text-white shadow-sm backdrop-blur-sm'
                  }`}
                >
                  {f === 'All' ? t('map.filters.all') : t(`category.${f}`)}
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {/* Legend */}
        {!loading && (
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
        )}

        {/* FAB list toggle */}
        {!loading && (
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => { setShowList(true); setSelectedOffice(null); }}
            className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-5 py-3 rounded-2xl shadow-xl font-inter font-semibold text-sm"
            style={{ background: 'linear-gradient(135deg, #0B1F3A, #1a3a6b)' }}
          >
            <Users size={15} className="text-white" />
            <span className="text-white">{filteredOffices.length} {t('map.bottom.offices')}</span>
            <ChevronRight size={14} className="text-white/60" />
          </motion.button>
        )}

        {/* Office detail sheet */}
        <AnimatePresence>
          {selectedOffice && !showList && (
            <OfficeBottomSheet
              office={selectedOffice}
              onClose={() => setSelectedOffice(null)}
            />
          )}
        </AnimatePresence>

        {/* Office list sheet */}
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
                    <p className="font-inter text-xs text-muted-foreground">{filteredOffices.length} {t('map.bottom.found')}</p>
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
                {loading ? (
                  <div className="p-4"><SkeletonList count={3} /></div>
                ) : filteredOffices.length === 0 ? (
                  <EmptyState 
                    icon="📍" 
                    title={t('map.empty.title')} 
                    description={t('map.empty.desc')} 
                  />
                ) : (
                  filteredOffices.map(office => (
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
        {/* Location Popup */}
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
                </div>
                
                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => {
                      if (navigator.geolocation) {
                        navigator.geolocation.getCurrentPosition(
                          () => {
                            toast.success("Location loaded successfully!");
                            localStorage.setItem('locationSet', 'true');
                            setShowLocationPopup(false);
                          },
                          () => {
                            toast.error("Location access denied.");
                            localStorage.setItem('locationSet', 'true');
                            setShowLocationPopup(false);
                          }
                        );
                      } else {
                        localStorage.setItem('locationSet', 'true');
                        setShowLocationPopup(false);
                      }
                    }}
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