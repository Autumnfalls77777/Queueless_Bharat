import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, Timer, TrendingUp, TrendingDown, 
  Search, Filter, Activity, Clock
} from 'lucide-react';
import { useMLBackend } from '@/hooks/useMLBackend';

// Mock trend generator based on current queue
const generateTrend = (queue) => {
  if (queue > 100) return { direction: 'up', text: 'Rapid Increase', color: 'text-red-400', bg: 'bg-red-500/10' };
  if (queue > 50) return { direction: 'up', text: 'Steady Increase', color: 'text-saffron', bg: 'bg-saffron/10' };
  return { direction: 'down', text: 'Decreasing', color: 'text-emerald-400', bg: 'bg-emerald-500/10' };
};

function QueueCard({ place, index }) {
  const trend = place.mlActive ? generateTrend(place.currentQueue) : { direction: 'down', text: 'Offline', color: 'text-gray-400', bg: 'bg-gray-500/10' };
  const waitTime = place.mlActive ? (place.estimatedWait || Math.floor(place.currentQueue * 1.2)) : 'N/A';
  const queueCount = place.mlActive ? place.currentQueue : 'N/A';
  const isHeavy = place.queueCondition === 'heavy' || place.queueCondition === 'very_high';
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={`bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 relative overflow-hidden group ${place.mlActive ? 'shadow-[0_0_15px_rgba(52,211,153,0.1)]' : ''}`}
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
      
      {place.mlActive && (
        <div className="absolute top-2 right-2 flex items-center gap-1.5 font-mono text-[9px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> ML LIVE
        </div>
      )}
      
      <div className="flex justify-between items-start mb-6">
        <div>
          <h3 className="font-poppins font-semibold text-lg text-white mb-1 pr-16">{place.name}</h3>
          <span className="font-inter text-xs px-2 py-0.5 rounded bg-white/10 text-white/60 capitalize">
            {place.category}
          </span>
        </div>
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
          !place.mlActive ? 'bg-gray-500/20 text-gray-400 border-gray-500/30' :
          isHeavy ? 'bg-red-500/20 text-red-400 border-red-500/30' :
          place.queueCondition === 'moderate' ? 'bg-saffron/20 text-saffron border-saffron/30' :
          'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
        }`}>
          <div className={`w-1.5 h-1.5 rounded-full ${
            !place.mlActive ? 'bg-gray-400' :
            isHeavy ? 'bg-red-400' :
            place.queueCondition === 'moderate' ? 'bg-saffron' :
            'bg-emerald-400'
          }`} />
          {place.mlActive ? place.queueCondition : 'OFFLINE'}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-white/5 rounded-xl p-4 border border-white/5 flex flex-col justify-center items-center text-center">
          <Users size={20} className="text-white/40 mb-2" />
          <p className="font-poppins font-bold text-2xl text-white">{queueCount}</p>
          <p className="font-inter text-[10px] uppercase tracking-wider text-white/50 mt-1">Live Crowd</p>
        </div>
        <div className="bg-white/5 rounded-xl p-4 border border-white/5 flex flex-col justify-center items-center text-center">
          <Timer size={20} className="text-white/40 mb-2" />
          <p className="font-poppins font-bold text-2xl text-white">{waitTime}{place.mlActive && 'm'}</p>
          <p className="font-inter text-[10px] uppercase tracking-wider text-white/50 mt-1">Est. Wait</p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-white/10 pt-4">
        <div className="flex flex-col">
          <span className="font-inter text-[10px] uppercase tracking-wider text-white/40 mb-1">Queue Trend</span>
          <div className={`flex items-center gap-1.5 text-xs font-semibold ${trend.color}`}>
            {trend.direction === 'up' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            {trend.text}
          </div>
        </div>
        <div className="flex flex-col items-end">
          <span className="font-inter text-[10px] uppercase tracking-wider text-white/40 mb-1">Office Load</span>
          <div className="w-24 h-2 bg-white/10 rounded-full overflow-hidden">
            <div 
              className={`h-full rounded-full ${
                !place.mlActive ? 'bg-transparent' :
                isHeavy ? 'bg-red-500' :
                place.queueCondition === 'moderate' ? 'bg-saffron' : 'bg-emerald-500'
              }`}
              style={{ width: `${place.mlActive ? Math.min(100, (place.currentQueue / 250) * 100) : 0}%` }}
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

  const filteredPlaces = places.filter(place => {
    const matchesSearch = place.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === 'all' || place.category === filter;
    return matchesSearch && matchesFilter;
  }).sort((a, b) => b.currentQueue - a.currentQueue); // Sort by most crowded first

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto min-h-screen space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center border border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.3)]">
              <Activity className="text-blue-400" size={20} />
            </div>
            <h1 className="font-poppins font-bold text-3xl text-white tracking-tight">Queue Monitor</h1>
          </motion.div>
          <p className="font-inter text-sm text-white/60">Live tracking of crowd density and wait times across sectors</p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" size={16} />
            <input 
              type="text" 
              placeholder="Search queues..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value.slice(0, 100))}
              className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-9 pr-4 text-sm font-inter text-white outline-none focus:border-blue-500/50 transition-colors"
            />
          </div>
          <div className="relative">
            <select 
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="appearance-none bg-white/5 border border-white/10 rounded-xl py-2 pl-4 pr-10 text-sm font-inter text-white outline-none focus:border-blue-500/50 transition-colors cursor-pointer"
            >
              <option value="all" className="bg-[#0f2040]">All Sectors</option>
              <option value="hospital" className="bg-[#0f2040]">Hospitals</option>
              <option value="rto" className="bg-[#0f2040]">RTOs</option>
              <option value="aadhaar" className="bg-[#0f2040]">Aadhaar Centers</option>
              <option value="bank" className="bg-[#0f2040]">Banks</option>
            </select>
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" size={14} />
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredPlaces.map((place, i) => (
          <QueueCard key={place.id} place={place} index={i} />
        ))}
      </div>
    </div>
  );
}