import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, MapPin, BarChart2, Bell, User } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

const TABS = [
  { path: '/', labelKey: 'nav.home', icon: Home },
  { path: '/map', labelKey: 'nav.map', icon: MapPin },
  { path: '/analytics', labelKey: 'nav.insights', icon: BarChart2 },
  { path: '/alerts', labelKey: 'nav.alerts', icon: Bell },
  { path: '/profile', labelKey: 'nav.profile', icon: User },
];

export default function BottomTabBar() {
  const location = useLocation();
  const { t, language, changeLanguage } = useLanguage();

  return (
    <nav className="fixed bottom-0 md:bottom-auto md:top-0 left-0 w-full z-50 transition-all" role="navigation">
      <div
        className="md:hidden border-t border-white/8 px-2 pb-safe shadow-2xl sm:rounded-t-3xl sm:border-x sm:border-white/10"
        style={{ background: 'rgba(11, 31, 58, 0.96)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}
      >
        {/* MOBILE NAVIGATION */}
        <div className="flex items-center justify-around py-3 sm:px-6">
          {TABS.map(({ path, labelKey, icon: TabIcon }) => {
            const isActive = location.pathname === path;
            const label = t(labelKey);
            return (
              <Link
                key={path}
                to={path}
                className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all focus:outline-none hover:bg-white/5 ${isActive ? 'text-[#1FA971]' : 'text-white/70'}`}
                aria-label={label}
                aria-current={isActive ? 'page' : undefined}
              >
                <div className="relative flex items-center justify-center w-8 h-8">
                  {isActive && (
                    <motion.div
                      layoutId="tab-pill"
                      className="absolute inset-0 rounded-xl"
                      style={{ backgroundColor: 'rgba(31, 169, 113, 0.18)' }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  <TabIcon
                    size={20}
                    className={`relative z-10 transition-all ${isActive ? 'text-saffron' : 'text-white/35'}`}
                    strokeWidth={isActive ? 2.2 : 1.8}
                  />
                  {isActive && (
                    <motion.div
                      layoutId="tab-dot"
                      className="absolute -bottom-1 w-1 h-1 rounded-full bg-saffron"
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

      {/* DESKTOP NAVIGATION */}
      <div className="hidden md:block w-full bg-[#0B1F3A] dark:bg-gray-800 border-b border-border/20 shadow-sm transition-colors" style={{ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}>
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 focus:outline-none">
            <img src="/bharat_hindi.png" alt="भारत" className="h-10 object-contain" style={{ mixBlendMode: 'screen' }} />
          </Link>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center bg-white/5 rounded-lg p-1 mr-2 border border-white/10">
              <button 
                onClick={() => changeLanguage('en')}
                className={`px-2.5 py-1 text-xs font-inter font-medium rounded cursor-pointer transition-colors ${language === 'en' ? 'bg-white/20 text-white' : 'text-white/50 hover:text-white'}`}
              >EN</button>
              <button 
                onClick={() => changeLanguage('hi')}
                className={`px-2.5 py-1 text-xs font-inter font-medium rounded cursor-pointer transition-colors ${language === 'hi' ? 'bg-white/20 text-white' : 'text-white/50 hover:text-white'}`}
              >HI</button>
            </div>
            
            {TABS.map(({ path, labelKey, icon: TabIcon }) => {
              const isActive = location.pathname === path;
              const label = t(labelKey);
              return (
                <Link
                  key={path}
                  to={path}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all focus:outline-none ${isActive ? 'bg-white/10 text-[#1FA971]' : 'text-white/70 hover:bg-white/5 hover:text-white'}`}
                  aria-label={label}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <TabIcon size={16} color={isActive ? '#1FA971' : 'currentColor'} strokeWidth={isActive ? 2.5 : 2} />
                  <span className={`text-sm font-inter font-medium transition-colors ${isActive ? 'text-white' : ''}`}>
                    {label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}