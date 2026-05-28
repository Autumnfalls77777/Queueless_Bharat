import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, BarChart2,
  ChevronLeft, ChevronRight, Ticket, Megaphone, LogOut,
  Building2, Server
} from 'lucide-react';

const NAV_ITEMS = [
  { path: '/admin',            label: 'Dashboard',        icon: LayoutDashboard },
  { path: '/admin/queue',      label: 'Queue Management', icon: Ticket          },
  { path: '/admin/analytics',  label: 'Analytics',        icon: BarChart2       },
  { path: '/admin/offices',    label: 'Office & Cameras', icon: Building2       },
  { path: '/admin/services',   label: 'Services',         icon: Server          },
];

export default function AdminSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 240 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="h-screen bg-[#0B1F3A] flex flex-col shrink-0 relative overflow-hidden"
      aria-label="Admin navigation"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
        <div className="w-9 h-9 rounded-xl bg-saffron flex items-center justify-center shrink-0 saffron-glow">
          <span className="text-lg font-poppins font-bold text-[#0B1F3A]">Q</span>
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              className="overflow-hidden"
            >
              <p className="font-poppins font-bold text-white text-sm leading-tight">Queue-less</p>
              <p className="font-inter text-[10px] text-saffron font-medium">BHARAT Admin</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 py-4 px-2 space-y-0.5 overflow-y-auto" role="navigation">
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
          const isActive = location.pathname === path ||
            (path !== '/admin' && location.pathname.startsWith(path));
          return (
            <Link
              key={path}
              to={path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group focus:outline-none focus:ring-2 focus:ring-saffron ${
                isActive
                  ? 'bg-saffron/20 text-saffron'
                  : 'text-white/60 hover:bg-white/5 hover:text-white'
              }`}
              aria-current={isActive ? 'page' : undefined}
              aria-label={label}
            >
              <Icon size={20} className="shrink-0" aria-hidden="true" />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="font-inter text-sm font-medium whitespace-nowrap text-current"
                  >
                    {label}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="p-2 border-t border-white/10 space-y-1">
        <button
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-all focus:outline-none"
          aria-label="Logout"
        >
          <LogOut size={18} className="shrink-0" aria-hidden="true" />
          {!collapsed && <span className="font-inter text-sm">Logout</span>}
        </button>
      </div>

      {/* Collapse Toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute top-5 -right-3 w-6 h-6 rounded-full bg-white border border-gray-200 flex items-center justify-center shadow-sm hover:bg-gray-50 transition-colors z-10 focus:outline-none focus:ring-2 focus:ring-saffron"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </motion.aside>
  );
}