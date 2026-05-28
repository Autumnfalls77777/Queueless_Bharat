import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, WifiOff, VideoOff, ShieldAlert, RefreshCw, Home } from 'lucide-react';

export default function OperationalState({
  status = 'error', // 'error' | 'offline' | 'unavailable' | 'access_restricted' | 'camera_disconnected'
  code = '500',
  title = 'System Error',
  description = 'An unexpected operational failure occurred.',
  adminNote = null,
  adminTitle = 'Operator Notice',
  actionLabel = null,
  onAction = null,
  actionIcon = null,
  inline = false, // true to render as a smaller block, false for full-screen page
  theme = 'light' // 'light' | 'dark'
}) {
  const isDark = theme === 'dark';

  // State-specific default icons
  const getIcon = () => {
    if (actionIcon) return actionIcon;
    switch (status) {
      case 'offline':
        return <WifiOff className={isDark ? 'text-blue-400' : 'text-blue-500'} size={18} />;
      case 'camera_disconnected':
        return <VideoOff className={isDark ? 'text-amber-400' : 'text-amber-500'} size={18} />;
      case 'access_restricted':
        return <ShieldAlert className={isDark ? 'text-red-400' : 'text-red-500'} size={18} />;
      default:
        return <AlertTriangle className={isDark ? 'text-red-400' : 'text-red-500'} size={18} />;
    }
  };

  const containerClasses = inline
    ? `w-full h-full min-h-[300px] flex items-center justify-center p-6 rounded-3xl border transition-all ${
        isDark
          ? 'bg-black/40 backdrop-blur-md border-white/10 text-white'
          : 'bg-slate-50/70 border-slate-200 text-slate-800'
      }`
    : `min-h-screen flex items-center justify-center p-6 transition-all ${
        isDark ? 'bg-[#071020] text-white' : 'bg-slate-50 text-slate-800'
      }`;

  const codeClasses = isDark
    ? 'text-5xl md:text-7xl font-light text-white/20 tracking-wider'
    : 'text-5xl md:text-7xl font-light text-slate-300';

  const lineClasses = `h-0.5 w-16 mx-auto ${isDark ? 'bg-white/10' : 'bg-slate-200'}`;

  const titleClasses = `font-poppins font-medium ${inline ? 'text-lg' : 'text-2xl'} ${
    isDark ? 'text-white' : 'text-slate-800'
  }`;

  const descClasses = `font-inter ${inline ? 'text-xs' : 'text-sm'} ${
    isDark ? 'text-white/60' : 'text-slate-600'
  } leading-relaxed max-w-md mx-auto`;

  const noteClasses = `mt-6 p-4 rounded-xl border text-left ${
    isDark ? 'bg-white/5 border-white/10' : 'bg-slate-100 border-slate-200'
  }`;

  const noteTitleClasses = `text-xs font-semibold ${isDark ? 'text-white/80' : 'text-slate-700'}`;
  const noteDescClasses = `text-xs mt-1 ${isDark ? 'text-white/50' : 'text-slate-600'} leading-relaxed`;

  const buttonClasses = `inline-flex items-center px-4 py-2 text-xs font-medium rounded-lg border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 ${
    isDark
      ? 'bg-white/5 hover:bg-white/10 text-white/90 border-white/10 hover:border-white/20 focus:ring-white/30'
      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 focus:ring-slate-400'
  }`;

  return (
    <div className={containerClasses}>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="max-w-md w-full text-center space-y-5"
      >
        {/* Error Code / Visual Standard */}
        <div className="space-y-2">
          <h1 className={codeClasses}>{code}</h1>
          <div className={lineClasses}></div>
        </div>

        {/* Main Message */}
        <div className="space-y-2">
          <h2 className={titleClasses}>{title}</h2>
          <p className={descClasses}>{description}</p>
        </div>

        {/* Admin Note / Operator instructions */}
        {adminNote && (
          <div className={noteClasses}>
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-5 h-5 rounded-full bg-orange-500/10 flex items-center justify-center mt-0.5 border border-orange-500/20">
                <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></div>
              </div>
              <div className="space-y-0.5">
                <p className={noteTitleClasses}>{adminTitle}</p>
                <p className={noteDescClasses}>{adminNote}</p>
              </div>
            </div>
          </div>
        )}

        {/* Action Button */}
        {actionLabel && onAction && (
          <div className="pt-2">
            <button onClick={onAction} className={buttonClasses}>
              <span className="mr-2 shrink-0">{getIcon()}</span>
              {actionLabel}
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
