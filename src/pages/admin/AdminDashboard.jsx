import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Ticket, Users, Clock, TrendingUp, ChevronRight,
  AlertTriangle, Megaphone, CheckCircle, RefreshCw
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ANALYTICS_OVERVIEW, HOURLY_CROWD_DATA, LIVE_TOKENS } from '@/data/mockAnalytics';
import { SkeletonStatCard } from '@/components/ui/SkeletonCard';
import CrowdBadge from '@/components/ui/CrowdBadge';

const ANNOUNCEMENTS = [
  { id: 1, text: 'Counter 3 closed for maintenance today', type: 'warning', time: '9:15 AM' },
  { id: 2, text: 'Token booking available till 4 PM only', type: 'info', time: '8:30 AM' },
  { id: 3, text: 'Biometric update services resumed', type: 'success', time: 'Yesterday' },
];

function StatCard({ label, value, icon, color, delta, delay = 0 }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      className="bg-white rounded-2xl p-5 card-shadow flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: color + '18' }}>
          {React.cloneElement(icon, { size: 20, style: { color } })}
        </div>
        {delta && (
          <span className={`text-xs font-inter font-medium px-2 py-0.5 rounded-full ${delta.startsWith('+') ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
            {delta}
          </span>
        )}
      </div>
      <div>
        <p className="font-poppins font-bold text-2xl text-foreground">{value}</p>
        <p className="font-inter text-xs text-muted-foreground mt-0.5">{label}</p>
      </div>
    </motion.div>
  );
}

function LiveTokenRow({ token, index }) {
  const statusConfig = {
    serving: { bg: 'bg-trust-green/10', text: 'text-trust-green', label: 'Serving Now', dot: 'bg-trust-green pulse-green' },
    waiting: { bg: 'bg-gray-50', text: 'text-muted-foreground', label: 'Waiting', dot: 'bg-gray-400' },
  };
  const s = statusConfig[token.status];

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.06 }}
      className={`flex items-center gap-4 p-4 rounded-xl ${s.bg} border border-border/30`}
    >
      <div className={`w-2 h-2 rounded-full shrink-0 ${s.dot}`} />
      <div className="flex-1 min-w-0">
        <p className="font-inter font-medium text-sm text-foreground truncate">{token.name}</p>
        <p className="font-inter text-xs text-muted-foreground">{token.service}</p>
      </div>
      <div className="text-right shrink-0">
        <p className="font-poppins font-bold text-base text-foreground">{token.id}</p>
        <p className={`font-inter text-xs ${s.text}`}>{token.status === 'serving' ? s.label : `~${token.waitTime} min`}</p>
      </div>
    </motion.div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-[#0B1F3A] text-white text-xs px-3 py-2 rounded-xl shadow-lg font-inter">
        <p className="font-semibold">{label}</p>
        <p className="text-white/80">{payload[0].value} people</p>
      </div>
    );
  }
  return null;
};

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 1000);
    return () => clearTimeout(t);
  }, []);

  const refresh = () => {
    setLoading(true);
    setTimeout(() => { setLoading(false); setLastUpdated(new Date()); }, 800);
  };

  return (
    <div className="p-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-poppins font-bold text-2xl text-foreground">Operations Dashboard</h1>
          <p className="font-inter text-xs text-muted-foreground mt-0.5">
            Last updated: {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
        <button
          onClick={refresh}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1F3A] text-white font-inter text-sm hover:opacity-90 transition-all focus:outline-none focus:ring-2 focus:ring-ring"
          aria-label="Refresh data"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Stats Grid */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[0,1,2,3].map(i => <SkeletonStatCard key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard label="Tokens Today" value={ANALYTICS_OVERVIEW.totalTokensToday.toLocaleString()} icon={<Ticket />} color="#FF9933" delta="+12%" delay={0.05} />
          <StatCard label="Avg Wait Time" value={`${ANALYTICS_OVERVIEW.avgWaitTime} min`} icon={<Clock />} color="#1FA971" delta="-8min" delay={0.1} />
          <StatCard label="Citizens Served" value={`${(ANALYTICS_OVERVIEW.citizensServed / 1000).toFixed(1)}K`} icon={<Users />} color="#0B1F3A" delay={0.15} />
          <StatCard label="Satisfaction" value={`${ANALYTICS_OVERVIEW.satisfactionScore}%`} icon={<TrendingUp />} color="#4F46E5" delta="+3%" delay={0.2} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 card-shadow">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-poppins font-semibold text-base">Live Crowd Timeline</h3>
              <p className="font-inter text-xs text-muted-foreground">Today's traffic pattern</p>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-trust-green/10 border border-trust-green/20">
              <div className="w-1.5 h-1.5 rounded-full bg-trust-green pulse-green" />
              <span className="font-inter text-xs text-trust-green font-medium">Live</span>
            </div>
          </div>
          {loading ? (
            <div className="shimmer h-40 rounded-xl bg-gray-200" />
          ) : (
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={HOURLY_CROWD_DATA}>
                <defs>
                  <linearGradient id="adminCrowdGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0B1F3A" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#0B1F3A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                <XAxis dataKey="time" tick={{ fontSize: 9, fill: '#9CA3AF', fontFamily: 'Inter' }} axisLine={false} tickLine={false} interval={2} />
                <YAxis hide />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="crowd" stroke="#0B1F3A" strokeWidth={2} fill="url(#adminCrowdGrad)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Live Queue */}
        <div className="bg-white rounded-2xl p-5 card-shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-poppins font-semibold text-base">Live Queue</h3>
            <Link to="/admin/queue" className="font-inter text-xs text-saffron hover:opacity-80 flex items-center gap-0.5">
              Manage <ChevronRight size={12} />
            </Link>
          </div>
          <div className="space-y-2">
            {loading ? (
              [0,1,2,3].map(i => (
                <div key={i} className="shimmer h-14 rounded-xl bg-gray-200" />
              ))
            ) : (
              LIVE_TOKENS.map((token, i) => (
                <LiveTokenRow key={token.id} token={token} index={i} />
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        {/* Announcements */}
        <div className="bg-white rounded-2xl p-5 card-shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-poppins font-semibold text-base flex items-center gap-2">
              <Megaphone size={16} className="text-saffron" /> Announcements
            </h3>
            <button className="text-xs font-inter text-saffron hover:opacity-80 focus:outline-none">+ New</button>
          </div>
          <div className="space-y-3">
            {ANNOUNCEMENTS.map((ann, i) => (
              <motion.div
                key={ann.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.08 }}
                className={`flex items-start gap-3 p-3 rounded-xl ${
                  ann.type === 'warning' ? 'bg-amber-50 border border-amber-100' :
                  ann.type === 'success' ? 'bg-emerald-50 border border-emerald-100' :
                  'bg-blue-50 border border-blue-100'
                }`}
              >
                <span className="mt-0.5">
                  {ann.type === 'warning' ? <AlertTriangle size={14} className="text-amber-500" /> :
                   ann.type === 'success' ? <CheckCircle size={14} className="text-emerald-500" /> :
                   <Megaphone size={14} className="text-blue-500" />}
                </span>
                <div className="flex-1">
                  <p className="font-inter text-sm text-foreground">{ann.text}</p>
                  <p className="font-inter text-xs text-muted-foreground mt-0.5">{ann.time}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-2xl p-5 card-shadow">
          <h3 className="font-poppins font-semibold text-base mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Pause Token Issue', icon: '⏸️', color: 'bg-red-50 border-red-100 text-red-600' },
              { label: 'Open New Counter', icon: '➕', color: 'bg-emerald-50 border-emerald-100 text-emerald-600' },
              { label: 'Post Announcement', icon: '📢', color: 'bg-amber-50 border-amber-100 text-amber-600' },
              { label: 'Export Report', icon: '📊', color: 'bg-blue-50 border-blue-100 text-blue-600' },
            ].map((action, i) => (
              <button
                key={i}
                className={`flex flex-col items-start gap-2 p-4 rounded-xl border-2 hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-ring ${action.color}`}
                aria-label={action.label}
              >
                <span className="text-xl">{action.icon}</span>
                <p className="font-inter font-medium text-xs">{action.label}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}