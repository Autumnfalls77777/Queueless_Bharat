import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BrainCircuit, ShieldAlert, Activity, TrendingUp,
  Map as MapIcon, Zap, AlertTriangle, Crosshair, MapPin, CheckCircle
} from 'lucide-react';
import { useMLBackend } from '@/hooks/useMLBackend';
import { queueService } from '@/services/queueService';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

// ── Shared AI Glow Card ────────────────────────────────────────────────────────
function AICard({ children, className = '' }) {
  return (
    <div className={`bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl relative overflow-hidden group ${className}`}>
      {/* Dynamic neural glow effect */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/0 via-transparent to-blue-500/0 group-hover:from-purple-500/10 group-hover:to-blue-500/10 transition-all duration-700 pointer-events-none" />
      <div className="absolute -inset-[100%] bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjA1KSIvPjwvc3ZnPg==')] opacity-50 group-hover:animate-[spin_60s_linear_infinite] pointer-events-none" />
      <div className="relative z-10 p-6 h-full flex flex-col">
        {children}
      </div>
    </div>
  );
}

// ── Heatmap Component ─────────────────────────────
function HeatmapOverlay({ predictions, heatmapData }) {
  const [activeLayer, setActiveLayer] = useState('congestion');

  return (
    <AICard className="col-span-1 lg:col-span-2 min-h-[400px] flex flex-col p-0">
      <div className="p-6 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-poppins font-bold text-xl text-white flex items-center gap-2">
            <MapIcon className="text-purple-400" /> Geospatial Intelligence
          </h3>
          <p className="font-inter text-xs text-white/50">Live thermal mapping of crowd densities and risk zones</p>
        </div>
        <div className="flex bg-black/40 p-1 rounded-xl border border-white/5">
          {['congestion', 'risk', 'incidents'].map(layer => (
            <button
              key={layer}
              onClick={() => setActiveLayer(layer)}
              className={`px-4 py-1.5 rounded-lg font-inter text-xs font-semibold capitalize transition-all ${
                activeLayer === layer ? 'bg-purple-500/20 text-purple-400' : 'text-white/40 hover:text-white/70'
              }`}
            >
              {layer}
            </button>
          ))}
        </div>
      </div>
      
      <div className="flex-1 relative z-0">
        <MapContainer 
          center={[28.6139, 77.2090]} 
          zoom={12} 
          style={{ width: '100%', height: '100%', minHeight: '350px' }}
          zoomControl={false}
          scrollWheelZoom={false}
          dragging={false}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution="&copy; OpenStreetMap contributors &copy; CARTO"
          />
          {activeLayer === 'risk' && predictions.topDangerZones.map((zone, i) => (
            <CircleMarker
              key={zone.id}
              center={[zone.lat, zone.lng]}
              radius={zone.riskScore / 2}
              pathOptions={{ 
                color: '#ef4444', 
                fillColor: '#ef4444', 
                fillOpacity: 0.5,
                weight: 0
              }}
            >
              <Popup className="custom-popup">
                <div className="bg-[#0f2040] text-white p-2 rounded-lg font-inter border border-white/10">
                  <p className="font-bold text-sm mb-1">{zone.location}</p>
                  <p className="text-xs text-red-400">Risk Score: {zone.riskScore}%</p>
                  <p className="text-[10px] text-white/50">{zone.reason}</p>
                </div>
              </Popup>
            </CircleMarker>
          ))}
          {activeLayer === 'congestion' && heatmapData.map((pt, i) => (
            <CircleMarker
              key={i}
              center={[pt[0], pt[1]]}
              radius={pt[2] * 40}
              pathOptions={{ 
                color: '#a855f7', 
                fillColor: '#a855f7', 
                fillOpacity: pt[2] * 0.8,
                weight: 0
              }}
            />
          ))}
        </MapContainer>
        <div className="absolute top-4 right-4 z-[400] bg-black/60 backdrop-blur-md px-3 py-2 rounded-xl border border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-inter font-bold text-[10px] text-emerald-400 uppercase tracking-widest">Live Feed Active</span>
          </div>
        </div>
      </div>
    </AICard>
  );
}

// ── AI Risk Progress Circle ───────────────────────────────────────────────────
function RiskCircle({ percentage, label, color }) {
  const circumference = 2 * Math.PI * 38;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center relative group">
      <svg className="w-24 h-24 transform -rotate-90">
        <circle cx="48" cy="48" r="38" stroke="currentColor" strokeWidth="6" fill="transparent" className="text-white/5" />
        <motion.circle
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          cx="48" cy="48" r="38"
          stroke="currentColor" strokeWidth="6" fill="transparent"
          strokeDasharray={circumference}
          className={color}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center flex-col">
        <span className="font-poppins font-bold text-xl text-white">{percentage}%</span>
      </div>
      <p className="mt-3 font-inter font-medium text-[11px] text-white/50 uppercase tracking-wider text-center group-hover:text-white transition-colors">{label}</p>
    </div>
  );
}

export default function AdminAnalytics() {
  const { predictions, incidents, insights, heatmapData } = useMLBackend();

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto min-h-screen space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center border border-purple-500/30 shadow-[0_0_15px_rgba(168,85,247,0.3)]">
              <BrainCircuit className="text-purple-400" size={20} />
            </div>
            <h1 className="font-poppins font-bold text-3xl text-white tracking-tight">AI Neural Analytics</h1>
          </motion.div>
          <p className="font-inter text-sm text-white/60">Predictive risk modeling, automated incident detection, and strategic insights</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Risk Prediction Dashboard */}
        <AICard className="col-span-1">
          <h3 className="font-poppins font-bold text-xl text-white flex items-center gap-2 mb-6">
            <Crosshair className="text-red-400" /> Predictive Risk Engine
          </h3>
          
          <div className="grid grid-cols-2 gap-4 mb-8">
            <RiskCircle percentage={predictions.overallRisk} label="Overall Risk" color="text-red-500" />
            <RiskCircle percentage={predictions.crowdSurgeProb} label="Surge Probability" color="text-saffron" />
            <RiskCircle percentage={predictions.trafficRisk} label="Traffic Load" color="text-blue-500" />
            <RiskCircle percentage={predictions.emergencyProb} label="Emergency Risk" color="text-purple-500" />
          </div>

          <div className="mt-auto">
            <p className="font-inter text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Top Danger Zones</p>
            <div className="space-y-3">
              {predictions.topDangerZones.map(zone => (
                <div key={zone.id} className="bg-black/20 rounded-xl p-3 border border-white/5 flex items-center justify-between">
                  <div>
                    <p className="font-poppins text-sm font-semibold text-white">{zone.location}</p>
                    <p className="font-inter text-[10px] text-white/50 mt-0.5">{zone.reason} • AI Conf: {zone.confidence}%</p>
                  </div>
                  <div className="bg-red-500/10 text-red-400 font-poppins font-bold text-sm px-2 py-1 rounded-lg border border-red-500/20">
                    {zone.riskScore}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </AICard>

        {/* Heatmap Map */}
        <HeatmapOverlay predictions={predictions} heatmapData={heatmapData} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Intelligent Incident Detection */}
        <AICard>
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-poppins font-bold text-xl text-white flex items-center gap-2">
              <ShieldAlert className="text-amber-400" /> Smart Incident Detection
            </h3>
            <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" /> Scanning
            </span>
          </div>

          <div className="space-y-4">
            {incidents.map((inc, i) => (
              <motion.div 
                key={inc.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className={`p-4 rounded-2xl border ${
                  inc.severity === 'critical' ? 'bg-red-500/10 border-red-500/20' :
                  inc.severity === 'warning' ? 'bg-amber-500/10 border-amber-500/20' :
                  'bg-blue-500/10 border-blue-500/20'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {inc.severity === 'critical' ? <AlertTriangle size={16} className="text-red-400" /> :
                     inc.severity === 'warning' ? <Zap size={16} className="text-amber-400" /> :
                     <Activity size={16} className="text-blue-400" />}
                    <span className={`font-poppins font-bold text-sm ${
                      inc.severity === 'critical' ? 'text-red-400' :
                      inc.severity === 'warning' ? 'text-amber-400' :
                      'text-blue-400'
                    } uppercase tracking-wider`}>
                      {inc.type}
                    </span>
                  </div>
                  <span className="font-inter text-[10px] text-white/40">{inc.time}</span>
                </div>
                
                <p className="font-poppins font-semibold text-white mb-1">{inc.location}</p>
                <p className="font-inter text-sm text-white/70 mb-3">{inc.description}</p>
                
                {inc.status === 'pending' && (
                  <div className="flex gap-2 mb-3">
                    <button onClick={async () => {
                      await queueService.updateIncidentStatus(inc.id, { status: 'escalated' });
                    }} className="text-[10px] uppercase font-bold tracking-wider px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 text-white transition-colors">
                      Acknowledge
                    </button>
                    <button onClick={async () => {
                      await queueService.updateIncidentStatus(inc.id, { status: 'resolved' });
                    }} className="text-[10px] uppercase font-bold tracking-wider px-3 py-1.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 transition-colors">
                      Resolve
                    </button>
                  </div>
                )}
                
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-1.5 bg-black/40 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }} 
                      animate={{ width: `${inc.confidence}%` }} 
                      className={`h-full rounded-full ${
                        inc.severity === 'critical' ? 'bg-red-400' :
                        inc.severity === 'warning' ? 'bg-amber-400' : 'bg-blue-400'
                      }`} 
                    />
                  </div>
                  <span className="font-inter font-medium text-[10px] text-white/50">AI Confidence {inc.confidence}%</span>
                </div>
              </motion.div>
            ))}
          </div>
        </AICard>

        {/* Smart Governance Insights */}
        <AICard>
          <h3 className="font-poppins font-bold text-xl text-white flex items-center gap-2 mb-6">
            <TrendingUp className="text-emerald-400" /> System Efficacy Insights
          </h3>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 flex flex-col justify-center items-center text-center">
              <p className="font-poppins font-bold text-3xl text-emerald-400">{insights.queueReduction}%</p>
              <p className="font-inter text-[10px] uppercase tracking-wider text-emerald-400/70 mt-1">Global Queue Reduction</p>
            </div>
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-4 flex flex-col justify-center items-center text-center">
              <p className="font-poppins font-bold text-3xl text-blue-400">{insights.monitoringEfficiency}%</p>
              <p className="font-inter text-[10px] uppercase tracking-wider text-blue-400/70 mt-1">AI Monitoring Efficiency</p>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <p className="font-inter text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Load Distribution Priority</p>
              <div className="space-y-2">
                {insights.busiestOffices.map((office, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="font-inter text-white/80">{office.name}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full bg-saffron rounded-full" style={{ width: `${office.load}%` }} />
                      </div>
                      <span className="font-poppins font-semibold text-white w-8 text-right">{office.load}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="font-inter text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Regional Risk Analysis</p>
              <div className="grid grid-cols-3 gap-3">
                {insights.regionalRisks.map((region, i) => (
                  <div key={i} className="bg-white/5 border border-white/5 rounded-xl p-3 text-center">
                    <p className="font-inter text-[11px] text-white/60 mb-1">{region.region}</p>
                    <p className={`font-poppins font-bold text-sm ${
                      region.risk === 'High' ? 'text-red-400' :
                      region.risk === 'Moderate' ? 'text-saffron' : 'text-emerald-400'
                    }`}>{region.risk}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </AICard>
      </div>
    </div>
  );
}