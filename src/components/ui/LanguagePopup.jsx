import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';

export default function LanguagePopup() {
  const { showLanguagePopup, changeLanguage } = useLanguage();

  return (
    <AnimatePresence>
      {showLanguagePopup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B1F3A]/60 backdrop-blur-sm p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-3xl p-6 md:p-8 shadow-2xl max-w-sm w-full border border-border/20 text-center"
          >
            <div className="mb-6">
              <h2 className="font-poppins font-bold text-xl text-foreground mb-1">Which language do you prefer?</h2>
              <h2 className="font-poppins font-bold text-xl text-foreground text-[#FF9933]">आप कौन सी भाषा पसंद करते हैं?</h2>
            </div>
            
            <div className="flex flex-col gap-3">
              <button
                onClick={() => changeLanguage('hi')}
                className="w-full py-3.5 rounded-2xl bg-white border-2 border-[#FF9933]/30 hover:border-[#FF9933] hover:bg-[#FF9933]/5 text-[#0B1F3A] font-poppins font-semibold text-lg transition-all focus:outline-none"
              >
                हिंदी (Hindi)
              </button>
              <button
                onClick={() => changeLanguage('en')}
                className="w-full py-3.5 rounded-2xl bg-white border-2 border-border/50 hover:border-[#0B1F3A] hover:bg-[#0B1F3A]/5 text-[#0B1F3A] font-poppins font-semibold text-lg transition-all focus:outline-none"
              >
                English
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
