import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, MapPin, BarChart2, Bell, User } from 'lucide-react';

const TABS = [
  { path: '/', label: 'Home', icon: Home },
  { path: '/map', label: 'Map', icon: MapPin },
  { path: '/analytics', label: 'Insights', icon: BarChart2 },
  { path: '/alerts', label: 'Alerts', icon: Bell },
  { path: '/profile', label: 'Profile', icon: User },
];

export default function BottomTabBar() {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50" role="navigation">
      <div
        className="border-t border-white/8 px-2 pb-safe"
        style={{ background: 'rgba(11, 31, 58, 0.96)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}
      >
        <div className="flex items-center justify-around py-2">
          {TABS.map(({ path, label, icon: TabIcon }) => {
            const isActive = location.pathname === path;
            return (
              <Link
                key={path}
                to={path}
                className="flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all focus:outline-none"
                aria-label={label}
                aria-current={isActive ? 'page' : undefined}
              >
                <div className="relative flex items-center justify-center w-8 h-8">
                  {isActive && (
                    <motion.div
                      layoutId="tab-pill"
                      className="absolute inset-0 rounded-xl"
                      style={{ backgroundColor: 'rgba(255,153,51,0.18)' }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  <TabIcon
                    size={20}
                    className={`relative z-10 transition-all ${isActive ? 'text-saffron' : 'text-white/35'}`}
                    strokeWidth={isActive ? 2.2 : 1.8}
                  />
                  {/* Active dot */}
                  {isActive && (
                    <motion.div
                      layoutId="tab-dot"
                      className="absolute -bottom-0.5 w-1 h-1 rounded-full bg-saffron"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                </div>
                <span className={`text-[10px] font-inter font-medium transition-colors leading-none ${isActive ? 'text-saffron' : 'text-white/30'}`}>
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}