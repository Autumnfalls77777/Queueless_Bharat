import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, CreditCard, Chrome, ScanFace, ArrowLeft, AlertTriangle } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/lib/AuthContext';

const BG_EXTENSIONS = ['.mp4', '.png', '.gif', '.jpg', '.jpeg', '.webp'];

const checkMedia = (src, isVideo) => new Promise((resolve) => {
  if (isVideo) {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => resolve(true);
    video.onerror = () => resolve(false);
    video.src = src;
  } else {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = src;
  }
});

export default function CitizenAuth() {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ aadhaar: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [validSrc, setValidSrc] = useState(null);
  const [isVideo, setIsVideo] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    const findMedia = async () => {
      const checks = BG_EXTENSIONS.map(async (ext) => {
        const isMp4 = ext === '.mp4';
        const src = `/india_map_new${ext}`;
        const isValid = await checkMedia(src, isMp4);
        return isValid ? { src, isMp4, ext } : null;
      });
      
      const results = await Promise.all(checks);
      
      for (const ext of BG_EXTENSIONS) {
        const match = results.find(r => r && r.ext === ext);
        if (match) {
          if (isMounted) {
            setValidSrc(match.src);
            setIsVideo(match.isMp4);
          }
          break;
        }
      }
    };
    findMedia();
    return () => { isMounted = false; };
  }, []);

  // Ensure video is always muted (guards against any programmatic unmute)
  useEffect(() => {
    if (isVideo && videoRef.current) {
      videoRef.current.muted = true;
      videoRef.current.play().catch(e => console.log('Autoplay prevented:', e));
    }
  }, [isVideo, validSrc]);

  const navigate = useNavigate();
  const { t } = useLanguage();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    // Aadhaar is optional; validate only when the user provides it.
    const cleanAadhaar = formData.aadhaar.replace(/\s+/g, '');
    if (cleanAadhaar && !/^\d{12}$/.test(cleanAadhaar)) {
      setErrorMsg('Aadhaar number must be exactly 12 numeric digits.');
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    // Password validation: minimum 6 chars
    if (formData.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters for citizen registration.');
      return;
    }

    setLoading(true);
    if (isLogin) {
      const result = await login(formData.email, formData.password);
      setLoading(false);
      if (result.success) {
        navigate('/profile');
      } else {
        setErrorMsg(result.error || 'Authentication failed. Please verify your credentials.');
      }
      return;
    }

    setTimeout(() => {
      setLoading(false);
      navigate('/profile');
    }, 800);
  };

  return (
    <div className="min-h-[calc(100vh-10rem)] w-full bg-background flex flex-col md:flex-row relative overflow-hidden mb-12">
      {/* Left side banner */}
      <div className="hidden md:flex flex-col justify-between w-[55%] lg:w-[60%] p-10 text-white relative border-r border-border/20 overflow-hidden rounded-r-[2.5rem] shadow-2xl z-10">
        {validSrc && isVideo ? (
          <video
            ref={videoRef}
            key={validSrc}
            src={validSrc}
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : validSrc ? (
          <img
            key={validSrc}
            src={validSrc}
            alt="India Map"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B1F3A]/60 via-[#0B1F3A]/20 to-[#0B1F3A]/85 pointer-events-none" />
        <div className="relative z-10">
          <h1 className="font-poppins font-bold text-3xl mb-2 tracking-tight">Queue-less <span className="text-saffron">BHARAT</span></h1>
          <p className="font-inter text-sm text-white/90">{t('auth.title')}</p>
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

        <div className="w-full max-w-lg py-8 px-4">
          <div className="text-center mb-8">
            <h2 className="font-poppins font-bold text-3xl text-foreground mb-2">{isLogin ? t('profile.signIn') : t('profile.signUp')}</h2>
            <p className="font-inter text-base text-muted-foreground">{t('auth.desc')}</p>
          </div>

          <div className="flex gap-4 mb-6">
            <button className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl border border-border/60 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
              <Chrome size={20} className="text-red-500" />
              <span className="font-inter text-base font-medium text-foreground">{t('auth.google')}</span>
            </button>
            <button className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl border border-border/60 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
              <ScanFace size={20} className="text-[#0B1F3A] dark:text-white" />
              <span className="font-inter text-base font-medium text-foreground">{t('auth.digilocker')}</span>
            </button>
          </div>

          <div className="flex items-center gap-4 mb-5">
            <div className="flex-1 h-px bg-border/40" />
            <span className="font-inter text-xs text-muted-foreground uppercase">{t('auth.or')}</span>
            <div className="flex-1 h-px bg-border/40" />
          </div>

          <AnimatePresence>
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="mb-5 p-4 rounded-2xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-red-800 dark:text-red-400 text-xs flex items-start gap-2.5 font-inter text-left shadow-sm"
              >
                <AlertTriangle size={16} className="text-red-500 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold text-red-900 dark:text-red-300">Identity Audit Failed</p>
                  <p className="mt-0.5 text-red-700 dark:text-red-400/90">{errorMsg}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-inter text-sm font-medium text-foreground mb-1.5">{t('auth.aadhaar')} <span className="text-muted-foreground font-normal">(optional)</span></label>
              <div className="relative">
                <CreditCard size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input 
                  type="text"
                  value={formData.aadhaar}
                  onChange={e => setFormData({...formData, aadhaar: e.target.value})}
                  className="w-full pl-12 pr-4 py-3.5 bg-card border border-border/50 rounded-xl font-inter text-base outline-none focus:border-saffron focus:ring-1 focus:ring-saffron transition-all"
                  placeholder="0000 0000 0000"
                />
              </div>
            </div>

            <div>
              <label className="block font-inter text-sm font-medium text-foreground mb-1.5">{t('auth.emailOrUsername')}</label>
              <div className="relative">
                <Mail size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input 
                  type="text"
                  required
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  className="w-full pl-12 pr-4 py-3.5 bg-card border border-border/50 rounded-xl font-inter text-base outline-none focus:border-saffron focus:ring-1 focus:ring-saffron transition-all"
                  placeholder="Enter email or username"
                />
              </div>
            </div>

            <div>
              <label className="block font-inter text-sm font-medium text-foreground mb-1.5">{t('auth.password')}</label>
              <div className="relative">
                <Lock size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input 
                  type="password"
                  required
                  value={formData.password}
                  onChange={e => setFormData({...formData, password: e.target.value})}
                  className="w-full pl-12 pr-4 py-3.5 bg-card border border-border/50 rounded-xl font-inter text-base outline-none focus:border-saffron focus:ring-1 focus:ring-saffron transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.98 }}
              disabled={loading}
              type="submit"
              className="w-full py-4 mt-4 bg-primary text-primary-foreground rounded-xl font-poppins font-semibold text-base shadow-lg hover:opacity-90 transition-opacity disabled:opacity-70"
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
