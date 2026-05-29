import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Server, Cpu, Globe, Box, RefreshCw,
  CheckCircle2, XCircle, AlertCircle, Terminal,
  Wifi, ExternalLink, Zap, ChevronDown, ChevronUp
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
    color:       '#818cf8',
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
    color:       '#34d399',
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
    color:       '#22d3ee',
    startCmd:    'npm run dev',
    docsUrl:     'http://localhost:5173',
  },
];

async function checkHealth(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000), mode: 'no-cors' });
    return { status: 'online', latency: null };
  } catch {
    return { status: 'offline', latency: null };
  }
}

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

const STATUS_CONFIG = {
  online:   { label: 'Online',   dot: '#34d399', text: '#34d399', bg: 'rgba(52,211,153,0.1)',  border: 'rgba(52,211,153,0.2)',  Icon: CheckCircle2 },
  offline:  { label: 'Offline',  dot: '#f87171', text: '#f87171', bg: 'rgba(248,113,113,0.1)', border: 'rgba(248,113,113,0.2)', Icon: XCircle      },
  degraded: { label: 'Degraded', dot: '#fbbf24', text: '#fbbf24', bg: 'rgba(251,191,36,0.1)',  border: 'rgba(251,191,36,0.2)',  Icon: AlertCircle  },
  checking: { label: 'Checking', dot: '#94a3b8', text: '#94a3b8', bg: 'rgba(148,163,184,0.1)', border: 'rgba(148,163,184,0.2)', Icon: RefreshCw    },
};

function ServiceCard({ svc, health, onCheck }) {
  const [showCmd, setShowCmd] = useState(false);
  const s = STATUS_CONFIG[health?.status ?? 'checking'];
  const SIcon = svc.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{
        background: 'rgba(255,255,255,0.04)',
        border: `1px solid ${s.border}`,
        backdropFilter: 'blur(12px)',
      }}
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: svc.color + '18' }}
            >
              <SIcon size={20} style={{ color: svc.color }} />
            </div>
            <div>
              <p className="font-semibold text-sm text-white" style={{ fontFamily: 'Poppins, sans-serif' }}>{svc.name}</p>
              <p className="text-xs text-white/40 mt-0.5" style={{ fontFamily: 'Inter, sans-serif' }}>{svc.desc}</p>
            </div>
          </div>

          {/* Status badge */}
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full shrink-0"
            style={{ background: s.bg, border: `1px solid ${s.border}` }}
          >
            <div
              className="w-1.5 h-1.5 rounded-full"
              style={{
                backgroundColor: s.dot,
                ...(health?.status === 'checking' ? { animation: 'pulse 2s infinite' } : {}),
              }}
            />
            <span className="text-xs font-medium" style={{ color: s.text, fontFamily: 'Inter, sans-serif' }}>{s.label}</span>
            {health?.latency && (
              <span className="text-[10px] text-white/30" style={{ fontFamily: 'Inter, sans-serif' }}>{health.latency}ms</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 mt-4">
          <span
            className="text-xs text-white/30 flex items-center gap-1"
            style={{ fontFamily: 'Inter, sans-serif' }}
          >
            <Wifi size={11} /> :{svc.port}
          </span>
          <div className="flex-1" />
          <button
            onClick={onCheck}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs text-white/60 hover:text-white transition-all"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)', fontFamily: 'Inter, sans-serif' }}
          >
            <RefreshCw size={11} /> Ping
          </button>
          {svc.docsUrl && (
            <a
              href={svc.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs text-white/60 hover:text-white transition-all"
              style={{ border: '1px solid rgba(255,255,255,0.08)', fontFamily: 'Inter, sans-serif' }}
            >
              <ExternalLink size={11} /> Open
            </a>
          )}
          <button
            onClick={() => setShowCmd(s => !s)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs text-white/40 hover:text-white/70 transition-all"
            style={{ border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <Terminal size={11} />
            {showCmd ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showCmd && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
          >
            <div className="bg-black/30 px-4 py-3 flex items-start gap-2">
              <Terminal size={12} className="text-[#FF9933] mt-0.5 shrink-0" />
              <code className="font-mono text-xs text-white/70 break-all">{svc.startCmd}</code>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function AdminServices() {
  const [health, setHealth] = useState({});
  const [lastCheck, setLastCheck] = useState(null);
  const [checking, setChecking] = useState(false);

  const checkAll = useCallback(async () => {
    setChecking(true);
    setHealth(prev => {
      const next = {};
      SERVICES.forEach(s => { next[s.id] = { status: 'checking' }; });
      return next;
    });

    const results = await Promise.all(
      SERVICES.map(async svc => {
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

  useEffect(() => {
    checkAll();
    const interval = setInterval(checkAll, 30_000);
    return () => clearInterval(interval);
  }, [checkAll]);

  const onlineCount = SERVICES.filter(s => health[s.id]?.status === 'online').length;
  const allOnline   = onlineCount === SERVICES.length;
  const allOffline  = onlineCount === 0;

  const bannerColor = allOnline ? '#34d399' : allOffline ? '#f87171' : '#fbbf24';

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3 mb-1.5">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.25)' }}
            >
              <Server className="text-indigo-400" size={20} />
            </div>
            <h1 className="font-bold text-3xl text-white tracking-tight" style={{ fontFamily: 'Poppins, sans-serif' }}>
              Services
            </h1>
          </motion.div>
          <p className="text-xs text-white/40 ml-[52px]" style={{ fontFamily: 'Inter, sans-serif' }}>
            Monitor all running services · Auto-refreshes every 30s
            {lastCheck && ` · Last: ${lastCheck.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`}
          </p>
        </div>
        <button
          onClick={checkAll}
          disabled={checking}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-medium transition-all disabled:opacity-50 hover:opacity-90"
          style={{
            background: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.1)',
            fontFamily: 'Inter, sans-serif',
          }}
        >
          <RefreshCw size={14} className={checking ? 'animate-spin' : ''} />
          Check All
        </button>
      </div>

      {/* Overall health banner */}
      <motion.div
        layout
        className="flex items-center gap-3 p-4 rounded-2xl mb-6"
        style={{
          background: bannerColor + '12',
          border: `1px solid ${bannerColor}30`,
        }}
      >
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: bannerColor + '25' }}
        >
          {allOnline
            ? <CheckCircle2 size={20} style={{ color: bannerColor }} />
            : allOffline
            ? <XCircle size={20} style={{ color: bannerColor }} />
            : <AlertCircle size={20} style={{ color: bannerColor }} />}
        </div>
        <div className="flex-1">
          <p className="font-semibold text-sm text-white" style={{ fontFamily: 'Poppins, sans-serif' }}>
            {allOnline  ? '✅ All systems operational'
             : allOffline ? '🔴 All services offline'
             : `⚠️ ${onlineCount} of ${SERVICES.length} services online`}
          </p>
          <p className="text-xs text-white/40 mt-0.5" style={{ fontFamily: 'Inter, sans-serif' }}>
            {allOnline
              ? 'Frontend, ML detection, and APIs are all running'
              : 'Start missing services using the commands below or run start.bat'}
          </p>
        </div>
        <div className="flex gap-1.5 shrink-0">
          {SERVICES.map(s => (
            <div
              key={s.id}
              className="w-2.5 h-2.5 rounded-full"
              style={{
                backgroundColor:
                  health[s.id]?.status === 'online'   ? '#34d399'
                : health[s.id]?.status === 'checking' ? '#475569'
                : '#f87171',
              }}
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

      {/* One-click start */}
      <div
        className="rounded-2xl p-5"
        style={{
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <div className="flex items-center gap-2 mb-4">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: 'rgba(255,153,51,0.15)' }}
          >
            <Zap size={16} className="text-[#FF9933]" />
          </div>
          <h3 className="font-semibold text-sm text-white" style={{ fontFamily: 'Poppins, sans-serif' }}>One-Click Startup</h3>
        </div>
        <p className="text-xs text-white/40 mb-4" style={{ fontFamily: 'Inter, sans-serif' }}>
          Run all four services simultaneously with a single command. Both files are in the project root directory.
        </p>
        <div className="space-y-3">
          <div>
            <p className="text-[10px] font-semibold text-white/30 uppercase tracking-wide mb-1.5" style={{ fontFamily: 'Inter, sans-serif' }}>Windows (double-click or run in cmd)</p>
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl" style={{ background: 'rgba(0,0,0,0.3)' }}>
              <Terminal size={13} className="text-[#FF9933] shrink-0" />
              <code className="font-mono text-sm text-white flex-1">start.bat</code>
              <button
                onClick={() => navigator.clipboard.writeText('start.bat')}
                className="text-white/30 hover:text-white text-xs transition-all"
                style={{ fontFamily: 'Inter, sans-serif' }}
              >copy</button>
            </div>
          </div>
          <div>
            <p className="text-[10px] font-semibold text-white/30 uppercase tracking-wide mb-1.5" style={{ fontFamily: 'Inter, sans-serif' }}>PowerShell</p>
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl" style={{ background: 'rgba(0,0,0,0.3)' }}>
              <Terminal size={13} className="text-[#22d3ee] shrink-0" />
              <code className="font-mono text-sm text-white flex-1">.\\start.ps1</code>
              <button
                onClick={() => navigator.clipboard.writeText('.\\start.ps1')}
                className="text-white/30 hover:text-white text-xs transition-all"
                style={{ fontFamily: 'Inter, sans-serif' }}
              >copy</button>
            </div>
          </div>
        </div>

        <div
          className="mt-4 p-3 rounded-xl"
          style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)' }}
        >
          <p className="text-xs text-blue-300" style={{ fontFamily: 'Inter, sans-serif' }}>
            💡 <strong>First time?</strong> Install dependencies first:{' '}
            <code className="font-mono px-1 rounded" style={{ background: 'rgba(59,130,246,0.15)' }}>npm install</code>
            {' '}in the root and{' '}
            <code className="font-mono px-1 rounded" style={{ background: 'rgba(59,130,246,0.15)' }}>pip install -r requirements.txt</code>
          </p>
        </div>
      </div>
    </div>
  );
}
