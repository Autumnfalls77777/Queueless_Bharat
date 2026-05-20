import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import BottomTabBar from './BottomTabBar';

const NO_PADDING_ROUTES = ['/map'];
// All other routes get pb-24 to clear the bottom nav

export default function CitizenLayout() {
  const location = useLocation();
  const noPadding = NO_PADDING_ROUTES.includes(location.pathname);

  return (
    <div className="min-h-screen bg-background relative w-full">
      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className={noPadding ? '' : 'pb-24'}
        >
          <Outlet />
        </motion.main>
      </AnimatePresence>
      <BottomTabBar />
    </div>
  );
}