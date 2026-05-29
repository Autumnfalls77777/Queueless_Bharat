import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, BarChart2,
  ChevronLeft, ChevronRight, Ticket, LogOut,
  Building2, Server, MessageSquare
} from 'lucide-react';

const NAV_ITEMS = [
  { path: '/admin',            label: 'Dashboard',        icon: LayoutDashboard },
  { path: '/admin/queue',      label: 'Queue Management', icon: Ticket          },
  { path: '/admin/analytics',  label: 'Analytics',        icon: BarChart2       },
  { path: '/admin/offices',    label: 'Office & Cameras', icon: Building2       },
  { path: '/admin/services',   label: 'Services',         icon: Server          },
  { path: '/admin/tickets',    label: 'Tickets',          icon: MessageSquare   },
];

export default function AdminSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 248 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="h-screen bg-[#080F1E] border-r border-white/[0.06] flex flex-col shrink-0 relative overflow-visible"
      aria-label="Admin navigation"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/[0.06] overflow-hidden">
        <div className="w-9 h-9 rounded-xl bg-[#FF9933] flex items-center justify-center shrink-0" style={{ boxShadow: '0 0 20px rgba(255,153,51,0.35)' }}>
          <span className="text-base font-bold text-[#0B1F3A]" style={{ fontFamily: 'Poppins, sans-serif' }}>Q</span>
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              className="overflow-hidden whitespace-nowrap"
            >
              <p className="font-bold text-white text-sm leading-tight" style={{ fontFamily: 'Poppins, sans-serif' }}>Queue-less</p>
              <p className="text-[10px] text-[#FF9933] font-semibold tracking-widest uppercase" style={{ fontFamily: 'Inter, sans-serif' }}>Bharat Admin</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 py-4 px-2.5 space-y-0.5 overflow-y-auto overflow-x-hidden" role="navigation">
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
          const isActive = location.pathname === path ||
            (path !== '/admin' && location.pathname.startsWith(path));
          return (
            <Link
              key={path}
              to={path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group focus:outline-none focus:ring-2 focus:ring-[#FF9933]/50 ${
                isActive
                  ? 'bg-[#FF9933]/15 text-[#FF9933]'
                  : 'text-white/50 hover:bg-white/5 hover:text-white/90'
              }`}
              aria-current={isActive ? 'page' : undefined}
              aria-label={label}
            >
              <Icon size={18} className="shrink-0 flex-none" aria-hidden="true" />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-sm font-medium whitespace-nowrap overflow-hidden"
                    style={{ fontFamily: 'Inter, sans-serif' }}
                  >
                    {label}
                  </motion.span>
                )}
              </AnimatePresence>
              {isActive && !collapsed && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#FF9933] flex-none" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="p-2.5 border-t border-white/[0.06] overflow-hidden">
        <button
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-all duration-150 focus:outline-none"
          aria-label="Logout"
        >
          <LogOut size={18} className="shrink-0 flex-none" aria-hidden="true" />
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-sm font-medium whitespace-nowrap"
                style={{ fontFamily: 'Inter, sans-serif' }}
              >
                Logout
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      {/* Collapse Toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute top-[22px] -right-3 w-6 h-6 rounded-full bg-[#0F1A2E] border border-white/10 flex items-center justify-center shadow-md hover:bg-[#1a2740] transition-colors z-50 focus:outline-none"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight size={11} className="text-white/60" /> : <ChevronLeft size={11} className="text-white/60" />}
      </button>
    </motion.aside>
  );
}
