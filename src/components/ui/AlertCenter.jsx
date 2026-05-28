import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X, ShieldAlert, MapPin, Zap } from 'lucide-react';
import { queueService } from '@/services/queueService';

export default function AlertCenter() {
  const [alerts, setAlerts] = useState([]);
  const [visibleAlerts, setVisibleAlerts] = useState([]);

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const liveAlerts = await queueService.getEmergencyBroadcasts();
        
        // Find new critical alerts to show
        const newCritical = liveAlerts.filter(a => a.priority === 'critical' && a.active);
        
        setAlerts(newCritical);
        
        // Show only the latest one if there are multiple, or cycle through them
        if (newCritical.length > 0) {
          setVisibleAlerts([newCritical[0]]);
        } else {
          setVisibleAlerts([]);
        }
      } catch (err) {
        console.error('Failed to fetch live alerts:', err);
      }
    };

    fetchAlerts();
    const interval = setInterval(fetchAlerts, 5000);
    return () => clearInterval(interval);
  }, []);

  const dismissAlert = (id) => {
    setVisibleAlerts(prev => prev.filter(a => a.id !== id));
  };

  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[999] w-full max-w-lg px-4 pointer-events-none">
      <AnimatePresence>
        {visibleAlerts.map(alert => (
          <motion.div
            key={alert.id}
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="bg-red-500/90 backdrop-blur-xl border-2 border-red-400 p-4 rounded-2xl shadow-[0_0_40px_rgba(239,68,68,0.4)] pointer-events-auto overflow-hidden relative"
          >
            {/* Animated background pulses */}
            <div className="absolute inset-0 bg-red-400/20 animate-pulse pointer-events-none" />
            <div className="absolute -inset-[100%] bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjI1KSIvPjwvc3ZnPg==')] opacity-30 animate-[spin_60s_linear_infinite] pointer-events-none" />

            <div className="relative z-10 flex gap-4 items-start">
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0 animate-bounce shadow-inner">
                <AlertTriangle className="text-white" size={24} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded-md bg-white/20 text-white font-poppins font-bold text-[10px] uppercase tracking-widest flex items-center gap-1">
                    <Zap size={10} /> Critical Emergency
                  </span>
                </div>
                <h3 className="font-poppins font-bold text-lg text-white leading-tight mb-1">{alert.title}</h3>
                <p className="font-inter text-sm text-white/90 mb-2">{alert.message}</p>
                <p className="font-inter text-xs text-white/70 flex items-center gap-1 font-semibold uppercase tracking-wider">
                  <MapPin size={12} /> {alert.region}
                </p>
              </div>
              <button 
                onClick={() => dismissAlert(alert.id)}
                className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center hover:bg-black/40 transition-colors text-white/80 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
