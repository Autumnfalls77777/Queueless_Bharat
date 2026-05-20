import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  User, Bell, MapPin, Clock, Bookmark, Shield, ChevronRight,
  Moon, Sun, LogIn, Settings, Star, Ticket, TrendingUp,
  HelpCircle, Info, ArrowRight, CheckCircle2, Zap
} from 'lucide-react';
import { OFFICES } from '@/data/mockOffices';
import CrowdBadge from '@/components/ui/CrowdBadge';

const SAVED_OFFICES = OFFICES.slice(0, 3);

const RECENT_TOKENS = [
  { id: 'TK-2201', office: 'Aadhaar Seva Kendra', service: 'Address Update', date: 'Today', status: 'completed' },
  { id: 'TK-1984', office: 'SBI Main Branch', service: 'Loan Inquiry', date: 'Yesterday', status: 'completed' },
  { id: 'TK-1742', office: 'Passport Seva Kendra', service: 'Renewal', date: 'May 15', status: 'completed' },
];

const MENU_ITEMS = [
  { icon: Bell, label: 'Notification Preferences', path: '/alerts', color: '#FF9933' },
  { icon: Shield, label: 'Privacy & Security', path: '#', color: '#4F46E5' },
  { icon: HelpCircle, label: 'Help & Support', path: '#', color: '#1FA971' },
  { icon: Info, label: 'About Queue-less BHARAT', path: '#', color: '#0B1F3A' },
];

function StatBadge({ value, label, color }) {
  return (
    <div className="flex-1 text-center">
      <p className="font-poppins font-bold text-xl" style={{ color }}>{value}</p>
      <p className="font-inter text-xs text-muted-foreground mt-0.5">{label}</p>
    </div>
  );
}

export default function Profile() {
  const [darkMode, setDarkMode] = useState(false);
  const [isGuest] = useState(true);

  return (
    <div className="bg-[#F0F4F8] min-h-screen">
      {/* Header */}
      <div className="hero-gradient px-5 pt-12 pb-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-saffron/10 blur-3xl pointer-events-none" />

        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-16 h-16 rounded-2xl bg-saffron/20 border-2 border-saffron/40 flex items-center justify-center">
                  <User size={28} className="text-saffron" />
                </div>
                {isGuest && (
                  <div className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-full bg-white text-[9px] font-poppins font-semibold text-[#0B1F3A]">
                    Guest
                  </div>
                )}
              </div>
              <div>
                <h2 className="font-poppins font-bold text-white text-lg">Guest User</h2>
                <p className="font-inter text-white/50 text-xs mt-0.5">Login to personalize</p>
              </div>
            </div>
            <button className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center border border-white/10">
              <Settings size={16} className="text-white/60" />
            </button>
          </div>

          {/* Stats row */}
          <div className="mt-5 bg-white/8 rounded-2xl p-4 border border-white/8 flex items-center divide-x divide-white/10">
            <StatBadge value="3" label="Saved Offices" color="#FF9933" />
            <StatBadge value="8" label="Tokens Booked" color="#1FA971" />
            <StatBadge value="2h" label="Time Saved" color="#60A5FA" />
          </div>
        </motion.div>
      </div>

      <div className="px-4 -mt-4 space-y-4 pb-8">
        {/* Login CTA for guest */}
        {isGuest && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl p-4 card-shadow border border-saffron/20"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-saffron/15 flex items-center justify-center shrink-0">
                <Zap size={18} className="text-saffron" />
              </div>
              <div className="flex-1">
                <p className="font-poppins font-semibold text-sm text-foreground">Unlock Full Experience</p>
                <p className="font-inter text-xs text-muted-foreground mt-0.5 leading-relaxed">
                  Login to save offices, get personalized alerts & track token history
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button className="py-3 rounded-xl bg-[#0B1F3A] text-white font-poppins font-semibold text-sm hover:opacity-90 transition-all flex items-center justify-center gap-1.5">
                <LogIn size={14} />
                Sign In
              </button>
              <button className="py-3 rounded-xl border-2 border-saffron text-[#0B1F3A] font-poppins font-semibold text-sm hover:bg-saffron/10 transition-all">
                Sign Up
              </button>
            </div>
            <button className="w-full mt-2 py-2 text-center font-inter text-xs text-muted-foreground hover:text-foreground transition-colors">
              Continue as Guest →
            </button>
          </motion.div>
        )}

        {/* Saved Offices */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl card-shadow border border-border/20"
        >
          <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-border/20">
            <div className="flex items-center gap-2">
              <Bookmark size={15} className="text-[#4F46E5]" />
              <span className="font-poppins font-semibold text-sm">Saved Offices</span>
            </div>
            <Link to="/map" className="text-xs font-inter text-saffron">View all</Link>
          </div>
          {SAVED_OFFICES.map((office, i) => (
            <Link key={office.id} to={`/office/${office.id}`}>
              <div className={`flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors ${i < SAVED_OFFICES.length - 1 ? 'border-b border-border/20' : ''}`}>
                <div className="w-9 h-9 rounded-xl bg-[#F0F4F8] flex items-center justify-center text-base shrink-0">
                  {['🪪', '🏦', '🚂'][i]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-inter font-medium text-sm text-foreground truncate">{office.name}</p>
                  <p className="font-inter text-xs text-muted-foreground">{office.city} • {office.distance}</p>
                </div>
                <CrowdBadge level={office.crowdLevel} size="xs" />
              </div>
            </Link>
          ))}
        </motion.div>

        {/* Recent Tokens */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-white rounded-2xl card-shadow border border-border/20"
        >
          <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-border/20">
            <div className="flex items-center gap-2">
              <Ticket size={15} className="text-[#FF9933]" />
              <span className="font-poppins font-semibold text-sm">Recent Tokens</span>
            </div>
          </div>
          {RECENT_TOKENS.map((token, i) => (
            <div key={token.id} className={`flex items-center gap-3 px-4 py-3 ${i < RECENT_TOKENS.length - 1 ? 'border-b border-border/20' : ''}`}>
              <div className="w-9 h-9 rounded-xl bg-[#D1FAE5] flex items-center justify-center shrink-0">
                <CheckCircle2 size={16} className="text-[#1FA971]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-inter font-medium text-sm text-foreground truncate">{token.office}</p>
                <p className="font-inter text-xs text-muted-foreground">{token.service} • {token.date}</p>
              </div>
              <span className="font-inter text-xs text-muted-foreground shrink-0">{token.id}</span>
            </div>
          ))}
        </motion.div>

        {/* Preferences */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl card-shadow border border-border/20"
        >
          <div className="px-4 pt-4 pb-3 border-b border-border/20">
            <span className="font-poppins font-semibold text-sm">Preferences</span>
          </div>
          {/* Dark mode toggle */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-border/20">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#0B1F3A]/8 flex items-center justify-center">
                {darkMode ? <Moon size={15} className="text-[#0B1F3A]" /> : <Sun size={15} className="text-[#FF9933]" />}
              </div>
              <p className="font-inter text-sm text-foreground">Dark Mode</p>
            </div>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`relative w-11 h-6 rounded-full transition-colors ${darkMode ? 'bg-[#0B1F3A]' : 'bg-gray-200'}`}
            >
              <motion.div
                animate={{ x: darkMode ? 22 : 2 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm"
              />
            </button>
          </div>

          {/* Menu items */}
          {MENU_ITEMS.map((item, i) => (
            <Link key={item.label} to={item.path}>
              <div className={`flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 transition-colors ${i < MENU_ITEMS.length - 1 ? 'border-b border-border/20' : ''}`}>
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: item.color + '15' }}>
                  <item.icon size={15} style={{ color: item.color }} />
                </div>
                <p className="flex-1 font-inter text-sm text-foreground">{item.label}</p>
                <ChevronRight size={14} className="text-muted-foreground" />
              </div>
            </Link>
          ))}
        </motion.div>

        {/* Admin link */}
        <Link to="/admin">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="flex items-center gap-3 p-4 bg-[#0B1F3A] rounded-2xl card-shadow"
          >
            <div className="w-10 h-10 rounded-xl bg-saffron/15 flex items-center justify-center">
              <TrendingUp size={18} className="text-saffron" />
            </div>
            <div className="flex-1">
              <p className="font-poppins font-semibold text-sm text-white">Admin Dashboard</p>
              <p className="font-inter text-xs text-white/40">Office management & analytics</p>
            </div>
            <ArrowRight size={15} className="text-saffron" />
          </motion.div>
        </Link>

        <p className="text-center font-inter text-xs text-muted-foreground py-2">
          Queue-less BHARAT v1.0 · Digital India Initiative
        </p>
      </div>
    </div>
  );
}