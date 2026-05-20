import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, CreditCard, Chrome, ScanFace, ArrowLeft } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function CitizenAuth() {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ aadhaar: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { t } = useLanguage();

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    // TODO: Backend engineer - Implement authentication API call here. Do not store credentials locally yet.
    // console.log('Submitting auth data:', formData);
    
    // Simulating API call
    setTimeout(() => {
      setLoading(false);
      navigate('/profile');
    }, 800);
  };

  return (
    <div className="h-screen w-full bg-background flex flex-col md:flex-row relative pb-4 md:pb-0 overflow-hidden">
      {/* Left side banner */}
      <div className="hidden md:flex flex-col justify-between w-1/3 p-8 text-white relative border-r border-border/20 overflow-hidden">
        <img src="/india_map.png" alt="India Map" className="absolute inset-0 w-full h-full object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B1F3A]/70 via-transparent to-[#0B1F3A]/90 pointer-events-none" />
        <div className="relative z-10">
          <h1 className="font-poppins font-bold text-3xl mb-2 tracking-tight">Queue-less <span className="text-saffron">BHARAT</span></h1>
          <p className="font-inter text-sm text-white/90">{t('auth.title')}</p>
        </div>
        <div className="space-y-4 relative z-10 mb-6">
          <div className="bg-[#0B1F3A]/60 p-4 rounded-2xl backdrop-blur-md border border-white/10 shadow-lg">
            <h3 className="font-poppins font-semibold text-saffron mb-1">Smart Alerts</h3>
            <p className="font-inter text-xs text-white/90">Get notified when it's your turn in the queue.</p>
          </div>
          <div className="bg-[#0B1F3A]/60 p-4 rounded-2xl backdrop-blur-md border border-white/10 shadow-lg">
            <h3 className="font-poppins font-semibold text-saffron mb-1">Live Crowd Tracking</h3>
            <p className="font-inter text-xs text-white/90">Check real-time crowds before you visit the office.</p>
          </div>
        </div>
      </div>

      {/* Auth Form */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 relative h-full overflow-y-auto">
        <button 
          onClick={() => navigate('/profile')} 
          className="absolute top-6 left-6 w-10 h-10 rounded-full flex items-center justify-center bg-gray-100 hover:bg-gray-200 transition-colors"
        >
          <ArrowLeft size={18} className="text-[#0B1F3A]" />
        </button>

        <div className="w-full max-w-md my-auto pb-10">
          <div className="text-center mb-6">
            <h2 className="font-poppins font-bold text-2xl text-foreground mb-1.5">{isLogin ? t('profile.signIn') : t('profile.signUp')}</h2>
            <p className="font-inter text-sm text-muted-foreground">{t('auth.desc')}</p>
          </div>

          <div className="flex gap-3 mb-5">
            <button className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-border/60 hover:bg-gray-50 transition-colors">
              <Chrome size={18} className="text-red-500" />
              <span className="font-inter text-sm font-medium text-foreground">{t('auth.google')}</span>
            </button>
            <button className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-border/60 hover:bg-gray-50 transition-colors">
              <ScanFace size={18} className="text-[#0B1F3A]" />
              <span className="font-inter text-sm font-medium text-foreground">{t('auth.digilocker')}</span>
            </button>
          </div>

          <div className="flex items-center gap-4 mb-5">
            <div className="flex-1 h-px bg-border/40" />
            <span className="font-inter text-xs text-muted-foreground uppercase">{t('auth.or')}</span>
            <div className="flex-1 h-px bg-border/40" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block font-inter text-xs font-medium text-foreground mb-1">{t('auth.aadhaar')}</label>
              <div className="relative">
                <CreditCard size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input 
                  type="text"
                  required
                  value={formData.aadhaar}
                  onChange={e => setFormData({...formData, aadhaar: e.target.value})}
                  className="w-full pl-11 pr-4 py-3 bg-card border border-border/50 rounded-xl font-inter text-sm outline-none focus:border-saffron focus:ring-1 focus:ring-saffron transition-all"
                  placeholder="0000 0000 0000"
                />
              </div>
            </div>

            <div>
              <label className="block font-inter text-xs font-medium text-foreground mb-1">{t('auth.emailOrUsername')}</label>
              <div className="relative">
                <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input 
                  type="text"
                  required
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  className="w-full pl-11 pr-4 py-3 bg-card border border-border/50 rounded-xl font-inter text-sm outline-none focus:border-saffron focus:ring-1 focus:ring-saffron transition-all"
                  placeholder="Enter email or username"
                />
              </div>
            </div>

            <div>
              <label className="block font-inter text-xs font-medium text-foreground mb-1">{t('auth.password')}</label>
              <div className="relative">
                <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input 
                  type="password"
                  required
                  value={formData.password}
                  onChange={e => setFormData({...formData, password: e.target.value})}
                  className="w-full pl-11 pr-4 py-3 bg-card border border-border/50 rounded-xl font-inter text-sm outline-none focus:border-saffron focus:ring-1 focus:ring-saffron transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.98 }}
              disabled={loading}
              type="submit"
              className="w-full py-3.5 mt-2 bg-[#0B1F3A] text-white rounded-xl font-poppins font-semibold text-sm shadow-md hover:bg-[#0f2a4a] transition-colors disabled:opacity-70"
            >
              {loading ? '...' : t('auth.continue')}
            </motion.button>
          </form>

          <p className="text-center font-inter text-sm text-muted-foreground mt-5">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button onClick={() => setIsLogin(!isLogin)} className="text-saffron font-semibold hover:underline">
              {isLogin ? t('profile.signUp') : t('profile.signIn')}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
