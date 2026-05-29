import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle, Activity, Building2, Map,
  Clock, TrendingUp, BarChart3, Bell, Users
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { queueService } from '@/services/queueService';
import { SkeletonStatCard } from '@/components/ui/SkeletonCard';

const EMPTY_STATS = {
  activeIncidents: 0,
  crowdedOffices: 0,
  avgWaitTime: 0,
  activeAlerts: 0,
  registeredLocations: 0,
  monitoringZones: 0,
};

const TREND_HOURS = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'];
const TREND_MULTIPLIERS = [0.55, 0.8, 1, 0.85, 0.7, 0.5];

function buildDashboardMetrics(offices = []) {
  const liveOffices = offices.filter((office) =>
    office.monitoringAvailable || office.mlActive || office.currentQueue != null
  );
  const crowdedOffices = liveOffices.filter((office) =>
    ['heavy', 'very_high', 'high'].includes(String(office.crowdLevel || '').toLowerCase())
  );
  const avgWaitTime = liveOffices.length
    ? Math.round(liveOffices.reduce((sum, office) => sum + Number(office.avgWait || 0), 0) / liveOffices.length)
    : 0;

  const categoryTotals = offices.reduce((totals, office) => {
    const type = String(office.type || '').toLowerCase();
    const queue = Number(office.currentQueue || 0);
    if (type.includes('bank')) totals.banks += queue;
    else if (type.includes('hospital')) totals.hospitals += queue;
    else if (type.includes('rto')) totals.rto += queue;
    return totals;
  }, { banks: 0, hospitals: 0, rto: 0 });

  const fallbackScale = Math.max(1, Math.ceil(offices.length / 3));
  const trends = TREND_HOURS.map((time, index) => ({
    time,
    banks: Math.round((categoryTotals.banks || fallbackScale * 8) * TREND_MULTIPLIERS[index]),
    hospitals: Math.round((categoryTotals.hospitals || fallbackScale * 10) * TREND_MULTIPLIERS[index]),
    rto: Math.round((categoryTotals.rto || fallbackScale * 6) * TREND_MULTIPLIERS[index]),
  }));

  return {
    stats: {
      ...EMPTY_STATS,
      crowdedOffices: crowdedOffices.length,
      avgWaitTime,
      registeredLocations: offices.length,
      monitoringZones: liveOffices.length,
      activeIncidents: crowdedOffices.length,
      activeAlerts: crowdedOffices.length,
    },
    trends,
  };
}

function StatCard({ label, value, icon, color, delta, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35 }}
      className="relative rounded-2xl p-5 flex flex-col gap-3 overflow-hidden group cursor-default"
      style={{
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        backdropFilter: 'blur(12px)',
      }}
    >
      {/* Glow blob */}
      <div
        className="absolute -right-6 -top-6 w-24 h-24 rounded-full blur-2xl opacity-15 group-hover:opacity-30 transition-opacity duration-500"
        style={{ backgroundColor: color }}
      />
      <div className="flex items-center justify-between relative z-10">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: color + '22', border: `1px solid ${color}33` }}
        >
          {React.cloneElement(icon, { size: 17, style: { color } })}
        </div>
        {delta && (
          <span
            className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
            style={
              delta.startsWith('+')
                ? { background: 'rgba(239,68,68,0.15)', color: '#f87171' }
                : { background: 'rgba(16,185,129,0.15)', color: '#34d399' }
            }
          >
            {delta}
          </span>
        )}
      </div>
      <div className="relative z-10">
        <p className="font-bold text-3xl text-white tracking-tight leading-none" style={{ fontFamily: 'Poppins, sans-serif' }}>{value}</p>
        <p className="text-[10px] text-white/40 mt-1.5 uppercase tracking-widest font-medium" style={{ fontFamily: 'Inter, sans-serif' }}>{label}</p>
      </div>
    </motion.div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div
        className="text-white text-xs p-3 rounded-xl shadow-2xl"
        style={{
          background: 'rgba(8,15,30,0.95)',
          border: '1px solid rgba(255,255,255,0.1)',
          backdropFilter: 'blur(12px)',
          fontFamily: 'Inter, sans-serif',
        }}
      >
        <p className="font-bold mb-2 pb-1.5 border-b border-white/10 text-white/80">{label}</p>
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center justify-between gap-4 mb-1 last:mb-0">
            <span className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="text-white/60 capitalize">{entry.name}</span>
            </span>
            <span className="font-semibold text-white">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState(() => buildDashboardMetrics([]));

  useEffect(() => {
    let mounted = true;

    const loadDashboardMetrics = async () => {
      try {
        const offices = await queueService.getOffices();
        if (mounted) setMetrics(buildDashboardMetrics(offices));
      } catch (error) {
        console.warn('Failed to load admin dashboard metrics:', error);
        if (mounted) setMetrics(buildDashboardMetrics([]));
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadDashboardMetrics();
    const interval = setInterval(loadDashboardMetrics, 30000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const { stats, trends } = metrics;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-2">
        <div>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3 mb-1.5"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{
                background: 'rgba(255,153,51,0.15)',
                border: '1px solid rgba(255,153,51,0.25)',
                boxShadow: '0 0 20px rgba(255,153,51,0.2)',
              }}
            >
              <Activity className="text-[#FF9933]" size={20} />
            </div>
            <h1
              className="font-bold text-3xl text-white tracking-tight"
              style={{ fontFamily: 'Poppins, sans-serif' }}
            >
              System Core
            </h1>
          </motion.div>
          <p className="text-sm text-white/40 ml-[52px]" style={{ fontFamily: 'Inter, sans-serif' }}>Real-time intelligent governance overview</p>
        </div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl"
          style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}
        >
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-semibold text-emerald-400" style={{ fontFamily: 'Inter, sans-serif' }}>Live AI Sync</span>
        </motion.div>
      </div>

      {/* Live Statistics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {loading ? (
          [...Array(6)].map((_, i) => <SkeletonStatCard key={i} />)
        ) : (
          <>
            <StatCard label="Active Incidents" value={stats.activeIncidents} icon={<AlertTriangle />} color="#ef4444" delta="+2" delay={0.05} />
            <StatCard label="Crowded Offices"  value={stats.crowdedOffices}   icon={<Users />}         color="#f59e0b" delta="-3"  delay={0.1}  />
            <StatCard label="Avg Wait (min)"   value={stats.avgWaitTime}      icon={<Clock />}         color="#10b981" delta="-5m" delay={0.15} />
            <StatCard label="Active Alerts"    value={stats.activeAlerts}     icon={<Bell />}          color="#3b82f6"             delay={0.2}  />
            <StatCard label="Registered"       value={stats.registeredLocations} icon={<Building2 />}  color="#8b5cf6"             delay={0.25} />
            <StatCard label="Mon. Zones"       value={stats.monitoringZones}  icon={<Map />}           color="#ec4899"             delay={0.3}  />
          </>
        )}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Queue Trend Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="lg:col-span-2 rounded-3xl p-6 relative overflow-hidden"
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl -translate-y-1/3 translate-x-1/4 pointer-events-none" />

          <div className="flex items-center justify-between mb-6">
            <div>
              <h3
                className="font-bold text-lg text-white flex items-center gap-2"
                style={{ fontFamily: 'Poppins, sans-serif' }}
              >
                <TrendingUp size={17} className="text-blue-400" />
                Network Queue Trends
              </h3>
              <p className="text-xs text-white/40 mt-0.5" style={{ fontFamily: 'Inter, sans-serif' }}>Live traffic across all sectors</p>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorHospitals" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}    />
                  </linearGradient>
                  <linearGradient id="colorBanks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}    />
                  </linearGradient>
                  <linearGradient id="colorRto" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#f59e0b" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="time" stroke="rgba(255,255,255,0.2)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(255,255,255,0.2)" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1, strokeDasharray: '4 4' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', paddingTop: '12px' }} />
                <Area type="monotone" dataKey="banks"     stroke="#3b82f6" fillOpacity={1} fill="url(#colorBanks)"     strokeWidth={2} />
                <Area type="monotone" dataKey="hospitals" stroke="#ef4444" fillOpacity={1} fill="url(#colorHospitals)" strokeWidth={2} />
                <Area type="monotone" dataKey="rto" name="RTOs" stroke="#f59e0b" fillOpacity={1} fill="url(#colorRto)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Sector Congestion */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="rounded-3xl p-6 relative overflow-hidden"
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-[#FF9933]/5 to-transparent pointer-events-none" />

          <h3
            className="font-bold text-lg text-white mb-0.5 flex items-center gap-2"
            style={{ fontFamily: 'Poppins, sans-serif' }}
          >
            <BarChart3 size={17} className="text-[#FF9933]" />
            Sector Congestion
          </h3>
          <p className="text-xs text-white/40 mb-5" style={{ fontFamily: 'Inter, sans-serif' }}>Current load distribution</p>

          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[
                  { name: 'Hospitals', load: 85 },
                  { name: 'Banks',     load: 92 },
                  { name: 'RTOs',      load: 65 },
                  { name: 'Aadhaar',   load: 45 },
                ]}
                layout="vertical"
                margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" hide />
                <YAxis
                  dataKey="name"
                  type="category"
                  axisLine={false}
                  tickLine={false}
                  stroke="rgba(255,255,255,0.4)"
                  fontSize={12}
                  width={68}
                  style={{ fontFamily: 'Inter, sans-serif' }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                  contentStyle={{
                    backgroundColor: 'rgba(8,15,30,0.95)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    color: '#fff',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="load" radius={[0, 5, 5, 0]} barSize={18} fill="#FF9933" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
