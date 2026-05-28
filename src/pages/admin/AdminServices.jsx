import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Server, Cpu, Globe, Box, Play, Square, RefreshCw,
  CheckCircle2, XCircle, AlertCircle, Clock, Terminal,
  Wifi, ExternalLink, Activity, Zap, ChevronDown, ChevronUp
} from 'lucide-react';

// ── Service definitions ────────────────────────────────────────────────────────
const SERVICES = [
  {
    id:          'ml',
    name:        'Python ML Service',
    desc:        'YOLOv8 crowd detection · FastAPI',
    port:        8001,
    healthUrl:   'http://localhost:8001/health',
    icon:        Cpu,
    color:       '#4F46E5',
    startCmd:    'cd py_ml && python main.py --mode api',
    docsUrl:     'http://localhost:8001/docs',
  },
  {
    id:          'api',
    name:        'Python FastAPI Backend',
    desc:        'Auth · Offices · Queue · WebSockets',
    port:        8000,
    healthUrl:   'http://localhost:8000/health',
    icon:        Server,
    color:       '#1FA971',
    startCmd:    'cd backend/backend && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload',
    docsUrl:     'http://localhost:8000/docs',
  },
  {
    id:          'node',
    name:        'Node.js Backend',
    desc:        'Express · CCTV worker · Prisma',
    port:        5001,
    healthUrl:   'http://localhost:5001/health',
    icon:        Box,
    color:       '#FF9933',
    startCmd:    'cd backend && npm run dev',
    docsUrl:     null,
  },
  {
    id:          'frontend',
    name:        'React Frontend',
    desc:        'Vite · React · TailwindCSS',
    port:        5173,
    healthUrl:   'http://localhost:5173',
    icon:        Globe,
    color:       '#06B6D4',
    startCmd:    'npm run dev',
    docsUrl:     'http://localhost:5173',
  },
];

// ── Health check with CORS-safe fetch ─────────────────────────────────────────
async function checkHealth(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000), mode: 'no-cors' });
    // no-cors returns opaque response — if it doesn't throw, the server is up
    return { status: 'online', latency: null };
  } catch {
    return { status: 'offline', latency: null };
  }
}

// Prefer same-origin check for services that have CORS enabled
async function checkHealthCors(url) {
  const t0 = Date.now();
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (res.ok) return { status: 'online', latency: Date.now() - t0 };
    return { status: 'degraded', latency: Date.now() - t0 };
  } catch {
    return { status: 'offline', latency: null };
  }
}

// ── Status dot config ──────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  online:   { label: 'Online',   dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50',  border: 'border-emerald-200', Icon: CheckCircle2 },
  offline:  { label: 'Offline',  dot: 'bg-red-500',     text: 'text-red-700',     bg: 'bg-red-50',      border: 'border-red-200',     Icon: XCircle      },
  degraded: { label: 'Degraded', dot: 'bg-amber-500',   text: 'text-amber-700',   bg: 'bg-amber-50',    border: 'border-amber-200',   Icon: AlertCircle  },
  checking: { label: 'Checking', dot: 'bg-gray-400 animate-pulse', text: 'text-gray-500', bg: 'bg-gray-50', border: 'border-gray-200', Icon: RefreshCw },
};

// ── Service Card ───────────────────────────────────────────────────────────────
function ServiceCard({ svc, health, onCheck }) {
  const [showCmd, setShowCmd] = useState(false);
  const s = STATUS_CONFIG[health?.status ?? 'checking'];
  const SIcon = svc.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white rounded-2xl border-2 ${s.border} shadow-sm overflow-hidden`}
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                 style={{ backgroundColor: svc.color + '18' }}>
              <SIcon size={20} style={{ color: svc.color }} />
            </div>
            <div>
              <p className="font-poppins font-semibold text-sm text-[#0B1F3A]">{svc.name}</p>
              <p className="font-inter text-xs text-muted-foreground">{svc.desc}</p>
            </div>
          </div>

          {/* Status badge */}
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border shrink-0 ${s.bg} ${s.border}`}>
            <div className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
            <span className={`font-inter text-xs font-medium ${s.text}`}>{s.label}</span>
            {health?.latency && <span className="font-inter text-[10px] text-gray-400">{health.latency}ms</span>}
          </div>
        </div>

        <div className="flex items-center gap-2 mt-4">
          <span className="font-inter text-xs text-gray-400 flex items-center gap-1">
            <Wifi size={11} /> :{svc.port}
          </span>
          <div className="flex-1" />
          <button
            onClick={onCheck}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-100 font-inter text-xs text-gray-600 hover:bg-gray-100 transition-all"
          >
            <RefreshCw size={11} /> Ping
          </button>
          {svc.docsUrl && (
            <a
              href={svc.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-100 font-inter text-xs text-[#0B1F3A] hover:bg-gray-50 transition-all"
            >
              <ExternalLink size={11} /> Open
            </a>
          )}
          <button
            onClick={() => setShowCmd(s => !s)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-gray-100 font-inter text-xs text-gray-400 hover:bg-gray-50 transition-all"
          >
            <Terminal size={11} />
            {showCmd ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
          </button>
        </div>
      </div>

      {/* Start command */}
      <AnimatePresence>
        {showCmd && (
          <motion.div
            initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
            className="border-t border-gray-100"
          >
            <div className="bg-[#0B1F3A] px-4 py-3 flex items-start gap-2">
              <Terminal size={12} className="text-saffron mt-0.5 shrink-0" />
              <code className="font-mono text-xs text-white/80 break-all">{svc.startCmd}</code>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function AdminServices() {
  const [health, setHealth] = useState({});
  const [lastCheck, setLastCheck] = useState(null);
  const [checking, setChecking] = useState(false);

  const checkAll = useCallback(async () => {
    setChecking(true);
    // Set all to checking
    setHealth(prev => {
      const next = {};
      SERVICES.forEach(s => { next[s.id] = { status: 'checking' }; });
      return next;
    });

    const results = await Promise.all(
      SERVICES.map(async svc => {
        // ML and FastAPI have CORS, frontend and node may not
        const fn = ['ml', 'api'].includes(svc.id) ? checkHealthCors : checkHealth;
        const result = await fn(svc.healthUrl);
        return [svc.id, result];
      })
    );

    const next = {};
    results.forEach(([id, r]) => { next[id] = r; });
    setHealth(next);
    setLastCheck(new Date());
    setChecking(false);
  }, []);

  const checkOne = useCallback(async (svcId) => {
    setHealth(prev => ({ ...prev, [svcId]: { status: 'checking' } }));
    const svc = SERVICES.find(s => s.id === svcId);
    const fn = ['ml', 'api'].includes(svcId) ? checkHealthCors : checkHealth;
    const result = await fn(svc.healthUrl);
    setHealth(prev => ({ ...prev, [svcId]: result }));
  }, []);

  // Auto-check on mount and every 30 seconds
  useEffect(() => {
    checkAll();
    const interval = setInterval(checkAll, 30_000);
    return () => clearInterval(interval);
  }, [checkAll]);

  const onlineCount = SERVICES.filter(s => health[s.id]?.status === 'online').length;
  const allOnline   = onlineCount === SERVICES.length;
  const allOffline  = onlineCount === 0;

  return (
    <div className="p-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-poppins font-bold text-2xl text-[#0B1F3A]">Services Control Panel</h1>
          <p className="font-inter text-xs text-muted-foreground mt-1">
            Monitor all running services · Auto-refreshes every 30 s
            {lastCheck && ` · Last check: ${lastCheck.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`}
          </p>
        </div>
        <button
          onClick={checkAll}
          disabled={checking}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1F3A] text-white font-inter text-sm hover:opacity-90 transition-all disabled:opacity-50"
        >
          <RefreshCw size={14} className={checking ? 'animate-spin' : ''} />
          Check All
        </button>
      </div>

      {/* Overall health banner */}
      <motion.div
        layout
        className={`flex items-center gap-3 p-4 rounded-2xl mb-6 border-2 ${
          allOnline  ? 'bg-emerald-50 border-emerald-200' :
          allOffline ? 'bg-red-50 border-red-200' :
                       'bg-amber-50 border-amber-200'
        }`}
      >
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
          allOnline ? 'bg-emerald-500' : allOffline ? 'bg-red-500' : 'bg-amber-500'
        }`}>
          {allOnline ? <CheckCircle2 size={20} className="text-white" /> :
           allOffline ? <XCircle size={20} className="text-white" /> :
                        <AlertCircle size={20} className="text-white" />}
        </div>
        <div className="flex-1">
          <p className={`font-poppins font-semibold text-sm ${
            allOnline ? 'text-emerald-800' : allOffline ? 'text-red-800' : 'text-amber-800'
          }`}>
            {allOnline  ? '✅ All systems operational' :
             allOffline ? '🔴 All services offline' :
                          `⚠️ ${onlineCount} of ${SERVICES.length} services online`}
          </p>
          <p className={`font-inter text-xs mt-0.5 ${
            allOnline ? 'text-emerald-600' : allOffline ? 'text-red-600' : 'text-amber-600'
          }`}>
            {allOnline
              ? 'Frontend, ML detection, and APIs are all running'
              : 'Start missing services using the commands below or run start.bat'}
          </p>
        </div>

        <div className="flex gap-1 shrink-0">
          {SERVICES.map(s => (
            <div
              key={s.id}
              className={`w-2.5 h-2.5 rounded-full ${
                health[s.id]?.status === 'online'   ? 'bg-emerald-500' :
                health[s.id]?.status === 'checking' ? 'bg-gray-300 animate-pulse' :
                'bg-red-400'
              }`}
              title={s.name}
            />
          ))}
        </div>
      </motion.div>

      {/* Service cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {SERVICES.map(svc => (
          <ServiceCard
            key={svc.id}
            svc={svc}
            health={health[svc.id]}
            onCheck={() => checkOne(svc.id)}
          />
        ))}
      </div>

      {/* One-click start instructions */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-xl bg-saffron/15 flex items-center justify-center">
            <Zap size={16} className="text-saffron" />
          </div>
          <h3 className="font-poppins font-semibold text-sm text-[#0B1F3A]">One-Click Startup</h3>
        </div>
        <p className="font-inter text-xs text-muted-foreground mb-4">
          Run all four services simultaneously with a single command. Both files are in the project root directory.
        </p>
        <div className="space-y-3">
          <div>
            <p className="font-inter text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Windows (double-click or run in cmd)</p>
            <div className="flex items-center gap-2 bg-[#0B1F3A] px-4 py-3 rounded-xl">
              <Terminal size={13} className="text-saffron shrink-0" />
              <code className="font-mono text-sm text-white flex-1">start.bat</code>
              <button
                onClick={() => navigator.clipboard.writeText('start.bat')}
                className="text-white/40 hover:text-white text-xs font-inter transition-all"
              >copy</button>
            </div>
          </div>
          <div>
            <p className="font-inter text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">PowerShell</p>
            <div className="flex items-center gap-2 bg-[#0B1F3A] px-4 py-3 rounded-xl">
              <Terminal size={13} className="text-[#06B6D4] shrink-0" />
              <code className="font-mono text-sm text-white flex-1">.\\start.ps1</code>
              <button
                onClick={() => navigator.clipboard.writeText('.\\start.ps1')}
                className="text-white/40 hover:text-white text-xs font-inter transition-all"
              >copy</button>
            </div>
          </div>
        </div>

        <div className="mt-4 p-3 rounded-xl bg-blue-50 border border-blue-100">
          <p className="font-inter text-xs text-blue-700">
            💡 <strong>First time?</strong> Install dependencies first: <code className="font-mono bg-blue-100 px-1 rounded">npm install</code> in the root and <code className="font-mono bg-blue-100 px-1 rounded">pip install -r requirements.txt</code>
          </p>
        </div>
      </div>
    </div>
  );
}
