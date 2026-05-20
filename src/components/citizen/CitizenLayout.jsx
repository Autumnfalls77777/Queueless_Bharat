import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import BottomTabBar from './BottomTabBar';

const NO_PADDING_ROUTES = ['/map'];
const FULL_WIDTH_ROUTES = ['/auth'];

export default function CitizenLayout() {
  const location = useLocation();
  const noPadding = NO_PADDING_ROUTES.includes(location.pathname);
  const isFullWidth = FULL_WIDTH_ROUTES.includes(location.pathname);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background relative w-full overflow-x-hidden md:overflow-x-visible flex flex-col">
      <BottomTabBar />
      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className={`flex-1 w-full ${isFullWidth ? '' : 'max-w-7xl mx-auto px-4 md:px-8'} ${noPadding ? '' : 'pb-24 md:pb-8 md:pt-24'}`}
        >
          <Outlet />
        </motion.main>
      </AnimatePresence>
    </div>
  );
}