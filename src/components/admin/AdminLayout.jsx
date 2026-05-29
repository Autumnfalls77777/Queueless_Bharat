import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import AdminSidebar from './AdminSidebar';

export default function AdminLayout() {
  const location = useLocation();

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#06101E' }}>
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto overflow-x-hidden" style={{ background: '#06101E' }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="min-h-full"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
