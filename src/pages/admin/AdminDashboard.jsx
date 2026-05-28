import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle, CheckCircle, Activity, Building2, Map,
  Clock, TrendingUp, BarChart3, Bell, Users
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { useMLBackend } from '@/hooks/useMLBackend';
import { SkeletonStatCard } from '@/components/ui/SkeletonCard';

function StatCard({ label, value, icon, color, delta, delay = 0 }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-5 flex flex-col gap-3 relative overflow-hidden group">
      <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full opacity-20 blur-2xl group-hover:opacity-40 transition-opacity" style={{ backgroundColor: color }} />
      <div className="flex items-center justify-between relative z-10">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/10 border border-white/5">
          {React.cloneElement(icon, { size: 20, style: { color } })}
        </div>
        {delta && (
          <span className={`text-xs font-inter font-medium px-2.5 py-1 rounded-full ${delta.startsWith('+') ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
            {delta}
          </span>
        )}
      </div>
      <div className="relative z-10">
        <p className="font-poppins font-bold text-3xl text-white">{value}</p>
        <p className="font-inter text-xs text-white/60 mt-1 uppercase tracking-wider">{label}</p>
      </div>
    </motion.div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-[#0f2040]/90 backdrop-blur-md border border-white/10 text-white text-xs p-3 rounded-xl shadow-2xl font-inter">
        <p className="font-bold mb-2 pb-1 border-b border-white/10">{label}</p>
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center justify-between gap-4 mb-1 last:mb-0">
            <span className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="text-white/70 capitalize">{entry.name}</span>
            </span>
            <span className="font-semibold">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const { stats, trends } = useMLBackend();

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-saffron/20 flex items-center justify-center border border-saffron/30 shadow-[0_0_15px_rgba(255,153,51,0.3)]">
              <Activity className="text-saffron" size={20} />
            </div>
            <h1 className="font-poppins font-bold text-3xl text-white tracking-tight">System Core</h1>
          </motion.div>
          <p className="font-inter text-sm text-white/60">Real-time intelligent governance overview</p>
        </div>
      </div>

      {/* Live Statistics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {loading ? (
          [...Array(6)].map((_, i) => <SkeletonStatCard key={i} />)
        ) : (
          <>
            <StatCard label="Active Incidents" value={stats.activeIncidents} icon={<AlertTriangle />} color="#ef4444" delta="+2" delay={0.1} />
            <StatCard label="Crowded Offices" value={stats.crowdedOffices} icon={<Users />} color="#f59e0b" delta="-3" delay={0.15} />
            <StatCard label="Avg Wait (min)" value={stats.avgWaitTime} icon={<Clock />} color="#10b981" delta="-5m" delay={0.2} />
            <StatCard label="Active Alerts" value={stats.activeAlerts} icon={<Bell />} color="#3b82f6" delay={0.25} />
            <StatCard label="Registered Places" value={stats.registeredLocations} icon={<Building2 />} color="#8b5cf6" delay={0.3} />
            <StatCard label="Monitoring Zones" value={stats.monitoringZones} icon={<Map />} color="#ec4899" delay={0.35} />
          </>
        )}
      </div>

      {/* Analytics Foundation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Queue Trend Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="lg:col-span-2 bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
          
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-poppins font-bold text-lg text-white flex items-center gap-2">
                <TrendingUp size={18} className="text-blue-400" />
                Network Queue Trends
              </h3>
              <p className="font-inter text-xs text-white/50 mt-1">Live traffic across all sectors</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-inter text-xs font-medium text-emerald-400">Live AI Sync</span>
            </div>
          </div>
          
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorHospitals" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorBanks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorRto" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="time" stroke="#ffffff40" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#ffffff40" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#ffffff20', strokeWidth: 1, strokeDasharray: '4 4' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', color: '#ffffff80', paddingTop: '10px' }} />
                <Area type="monotone" dataKey="banks" stroke="#3b82f6" fillOpacity={1} fill="url(#colorBanks)" strokeWidth={2} />
                <Area type="monotone" dataKey="hospitals" stroke="#ef4444" fillOpacity={1} fill="url(#colorHospitals)" strokeWidth={2} />
                <Area type="monotone" dataKey="rto" name="RTOs" stroke="#f59e0b" fillOpacity={1} fill="url(#colorRto)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Office Congestion Analytics */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
          className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 relative overflow-hidden">
          <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-saffron/5 to-transparent pointer-events-none" />
          
          <h3 className="font-poppins font-bold text-lg text-white mb-1 flex items-center gap-2">
            <BarChart3 size={18} className="text-saffron" />
            Sector Congestion
          </h3>
          <p className="font-inter text-xs text-white/50 mb-6">Current load distribution</p>
          
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[
                { name: 'Hospitals', load: 85, fill: '#ef4444' },
                { name: 'Banks', load: 92, fill: '#3b82f6' },
                { name: 'RTOs', load: 65, fill: '#f59e0b' },
                { name: 'Aadhaar', load: 45, fill: '#10b981' },
              ]} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#ffffff10" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} stroke="#ffffff80" fontSize={12} width={70} />
                <Tooltip cursor={{ fill: '#ffffff05' }} contentStyle={{ backgroundColor: '#0f2040', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }} />
                <Bar dataKey="load" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </div>
  );
}