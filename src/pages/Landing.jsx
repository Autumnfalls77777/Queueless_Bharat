import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Bell, ChevronRight, Zap, TrendingUp, Users, ArrowRight,
  Sparkles, Brain, AlertTriangle, CheckCircle2, Navigation2, Activity, Timer
} from 'lucide-react';
import { OFFICES, CROWD_COLORS } from '@/data/mockOffices';
import CrowdBadge from '@/components/ui/CrowdBadge';
import { useLanguage } from '@/context/LanguageContext';
import { useOfficeStore } from '@/context/OfficeStoreContext';

const AI_INSIGHTS = [
  { id: 'insight1', icon: CheckCircle2, color: '#1FA971', bg: '#D1FAE5', textKey: 'landing.insight1', type: 'good' },
  { id: 'insight2', icon: AlertTriangle, color: '#E63946', bg: '#FEE2E2', textKey: 'landing.insight2', type: 'warn' },
  { id: 'insight3', icon: TrendingUp, color: '#FF9933', bg: '#FEF3C7', textKey: 'landing.insight3', type: 'info' },
];

const QUICK_ACTIONS = [
  { label: 'Book Token', icon: Zap, color: '#FF9933', bg: '#FFF7ED', to: '/map' },
  { label: 'Near Me', icon: Navigation2, color: '#1FA971', bg: '#F0FDF4', to: '/map' },
  { label: 'Alerts', icon: Bell, color: '#4F46E5', bg: '#EEF2FF', to: '/alerts' },
  { label: 'Insights', icon: Brain, color: '#0B1F3A', bg: '#EFF6FF', to: '/analytics' },
];

function SmartHeroCard({ office }) {
  const { t } = useLanguage();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick(p => p + 1), 5000);
    return () => clearInterval(t);
  }, []);

  const occupancyPct = Math.round((office.currentOccupancy / office.maxCapacity) * 100);
  const crowdColor = CROWD_COLORS[office.crowdLevel];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="rounded-3xl overflow-hidden shadow-lg h-full flex flex-col"
      style={{ background: 'linear-gradient(135deg, #0B1F3A 0%, #1a3a6b 100%)' }}
    >
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-1.5 h-1.5 rounded-full bg-[#1FA971] pulse-green" />
              <span className="font-inter text-xs text-white/50 uppercase tracking-wider">{t('landing.nearestOffice')}</span>
            </div>
            <h3 className="font-poppins font-bold text-white text-base leading-tight">{office.name}</h3>
            <p className="font-inter text-xs text-white/50 mt-0.5">{office.city} • {office.distance}</p>
          </div>
          <CrowdBadge level={office.crowdLevel} size="sm" pulse />
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          {[
            { val: office.currentQueue, label: t('landing.inQueue'), icon: Users, color: '#FF9933' },
            { val: `${office.avgWait}m`, label: t('landing.wait'), icon: Clock, color: '#1FA971' },
            { val: `${occupancyPct}%`, label: t('landing.capacity'), icon: Activity, color: '#60A5FA' },
          ].map((m, i) => (
            <div key={i} className="bg-white/8 rounded-2xl p-3 text-center backdrop-blur-sm border border-white/5">
              <m.icon size={14} style={{ color: m.color }} className="mx-auto mb-1" />
              <p className="font-poppins font-bold text-white text-lg leading-none">{m.val}</p>
              <p className="font-inter text-white/40 text-xs mt-0.5">{m.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white/6 rounded-2xl p-3 mb-4 flex items-start gap-2 border border-white/5">
          <Sparkles size={13} className="text-saffron shrink-0 mt-0.5" />
          <p className="font-inter text-xs text-white/70 leading-relaxed">{office.aiPredictionKey ? t(office.aiPredictionKey) : office.aiPrediction}</p>
        </div>

        <div className="mb-1">
          <div className="flex justify-between mb-1.5">
            <span className="font-inter text-xs text-white/40">{t('landing.occupancy')}</span>
            <span className="font-inter text-xs font-medium" style={{ color: crowdColor.bg }}>{occupancyPct}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-white/10">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${occupancyPct}%` }}
              transition={{ delay: 0.5, duration: 0.8, ease: 'easeOut' }}
              className="h-full rounded-full"
              style={{ backgroundColor: crowdColor.bg }}
            />
          </div>
        </div>

        <Link to={`/office/${office.id}`} className="block mt-4">
          <button className="w-full py-3 rounded-2xl bg-[#FF9933] text-white font-poppins font-bold text-sm shadow-md hover:bg-[#e68a2e] active:scale-[0.98] transition-all flex items-center justify-center">
            {t('landing.bookToken')} <ArrowRight className="ml-1" size={16} />
          </button>
        </Link>
      </div>
    </motion.div>
  );
}

function NearbyCard({ office, delay }) {
  const trendUp = office.weeklyTrend[office.weeklyTrend.length - 1] > office.weeklyTrend[0];
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay }}
    >
      <Link to={`/office/${office.id}`} className="block h-full">
        <div className="w-44 md:w-full h-full bg-white dark:bg-[#0f2040] rounded-2xl p-4 card-shadow border border-border/30 dark:border-white/10 hover:border-[#0B1F3A]/20 dark:hover:border-white/20 hover:shadow-xl transition-all">
          <div className="flex items-center justify-between mb-3">
            <CrowdBadge level={office.crowdLevel} size="xs" pulse={office.crowdLevel !== 'low'} />
            <span className={`font-inter text-xs flex items-center gap-0.5 ${trendUp ? 'text-red-500' : 'text-emerald-600'}`}>
              <TrendingUp size={10} className={trendUp ? '' : 'rotate-180'} />
              {trendUp ? '+' : '-'}
            </span>
          </div>
          <p className="font-poppins font-semibold text-xs text-foreground leading-tight mb-0.5 line-clamp-2">{office.name}</p>
          <p className="font-inter text-xs text-muted-foreground mb-3">{office.city}</p>
          <div className="flex items-baseline gap-1">
            <span className="font-poppins font-bold text-xl text-foreground">{office.avgWait}</span>
            <span className="font-inter text-xs text-muted-foreground">min wait</span>
          </div>
          <div className="mt-1 flex items-center gap-1 text-saffron">
            <Timer size={10} />
            <span className="font-inter text-xs">{office.distance}</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export default function Landing() {
  const [liveTime, setLiveTime] = useState(new Date());
  const [insightIdx, setInsightIdx] = useState(0);
  const { allOffices } = useOfficeStore();
  const nearestOffice = allOffices && allOffices.length > 0 
    ? [...allOffices].sort((a, b) => {
        const aHasCam = (a.rawCameras?.length > 0 || a.cameras?.length > 0) ? 1 : 0;
        const bHasCam = (b.rawCameras?.length > 0 || b.cameras?.length > 0) ? 1 : 0;
        return bHasCam - aHasCam;
      })[0] 
    : OFFICES[0];
  const { t } = useLanguage();

  useEffect(() => {
    const timer = setInterval(() => setLiveTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setInsightIdx(p => (p + 1) % AI_INSIGHTS.length), 3500);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="w-full pb-8 flex flex-col gap-6 md:gap-8">
      {/* Smart Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-4 md:px-8 py-6 md:py-10 md:rounded-3xl hero-gradient shadow-lg md:mx-4 lg:mx-8 md:mt-6 relative overflow-hidden transition-colors"
      >
        <div 
          className="absolute inset-0 z-0 opacity-50 pointer-events-none"
          style={{
            backgroundImage: 'url(/map_bg.png)',
            backgroundPosition: 'right center',
            backgroundSize: 'cover',
            backgroundRepeat: 'no-repeat',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, transparent 10%, black 100%)',
            maskImage: 'linear-gradient(to right, transparent 0%, transparent 10%, black 100%)'
          }}
        />
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex-1">
            <p className="font-inter text-xs text-white/50 mb-1">{liveTime.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</p>
            <h1 className="font-poppins font-extrabold text-white text-3xl md:text-5xl tracking-tight leading-none mb-3">
              Queue-less <span className="text-saffron">{t('landing.subtitle')}</span>
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#1FA971]/20 border border-[#1FA971]/30">
              <div className="w-1.5 h-1.5 rounded-full bg-[#1FA971] pulse-green" />
              <span className="font-inter text-xs text-[#1FA971] font-medium">{t('landing.live')}</span>
            </div>
            <Link to="/profile">
              <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-white/20 hover:border-white/40 transition-colors">
                <img src="https://ui-avatars.com/api/?name=User&background=FF9933&color=fff" alt="Profile" className="w-full h-full object-cover" />
              </div>
            </Link>
          </div>
        </div>

        {/* Rotating AI Insight Banner */}
        <div className="mt-4 mb-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={insightIdx}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/8 border border-white/10"
            >
              {React.createElement(AI_INSIGHTS[insightIdx].icon, {
                size: 13,
                style: { color: AI_INSIGHTS[insightIdx].color },
                className: 'shrink-0'
              })}
              <span className="font-inter text-xs text-white/70 line-clamp-1">{t(AI_INSIGHTS[insightIdx].textKey)}</span>
              <Brain size={11} className="text-saffron shrink-0 ml-auto" />
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Main Content Grid for Desktop */}
      <div className="px-4 md:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Hero Card & Actions */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <SmartHeroCard office={nearestOffice} />

          {/* Quick Actions */}
          <div className="grid grid-cols-4 gap-3 md:gap-4">
            {QUICK_ACTIONS.map((action, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.06 }}
            >
              <Link to={action.to}>
                <div className="flex flex-col items-center gap-2 active:scale-95 transition-transform">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center card-shadow"
                    style={{ backgroundColor: action.bg }}
                  >
                    <action.icon size={20} style={{ color: action.color }} />
                  </div>
                  <span className="font-inter text-xs text-foreground font-medium text-center leading-tight">{t(`landing.quickActions.${action.label === 'Book Token' ? 'book' : action.label === 'Near Me' ? 'nearMe' : action.label.toLowerCase()}`)}</span>
                </div>
              </Link>
            </motion.div>
          ))}
          </div>
        </div>

        {/* Right Column: AI Recommendations */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-xl bg-[#0B1F3A] flex items-center justify-center shadow-md">
              <Brain size={16} color="#FF9933" />
            </div>
            <h3 className="font-poppins font-bold text-foreground text-lg">{t('landing.aiInsights')}</h3>
          </div>
          <div className="flex flex-col gap-3">
            {AI_INSIGHTS.map((insight, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="flex items-start gap-3 p-4 bg-white dark:bg-[#0f2040] rounded-2xl card-shadow border border-border/30 dark:border-white/10 hover:border-[#0B1F3A]/20 dark:hover:border-white/20 transition-all hover:shadow-lg"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
                  style={{ backgroundColor: insight.bg }}
                >
                  <insight.icon size={18} style={{ color: insight.color }} />
                </div>
                <p className="font-inter text-sm md:text-base text-foreground/80 leading-relaxed font-medium">{t(insight.textKey)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Nearby Offices */}
      <div className="px-4 md:px-8 lg:px-12 mt-2 md:mt-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-poppins font-semibold text-foreground text-base">{t('landing.liveNearYou')}</h3>
            <p className="font-inter text-xs text-muted-foreground">
              {t('landing.updated')} {liveTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <Link to="/map" className="flex items-center gap-1 text-sm font-inter text-saffron font-semibold hover:text-[#FF9933]/80 transition-colors">
            {t('landing.seeMap')} <ChevronRight size={14} />
          </Link>
        </div>
        
        {/* On desktop, show grid. On mobile, keep scrolling list */}
        <div className="flex md:grid md:grid-cols-3 lg:grid-cols-4 gap-4 overflow-x-auto pb-4 snap-x snap-mandatory">
          {(allOffices && allOffices.length > 0 ? allOffices : OFFICES).slice(0, 8).map((office, i) => (
            <div key={office.id} className="snap-start shrink-0">
              <NearbyCard office={office} delay={0.1 + i * 0.05} />
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Section: Alerts & Admin */}
      <div className="px-4 md:px-8 lg:px-12 grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
        <Link to="/alerts" className="block h-full">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="hero-gradient rounded-3xl p-5 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-28 h-28 rounded-full bg-saffron/10 blur-2xl" />
            <div className="flex items-center justify-between">
              <div>
                <p className="font-poppins font-bold text-white text-base mb-1">{t('landing.smartAlerts')}</p>
                <p className="font-inter text-white/60 text-xs">{t('landing.smartAlertsDesc')}</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-[#ffffff] dark:bg-white/15 border border-white/20 flex items-center justify-center shrink-0 shadow-lg">
                <Bell size={22} color="#0B1F3A" className="fill-[#0B1F3A] dark:fill-white dark:text-white" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#ffffff] dark:bg-white/15 text-[#0B1F3A] dark:text-white font-poppins font-bold text-sm shadow-xl hover:scale-105 transition-transform">
                {t('landing.enableNow')} <ArrowRight size={14} className="inline" />
              </div>
              <span className="font-inter text-xs text-white/50">{t('landing.freeNoSignup')}</span>
            </div>
          </motion.div>
        </Link>
      </div>
    </div>
  );
}