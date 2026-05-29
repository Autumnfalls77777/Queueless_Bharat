import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, Timer, TrendingUp, TrendingDown, 
  Search, Filter, Activity
} from 'lucide-react';
import { useMLBackend } from '@/hooks/useMLBackend';

const generateTrend = (queue) => {
  if (queue > 100) return { direction: 'up', text: 'Rapid Increase', color: '#f87171' };
  if (queue > 50)  return { direction: 'up', text: 'Steady Increase', color: '#FF9933' };
  return { direction: 'down', text: 'Decreasing', color: '#34d399' };
};

function QueueCard({ place, index }) {
  const trend = place.mlActive ? generateTrend(place.currentQueue) : { direction: 'down', text: 'Offline', color: '#64748b' };
  const waitTime  = place.mlActive ? (place.estimatedWait || Math.floor(place.currentQueue * 1.2)) : 'N/A';
  const queueCount = place.mlActive ? place.currentQueue : 'N/A';
  const isHeavy = place.queueCondition === 'heavy' || place.queueCondition === 'very_high';

  const statusColor = !place.mlActive ? '#64748b'
    : isHeavy ? '#f87171'
    : place.queueCondition === 'moderate' ? '#FF9933'
    : '#34d399';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="rounded-2xl p-6 relative overflow-hidden group"
      style={{
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        backdropFilter: 'blur(12px)',
      }}
    >
      <div
        className="absolute top-0 right-0 w-28 h-28 rounded-full blur-3xl opacity-10"
        style={{ backgroundColor: statusColor }}
      />

      {place.mlActive && (
        <div
          className="absolute top-3 right-3 flex items-center gap-1.5 font-mono text-[9px] px-2 py-0.5 rounded uppercase tracking-wider"
          style={{
            color: '#34d399',
            background: 'rgba(52,211,153,0.1)',
            border: '1px solid rgba(52,211,153,0.2)',
          }}
        >
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          ML LIVE
        </div>
      )}

      <div className="flex justify-between items-start mb-5">
        <div className="flex-1 pr-16">
          <h3
            className="font-semibold text-lg text-white mb-1.5 leading-tight"
            style={{ fontFamily: 'Poppins, sans-serif' }}
          >
            {place.name}
          </h3>
          <span
            className="text-xs px-2.5 py-0.5 rounded-full capitalize"
            style={{
              background: 'rgba(255,255,255,0.08)',
              color: 'rgba(255,255,255,0.5)',
              fontFamily: 'Inter, sans-serif',
            }}
          >
            {place.category}
          </span>
        </div>
        <div
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0"
          style={{
            color: statusColor,
            background: statusColor + '18',
            border: `1px solid ${statusColor}35`,
            fontFamily: 'Inter, sans-serif',
          }}
        >
          <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: statusColor }} />
          {place.mlActive ? place.queueCondition : 'OFFLINE'}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-5">
        {[
          { icon: <Users size={18} className="text-white/30" />, value: queueCount, label: 'Live Crowd' },
          { icon: <Timer size={18} className="text-white/30" />, value: `${waitTime}${place.mlActive ? 'm' : ''}`, label: 'Est. Wait' },
        ].map(({ icon, value, label }) => (
          <div
            key={label}
            className="rounded-xl p-4 flex flex-col items-center text-center gap-1.5"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            {icon}
            <p className="font-bold text-2xl text-white leading-none" style={{ fontFamily: 'Poppins, sans-serif' }}>{value}</p>
            <p className="text-[10px] uppercase tracking-wider text-white/40" style={{ fontFamily: 'Inter, sans-serif' }}>{label}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div>
          <span className="text-[10px] uppercase tracking-wider text-white/30 block mb-1" style={{ fontFamily: 'Inter, sans-serif' }}>Queue Trend</span>
          <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: trend.color, fontFamily: 'Inter, sans-serif' }}>
            {trend.direction === 'up'
              ? <TrendingUp size={13} />
              : <TrendingDown size={13} />}
            {trend.text}
          </div>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] uppercase tracking-wider text-white/30 block mb-1.5" style={{ fontFamily: 'Inter, sans-serif' }}>Office Load</span>
          <div className="w-24 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${place.mlActive ? Math.min(100, (place.currentQueue / 250) * 100) : 0}%`,
                backgroundColor: place.mlActive ? statusColor : 'transparent',
              }}
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function AdminQueue() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const { places } = useMLBackend();

  const filteredPlaces = places
    .filter(place => {
      const matchesSearch = place.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesFilter = filter === 'all' || place.category === filter;
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => b.currentQueue - a.currentQueue);

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto min-h-screen space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pt-2">
        <div>
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3 mb-1.5">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.25)', boxShadow: '0 0 20px rgba(59,130,246,0.2)' }}
            >
              <Activity className="text-blue-400" size={20} />
            </div>
            <h1 className="font-bold text-3xl text-white tracking-tight" style={{ fontFamily: 'Poppins, sans-serif' }}>
              Queue Monitor
            </h1>
          </motion.div>
          <p className="text-sm text-white/40 ml-[52px]" style={{ fontFamily: 'Inter, sans-serif' }}>
            Live tracking of crowd density and wait times across sectors
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" size={15} />
            <input
              type="text"
              placeholder="Search queues..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value.slice(0, 100))}
              className="w-full rounded-xl py-2.5 pl-9 pr-4 text-sm text-white outline-none transition-colors"
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                fontFamily: 'Inter, sans-serif',
              }}
              onFocus={e => e.target.style.borderColor = 'rgba(59,130,246,0.5)'}
              onBlur={e  => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
            />
          </div>
          <div className="relative">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="appearance-none rounded-xl py-2.5 pl-4 pr-10 text-sm text-white outline-none transition-colors cursor-pointer"
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                fontFamily: 'Inter, sans-serif',
              }}
            >
              <option value="all"      style={{ background: '#0f2040' }}>All Sectors</option>
              <option value="hospital" style={{ background: '#0f2040' }}>Hospitals</option>
              <option value="rto"      style={{ background: '#0f2040' }}>RTOs</option>
              <option value="aadhaar"  style={{ background: '#0f2040' }}>Aadhaar Centers</option>
              <option value="bank"     style={{ background: '#0f2040' }}>Banks</option>
            </select>
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" size={13} />
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredPlaces.map((place, i) => (
          <QueueCard key={place.id} place={place} index={i} />
        ))}
      </div>
    </div>
  );
}
