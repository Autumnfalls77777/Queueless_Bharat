import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin, Clock, Bell, ChevronRight, Zap, TrendingUp, Users, ArrowRight,
  Sparkles, Brain, AlertTriangle, CheckCircle2, Navigation2, Activity,
  ChevronUp, Timer, Eye
} from 'lucide-react';
import { OFFICES, CROWD_COLORS } from '@/data/mockOffices';
import CrowdBadge from '@/components/ui/CrowdBadge';

const AI_INSIGHTS = [
  { icon: CheckCircle2, color: '#1FA971', bg: '#D1FAE5', text: 'Best time to visit Aadhaar office is 10–11:30 AM today', type: 'good' },
  { icon: AlertTriangle, color: '#E63946', bg: '#FEE2E2', text: 'RTO Mumbai currently overloaded — avoid till 3 PM', type: 'warn' },
  { icon: TrendingUp, color: '#FF9933', bg: '#FEF3C7', text: 'Passport Seva Kendra has only 15 in queue right now', type: 'info' },
];

const QUICK_ACTIONS = [
  { label: 'Book Token', icon: Zap, color: '#FF9933', bg: '#FFF7ED', to: '/map' },
  { label: 'Near Me', icon: Navigation2, color: '#1FA971', bg: '#F0FDF4', to: '/map' },
  { label: 'Alerts', icon: Bell, color: '#4F46E5', bg: '#EEF2FF', to: '/alerts' },
  { label: 'Insights', icon: Brain, color: '#0B1F3A', bg: '#EFF6FF', to: '/analytics' },
];

function SmartHeroCard({ office }) {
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
      className="mx-4 rounded-3xl overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #0B1F3A 0%, #1a3a6b 100%)' }}
    >
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-1.5 h-1.5 rounded-full bg-[#1FA971] pulse-green" />
              <span className="font-inter text-xs text-white/50 uppercase tracking-wider">Nearest Office</span>
            </div>
            <h3 className="font-poppins font-bold text-white text-base leading-tight">{office.name}</h3>
            <p className="font-inter text-xs text-white/50 mt-0.5">{office.city} • {office.distance}</p>
          </div>
          <CrowdBadge level={office.crowdLevel} size="sm" pulse />
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          {[
            { val: office.currentQueue, label: 'In Queue', icon: Users, color: '#FF9933' },
            { val: `${office.avgWait}m`, label: 'Wait', icon: Clock, color: '#1FA971' },
            { val: `${occupancyPct}%`, label: 'Capacity', icon: Activity, color: '#60A5FA' },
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
          <p className="font-inter text-xs text-white/70 leading-relaxed">{office.aiPrediction}</p>
        </div>

        <div className="mb-1">
          <div className="flex justify-between mb-1.5">
            <span className="font-inter text-xs text-white/40">Occupancy</span>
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
          <button className="w-full py-3 rounded-2xl bg-saffron text-[#0B1F3A] font-poppins font-bold text-sm saffron-glow active:scale-[0.98] transition-all">
            Book Token Now <ArrowRight className="inline ml-1" size={14} />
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
      <Link to={`/office/${office.id}`}>
        <div className="w-44 bg-white rounded-2xl p-4 card-shadow border border-border/30 active:scale-[0.97] transition-transform">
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
  const nearestOffice = OFFICES[0];

  useEffect(() => {
    const timer = setInterval(() => setLiveTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setInsightIdx(p => (p + 1) % AI_INSIGHTS.length), 3500);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="min-h-screen bg-[#F0F4F8]">
      {/* Smart Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-5 pt-12 pb-4 hero-gradient"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="font-inter text-xs text-white/40 mb-0.5">
              {liveTime.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
            </p>
            <h1 className="font-poppins font-bold text-white text-xl leading-none">
              Queue-less <span className="text-saffron">BHARAT</span>
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#1FA971]/20 border border-[#1FA971]/30">
              <div className="w-1.5 h-1.5 rounded-full bg-[#1FA971] pulse-green" />
              <span className="font-inter text-xs text-[#1FA971] font-medium">Live</span>
            </div>
            <Link to="/profile">
              <div className="w-9 h-9 rounded-full bg-saffron/20 border border-saffron/30 flex items-center justify-center">
                <Users size={16} className="text-saffron" />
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
              <span className="font-inter text-xs text-white/70 line-clamp-1">{AI_INSIGHTS[insightIdx].text}</span>
              <Brain size={11} className="text-saffron shrink-0 ml-auto" />
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Smart Hero Queue Card */}
      <div className="mt-4">
        <SmartHeroCard office={nearestOffice} />
      </div>

      {/* Quick Actions */}
      <div className="px-4 mt-5">
        <div className="grid grid-cols-4 gap-3">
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
                  <span className="font-inter text-xs text-foreground font-medium text-center leading-tight">{action.label}</span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Live Nearby Offices */}
      <div className="mt-6">
        <div className="flex items-center justify-between px-4 mb-3">
          <div>
            <h3 className="font-poppins font-semibold text-foreground text-base">Live Near You</h3>
            <p className="font-inter text-xs text-muted-foreground">
              Updated {liveTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <Link to="/map" className="flex items-center gap-1 text-xs font-inter text-saffron font-medium">
            See map <ChevronRight size={12} />
          </Link>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 pl-4 pr-4 snap-x snap-mandatory">
          {OFFICES.map((office, i) => (
            <div key={office.id} className="snap-start shrink-0">
              <NearbyCard office={office} delay={0.1 + i * 0.07} />
            </div>
          ))}
        </div>
      </div>

      {/* AI Recommendations */}
      <div className="px-4 mt-6">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-xl bg-[#0B1F3A] flex items-center justify-center">
            <Brain size={14} className="text-saffron" />
          </div>
          <h3 className="font-poppins font-semibold text-foreground text-base">AI Recommendations</h3>
        </div>
        <div className="space-y-2.5">
          {AI_INSIGHTS.map((insight, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="flex items-start gap-3 p-3.5 bg-white rounded-2xl card-shadow border border-border/30"
            >
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: insight.bg }}
              >
                <insight.icon size={15} style={{ color: insight.color }} />
              </div>
              <p className="font-inter text-sm text-foreground/80 leading-relaxed">{insight.text}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Alert CTA */}
      <div className="px-4 mt-6 mb-2">
        <Link to="/alerts">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="hero-gradient rounded-3xl p-5 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-28 h-28 rounded-full bg-saffron/10 blur-2xl" />
            <div className="flex items-center justify-between">
              <div>
                <p className="font-poppins font-bold text-white text-base mb-1">Set Smart Alerts</p>
                <p className="font-inter text-white/60 text-xs">Get notified when queue drops</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-saffron/20 border border-saffron/30 flex items-center justify-center shrink-0">
                <Bell size={22} className="text-saffron" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-saffron text-[#0B1F3A] font-poppins font-semibold text-xs">
                Enable Now <ArrowRight size={11} className="inline" />
              </div>
              <span className="font-inter text-xs text-white/40">Free · No signup needed</span>
            </div>
          </motion.div>
        </Link>
      </div>

      {/* Admin Entry */}
      <div className="px-4 pb-4">
        <Link to="/admin">
          <div className="flex items-center justify-between p-4 bg-white rounded-2xl card-shadow border border-border/30">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#0B1F3A] flex items-center justify-center">
                <Eye size={16} className="text-saffron" />
              </div>
              <div>
                <p className="font-poppins font-semibold text-sm text-foreground">Admin Dashboard</p>
                <p className="font-inter text-xs text-muted-foreground">Office staff tools</p>
              </div>
            </div>
            <ChevronRight size={16} className="text-muted-foreground" />
          </div>
        </Link>
      </div>
    </div>
  );
}