import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, SkipForward, Plus, Minus, RefreshCw, AlertTriangle } from 'lucide-react';
import { LIVE_TOKENS } from '@/data/mockAnalytics';
import CrowdBadge from '@/components/ui/CrowdBadge';

const COUNTERS = [
  { id: 1, name: 'Counter 1', service: 'New Aadhaar', status: 'active', serving: 'TK-2201', avgTime: 8 },
  { id: 2, name: 'Counter 2', service: 'Address Update', status: 'active', serving: 'TK-2198', avgTime: 6 },
  { id: 3, name: 'Counter 3', service: 'Biometric', status: 'paused', serving: null, avgTime: 12 },
  { id: 4, name: 'Counter 4', service: 'Mobile Link', status: 'closed', serving: null, avgTime: 5 },
];

function CounterCard({ counter, onToggle, onCallNext }) {
  const statusConfig = {
    active: { bg: 'bg-emerald-50 border-emerald-200', badge: 'bg-trust-green/10 text-trust-green border-trust-green/20', label: 'Active' },
    paused: { bg: 'bg-amber-50 border-amber-200', badge: 'bg-warning-amber/10 text-amber-700 border-amber-300', label: 'Paused' },
    closed: { bg: 'bg-gray-50 border-gray-200', badge: 'bg-gray-100 text-gray-500 border-gray-200', label: 'Closed' },
  };
  const s = statusConfig[counter.status];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-2xl p-4 border-2 card-shadow ${s.bg}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="font-poppins font-semibold text-base text-foreground">{counter.name}</p>
          <p className="font-inter text-xs text-muted-foreground">{counter.service}</p>
        </div>
        <span className={`text-xs font-inter font-medium px-2.5 py-1 rounded-full border ${s.badge}`}>{s.label}</span>
      </div>

      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="font-inter text-xs text-muted-foreground">Serving</p>
          <p className="font-poppins font-bold text-lg">{counter.serving || '—'}</p>
        </div>
        <div className="text-right">
          <p className="font-inter text-xs text-muted-foreground">Avg Time</p>
          <p className="font-inter font-medium text-sm">{counter.avgTime} min</p>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => onToggle(counter.id)}
          className={`flex-1 py-2 rounded-xl font-inter text-xs font-medium flex items-center justify-center gap-1.5 transition-all focus:outline-none focus:ring-2 focus:ring-ring ${
            counter.status === 'active'
              ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
              : 'bg-[#0B1F3A] text-white hover:opacity-90'
          }`}
          aria-label={counter.status === 'active' ? `Pause ${counter.name}` : `Activate ${counter.name}`}
        >
          {counter.status === 'active' ? <><Pause size={12} /> Pause</> : <><Play size={12} /> Activate</>}
        </button>
        <button
          onClick={() => onCallNext(counter.id)}
          disabled={counter.status !== 'active'}
          className="flex-1 py-2 rounded-xl bg-saffron/90 text-[#0B1F3A] font-inter text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-40 hover:bg-saffron transition-all focus:outline-none"
          aria-label={`Call next token for ${counter.name}`}
        >
          <SkipForward size={12} /> Call Next
        </button>
      </div>
    </motion.div>
  );
}

export default function AdminQueue() {
  const [counters, setCounters] = useState(COUNTERS);
  const [tokens, setTokens] = useState(LIVE_TOKENS);
  const [queuePaused, setQueuePaused] = useState(false);
  const [maxCapacity, setMaxCapacity] = useState(80);

  const toggleCounter = (id) => {
    setCounters(prev => prev.map(c =>
      c.id === id ? { ...c, status: c.status === 'active' ? 'paused' : 'active' } : c
    ));
  };

  const callNext = (counterId) => {
    const waiting = tokens.find(t => t.status === 'waiting');
    if (!waiting) return;
    setTokens(prev => prev.map(t =>
      t.id === waiting.id ? { ...t, status: 'serving' } :
      t.status === 'serving' ? { ...t, status: 'waiting' } : t
    ));
  };

  const activeCounters = counters.filter(c => c.status === 'active').length;
  const queueCount = tokens.filter(t => t.status === 'waiting').length;

  return (
    <div className="p-6 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-poppins font-bold text-2xl text-foreground">Queue Management</h1>
          <p className="font-inter text-xs text-muted-foreground">{activeCounters} counters active • {queueCount} in queue</p>
        </div>
        <button
          onClick={() => setQueuePaused(p => !p)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-inter text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-ring ${
            queuePaused ? 'bg-trust-green text-white' : 'bg-error-red text-white'
          }`}
          aria-pressed={queuePaused}
        >
          {queuePaused ? <><Play size={14} /> Resume Queue</> : <><Pause size={14} /> Pause All</>}
        </button>
      </div>

      {/* Global Alert */}
      <AnimatePresence>
        {queuePaused && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex items-center gap-3 p-4 rounded-2xl bg-red-50 border-2 border-red-200 mb-6"
          >
            <AlertTriangle size={18} className="text-error-red shrink-0" />
            <p className="font-inter font-medium text-sm text-red-800">Token issuance paused. Citizens cannot book new tokens.</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Capacity Control */}
      <div className="bg-white rounded-2xl p-5 card-shadow mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-poppins font-semibold text-base">Daily Capacity Limit</h3>
            <p className="font-inter text-xs text-muted-foreground">Max tokens per day</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMaxCapacity(p => Math.max(20, p - 10))}
              className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors focus:outline-none"
              aria-label="Decrease capacity"
            >
              <Minus size={14} />
            </button>
            <p className="font-poppins font-bold text-2xl w-16 text-center">{maxCapacity}</p>
            <button
              onClick={() => setMaxCapacity(p => Math.min(300, p + 10))}
              className="w-8 h-8 rounded-full bg-[#0B1F3A] text-white flex items-center justify-center hover:opacity-90 transition-all focus:outline-none"
              aria-label="Increase capacity"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#0B1F3A] rounded-full transition-all"
            style={{ width: `${(tokens.length / maxCapacity) * 100}%` }}
          />
        </div>
        <p className="font-inter text-xs text-muted-foreground mt-1">{tokens.length} / {maxCapacity} used today</p>
      </div>

      {/* Counters Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {counters.map(counter => (
          <CounterCard key={counter.id} counter={counter} onToggle={toggleCounter} onCallNext={callNext} />
        ))}
      </div>

      {/* Token Queue Table */}
      <div className="bg-white rounded-2xl card-shadow overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/50">
          <h3 className="font-poppins font-semibold text-base">Current Queue</h3>
          <button className="text-xs font-inter text-saffron flex items-center gap-1 hover:opacity-80 focus:outline-none">
            <RefreshCw size={11} /> Refresh
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full" role="table" aria-label="Token queue">
            <thead>
              <tr className="bg-background border-b border-border/50">
                <th className="text-left px-5 py-3 font-inter text-xs font-semibold text-muted-foreground">Token</th>
                <th className="text-left px-5 py-3 font-inter text-xs font-semibold text-muted-foreground">Name</th>
                <th className="text-left px-5 py-3 font-inter text-xs font-semibold text-muted-foreground">Service</th>
                <th className="text-left px-5 py-3 font-inter text-xs font-semibold text-muted-foreground">Wait</th>
                <th className="text-left px-5 py-3 font-inter text-xs font-semibold text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody>
              {tokens.map((token, i) => (
                <tr key={token.id} className="border-b border-border/30 hover:bg-background/50 transition-colors" role="row">
                  <td className="px-5 py-3.5 font-poppins font-bold text-sm">{token.id}</td>
                  <td className="px-5 py-3.5 font-inter text-sm text-foreground">{token.name}</td>
                  <td className="px-5 py-3.5 font-inter text-sm text-muted-foreground">{token.service}</td>
                  <td className="px-5 py-3.5 font-inter text-sm">{token.waitTime} min</td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-inter font-medium border ${
                      token.status === 'serving'
                        ? 'bg-trust-green/10 text-trust-green border-trust-green/20'
                        : 'bg-gray-100 text-gray-500 border-gray-200'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${token.status === 'serving' ? 'bg-trust-green pulse-green' : 'bg-gray-400'}`} />
                      {token.status === 'serving' ? 'Serving' : 'Waiting'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}