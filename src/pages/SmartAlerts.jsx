import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, CheckCircle2, Smartphone, MessageSquare, Mail, Zap,
  TrendingDown, AlertTriangle, Clock, CalendarX, Ticket, ArrowRight,
  Shield
} from 'lucide-react';
import CrowdBadge from '@/components/ui/CrowdBadge';
import { useLanguage } from '@/context/LanguageContext';
import { queueService } from '@/services/queueService';
import { haversineKm } from '@/utils/demoPlaces';

const ALERT_TYPES = [
  { id: 'low_crowd', icon: TrendingDown, color: '#1FA971', bg: '#D1FAE5', label: 'Low Crowd Alert', desc: 'Queue drops below 20 people', default: true },
  { id: 'best_time', icon: Clock, color: '#4F46E5', bg: '#EEF2FF', label: 'Best Time Reminder', desc: 'Morning reminder of best visit window', default: true },
  { id: 'holiday', icon: CalendarX, color: '#F5B700', bg: '#FEF3C7', label: 'Holiday Warnings', desc: 'Alerts before government holidays', default: false },
  { id: 'heavy_crowd', icon: AlertTriangle, color: '#E63946', bg: '#FEE2E2', label: 'Surge Warning', desc: 'Warn when office gets overloaded', default: false },
  { id: 'token_call', icon: Ticket, color: '#FF9933', bg: '#FFF7ED', label: 'Token Call Alert', desc: 'Notify 10 min before your turn', default: true },
  { id: 'drop_detected', icon: Zap, color: '#0B1F3A', bg: '#EFF6FF', label: 'Queue Drop Detected', desc: 'Instant alert when queue suddenly drops', default: false },
];

const CHANNELS = [
  { id: 'whatsapp', icon: MessageSquare, color: '#25D366', label: 'WhatsApp', desc: 'Rich messages with live data' },
  { id: 'sms', icon: Smartphone, color: '#4F46E5', label: 'SMS', desc: 'Works without internet' },
  { id: 'email', icon: Mail, color: '#FF9933', label: 'Email', desc: 'Daily digest reports' },
];

function AlertToggle({ type, enabled, onToggle }) {
  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all cursor-pointer ${
        enabled ? 'border-[#0B1F3A]/20 bg-white shadow-sm' : 'border-border/30 bg-white/60'
      }`}
      onClick={onToggle}
    >
      <div
        className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: enabled ? type.bg : '#F3F4F6' }}
      >
        <type.icon size={18} style={{ color: enabled ? type.color : '#9CA3AF' }} />
      </div>
      <div className="flex-1">
        <p className="font-poppins font-semibold text-sm text-foreground">{type.label}</p>
        <p className="font-inter text-xs text-muted-foreground mt-0.5">{type.desc}</p>
      </div>
      <div
        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${enabled ? 'bg-[#0B1F3A]' : 'bg-gray-200'}`}
        role="switch"
        aria-checked={enabled}
      >
        <motion.div
          animate={{ x: enabled ? 22 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm"
        />
      </div>
    </motion.div>
  );
}

function OTPVerification({ phone, onVerified, onCancel }) {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [verified, setVerified] = useState(false);

  const handleChange = (val, i) => {
    const next = [...otp];
    next[i] = val.replace(/\D/, '').slice(-1);
    setOtp(next);
    if (val && i < 5) document.getElementById(`otp-${i + 1}`)?.focus();
  };

  const handleVerify = () => {
    setVerified(true);
    setTimeout(onVerified, 1400);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-3xl p-6 card-shadow-lg border border-border/20 transition-colors">
      {!verified ? (
        <>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-card-foreground/10 flex items-center justify-center">
              <Shield size={22} className="text-foreground" />
            </div>
            <div>
              <h3 className="font-poppins font-bold text-base text-foreground">Verify Number</h3>
              <p className="font-inter text-xs text-muted-foreground">OTP sent to +91 {phone}</p>
            </div>
          </div>
          <div className="flex gap-2 justify-center mb-6">
            {otp.map((d, i) => (
              <input
                key={i}
                id={`otp-${i}`}
                type="tel"
                value={d}
                onChange={e => handleChange(e.target.value, i)}
                className="w-11 h-13 text-center rounded-xl border-2 font-poppins font-bold text-lg text-foreground outline-none focus:border-saffron transition-all bg-card-foreground/5"
                style={{ height: '52px', borderColor: d ? '#FF9933' : undefined }}
                maxLength={1}
              />
            ))}
          </div>
          <div className="flex gap-3">
            <button onClick={onCancel} className="flex-1 py-3.5 rounded-xl border border-border text-foreground font-inter text-sm hover:bg-card-foreground/5 transition-all">Cancel</button>
            <button onClick={handleVerify} className="flex-1 py-3.5 rounded-xl bg-[#0B1F3A] dark:bg-foreground text-white dark:text-[#0B1F3A] font-poppins font-semibold text-sm hover:opacity-90 transition-all">Verify OTP</button>
          </div>
        </>
      ) : (
        <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="text-center py-4">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 300 }}
            className="w-16 h-16 rounded-full bg-[#D1FAE5] dark:bg-[#1FA971]/20 flex items-center justify-center mx-auto mb-4"
          >
            <CheckCircle2 size={32} className="text-[#1FA971]" />
          </motion.div>
          <p className="font-poppins font-bold text-lg text-foreground">Alerts Activated!</p>
          <p className="font-inter text-xs text-muted-foreground mt-1">You'll receive alerts on +91 {phone}</p>
        </motion.div>
      )}
    </motion.div>
  );
}

export default function SmartAlerts() {
  const [step, setStep] = useState('offices');
  const [selectedOffices, setSelectedOffices] = useState([]);
  const [nearbyOffices, setNearbyOffices] = useState([]);
  const [officesLoading, setOfficesLoading] = useState(true);
  const [alertToggles, setAlertToggles] = useState(
    Object.fromEntries(ALERT_TYPES.map(t => [t.id, t.default]))
  );
  const [phone, setPhone] = useState('');
  const [channel, setChannel] = useState('whatsapp');
  const [showVerify, setShowVerify] = useState(false);
  const { t } = useLanguage();
  const trOr = (key, fallback) => {
    const value = t(key);
    return value === key ? fallback : value;
  };

  const toggleOffice = id =>
    setSelectedOffices(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const stepState = { offices: 0, preferences: 1, contact: 2 };
  const stepLabels = ['Offices', 'Preferences', 'Contact'];

  useEffect(() => {
    let cancelled = false;

    const getSavedLocation = () => {
      for (const key of ['locationCache', 'userCoords']) {
        try {
          const value = JSON.parse(localStorage.getItem(key) || 'null');
          if (Array.isArray(value) && Number.isFinite(Number(value[0])) && Number.isFinite(Number(value[1]))) {
            return [Number(value[0]), Number(value[1])];
          }
        } catch {}
      }
      return null;
    };

    async function loadNearbyOffices() {
      setOfficesLoading(true);
      try {
        const location = getSavedLocation();
        const offices = await queueService.getOffices();
        const sorted = offices
          .map((office) => {
            const lat = Number(office.lat ?? office.latitude);
            const lng = Number(office.lng ?? office.longitude);
            const distanceKm = location && Number.isFinite(lat) && Number.isFinite(lng)
              ? haversineKm(location[0], location[1], lat, lng)
              : null;

            return {
              ...office,
              distanceKm,
              displayDistance: distanceKm == null ? office.distance || 'Nearby' : `${distanceKm.toFixed(1)} km`,
            };
          })
          .filter((office) => office.distanceKm == null || office.distanceKm <= 25)
          .sort((a, b) => (a.distanceKm ?? Number.MAX_SAFE_INTEGER) - (b.distanceKm ?? Number.MAX_SAFE_INTEGER))
          .slice(0, 8);

        if (!cancelled) setNearbyOffices(sorted);
      } catch {
        if (!cancelled) setNearbyOffices([]);
      } finally {
        if (!cancelled) setOfficesLoading(false);
      }
    }

    loadNearbyOffices();
    return () => { cancelled = true; };
  }, []);

  const visibleOffices = useMemo(() => nearbyOffices, [nearbyOffices]);

  return (
    <div className="w-full pb-8 flex flex-col items-center min-h-screen">
      {/* Header */}
      <div className="w-full max-w-7xl md:rounded-3xl hero-gradient px-4 md:px-8 py-8 md:py-12 shadow-lg md:mx-4 lg:mx-8 mb-6 mt-4 md:mt-6 flex flex-col items-center text-center transition-colors relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-saffron/10 blur-3xl pointer-events-none" />
        <div 
          className="absolute inset-0 z-0 opacity-50 pointer-events-none"
          style={{
            backgroundImage: 'url(/map_bg.png)',
            backgroundPosition: 'right center',
            backgroundSize: 'cover',
            backgroundRepeat: 'no-repeat',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, transparent 10%, black 100%)',
            maskImage: 'linear-gradient(to right, transparent 0%, transparent 10%, black 100%)'
          }}
        />
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 max-w-2xl mx-auto">
          <div className="flex items-center justify-center gap-2 mb-2 text-white uppercase tracking-widest text-xs font-semibold">
            <Bell size={14} /> {t('landing.smartAlerts') || 'Smart Alerts'}
          </div>
          <h1 className="font-poppins font-bold text-3xl md:text-4xl text-white mb-2 tracking-tight">{t('alerts.title')}</h1>
          <p className="font-inter text-sm text-white/70">{t('alerts.desc')}</p>
        </motion.div>
      </div>
      
      <div className="w-full max-w-7xl px-4 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar */}
          <div className="lg:col-span-4 flex flex-col gap-6 sticky top-24">
            <div className="bg-card rounded-2xl p-6 card-shadow border border-border/20 transition-colors">
              <h3 className="font-poppins font-bold text-lg mb-4 text-foreground">{t('alerts.why')}</h3>
              <ul className="space-y-4">
                {[
                  { icon: Zap, title: t('alerts.why1Title'), desc: t('alerts.why1Desc') },
                  { icon: Clock, title: t('alerts.why2Title'), desc: t('alerts.why2Desc') },
                  { icon: Shield, title: t('alerts.why3Title'), desc: t('alerts.why3Desc') }
                ].map((feature, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-saffron/15 flex items-center justify-center shrink-0">
                      <feature.icon size={16} className="text-saffron" />
                    </div>
                    <div>
                      <p className="font-poppins font-semibold text-sm text-foreground">{feature.title}</p>
                      <p className="font-inter text-xs text-muted-foreground mt-0.5">{feature.desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-card rounded-2xl p-6 card-shadow border border-border/20 transition-colors">
              <div className="flex items-center gap-3 mb-2">
                <Shield size={20} className="text-[#1FA971]" />
                <h3 className="font-poppins font-bold text-sm text-foreground">{t('alerts.privacy')}</h3>
              </div>
              <p className="font-inter text-xs text-muted-foreground leading-relaxed">
                {t('alerts.privacyDesc')}
              </p>
            </div>
          </div>

          {/* Main Wizard */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Step Indicators */}
            <div className="bg-card rounded-2xl p-6 card-shadow border border-border/20 transition-colors">
              <div className="flex items-center justify-between relative px-2 md:px-8">
                <div className="absolute left-10 right-10 top-1/2 -translate-y-1/2 h-[2px] bg-border/40 -z-10" />
                {[1, 2, 3].map((stepNum, idx) => (
                  <div key={stepNum} className="flex flex-col items-center gap-2">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-poppins font-semibold text-sm transition-colors border-2 shadow-sm ${
                        step === Object.keys(stepState)[stepNum - 1]
                          ? 'bg-[#0B1F3A] dark:bg-foreground border-[#0B1F3A] dark:border-foreground text-white dark:text-[#0B1F3A]'
                          : stepNum < Object.keys(stepState).indexOf(step) + 1
                          ? 'bg-saffron border-saffron text-white'
                          : 'bg-card border-border text-muted-foreground'
                      }`}
                    >
                      {stepNum < Object.keys(stepState).indexOf(step) + 1 ? <CheckCircle2 size={18} /> : stepNum}
                    </div>
                    <span className={`text-xs font-inter font-medium hidden md:block ${step === Object.keys(stepState)[stepNum - 1] ? 'text-foreground font-semibold' : 'text-muted-foreground'}`}>
                      {stepLabels[idx]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
        <AnimatePresence mode="wait">
          {step === 'offices' && (
            <motion.div key="offices" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
              <div>
                <h2 className="font-poppins font-semibold text-foreground text-base">{t('alerts.selectOffices')}</h2>
                <p className="font-inter text-xs text-muted-foreground mt-0.5">{officesLoading ? 'Loading nearby offices from live infrastructure...' : t('alerts.selectOfficesDesc')}</p>
              </div>
              {!officesLoading && visibleOffices.length === 0 && (
                <div className="bg-card rounded-2xl p-5 border border-border/30 text-sm text-muted-foreground">
                  No nearby monitored infrastructure was found. Set your location on the map, then come back to alerts.
                </div>
              )}
              {visibleOffices.map(office => {
                const selected = selectedOffices.includes(office.id);
                return (
                  <motion.button
                    key={office.id}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => toggleOffice(office.id)}
                    className={`w-full flex items-center gap-3 p-4 rounded-2xl border-2 transition-all text-left ${
                      selected ? 'border-[#0B1F3A] dark:border-saffron bg-card shadow-sm' : 'border-border/30 bg-card/70 hover:border-[#0B1F3A]/30'
                    }`}
                  >
                    <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all ${selected ? 'border-[#0B1F3A] dark:border-saffron bg-[#0B1F3A] dark:bg-saffron' : 'border-gray-300 dark:border-gray-600 bg-card'}`}>
                      {selected && <CheckCircle2 size={13} className="text-white dark:text-[#0B1F3A]" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-poppins font-semibold text-sm text-foreground truncate">{trOr(`office.${office.name.replace(/\s+/g, '')}`, office.name)}</p>
                      <p className="font-inter text-xs text-muted-foreground">{trOr(`city.${(office.city || office.district || '').replace(/\s+/g, '')}`, office.city || office.district || 'Nearby')} • {office.displayDistance}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {office.crowdLevel ? <CrowdBadge level={office.crowdLevel} size="xs" /> : <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full uppercase">Processing</span>}
                      <span className="font-inter text-xs text-muted-foreground">{office.avgWait ?? 0}{t('map.minWait') ? ' ' + t('map.minWait') : 'm wait'}</span>
                    </div>
                  </motion.button>
                );
              })}

              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => selectedOffices.length > 0 && setStep('preferences')}
                disabled={selectedOffices.length === 0}
                className="w-full py-4 rounded-2xl bg-[#0B1F3A] text-white font-poppins font-bold text-sm disabled:opacity-30 hover:opacity-90 transition-all mt-2"
              >
                {t('alerts.continueBtn').replace('{count}', selectedOffices.length)} <ArrowRight size={15} className="inline ml-1" />
              </motion.button>
            </motion.div>
          )}

          {step === 'preferences' && (
            <motion.div key="prefs" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
              <div>
                <h2 className="font-poppins font-semibold text-foreground text-base">{t('alerts.chooseTypes')}</h2>
                <p className="font-inter text-xs text-muted-foreground mt-0.5">{t('alerts.customize')}</p>
              </div>
              {ALERT_TYPES.map(type => (
                <AlertToggle
                  key={type.id}
                  type={type}
                  enabled={alertToggles[type.id]}
                  onToggle={() => setAlertToggles(prev => ({ ...prev, [type.id]: !prev[type.id] }))}
                />
              ))}
              <div className="flex gap-3 pt-2">
                <button onClick={() => setStep('offices')} className="flex-1 py-3.5 rounded-2xl border border-border text-foreground font-inter text-sm hover:bg-card-foreground/5 transition-all">{t('alerts.back')}</button>
                <button onClick={() => setStep('contact')} className="flex-1 py-3.5 rounded-2xl bg-[#0B1F3A] dark:bg-foreground text-white dark:text-[#0B1F3A] font-poppins font-semibold text-sm hover:opacity-90 transition-all">{t('alerts.next')}</button>
              </div>
            </motion.div>
          )}

          {step === 'contact' && !showVerify && (
            <motion.div key="contact" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
              <div>
                <h2 className="font-poppins font-semibold text-foreground text-base">{t('alerts.reachYou')}</h2>
                <p className="font-inter text-xs text-muted-foreground mt-0.5">{t('alerts.reachYouDesc')}</p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {CHANNELS.map(ch => (
                  <motion.button
                    key={ch.id}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setChannel(ch.id)}
                    className={`p-3.5 rounded-2xl border-2 text-center transition-all ${channel === ch.id ? 'border-[#0B1F3A] dark:border-saffron bg-card shadow-sm' : 'border-border/30 bg-card/70'}`}
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2"
                      style={{ backgroundColor: channel === ch.id ? ch.color + '20' : '#F3F4F6' }}
                    >
                      <ch.icon size={18} style={{ color: channel === ch.id ? ch.color : '#9CA3AF' }} />
                    </div>
                    <p className="font-poppins font-semibold text-xs">{ch.label}</p>
                    <p className="font-inter text-[10px] text-muted-foreground mt-0.5 leading-tight">{ch.desc}</p>
                  </motion.button>
                ))}
              </div>

              <div className="bg-card rounded-2xl p-4 card-shadow border border-border/20 transition-colors">
                <p className="font-poppins font-semibold text-sm mb-3 text-foreground">{t('alerts.mobileNumber')}</p>
                <div className="flex gap-2">
                  <div className="px-3 py-3 rounded-xl bg-card-foreground/5 border border-border font-inter text-sm text-muted-foreground shrink-0">+91</div>
                  <input
                    type="tel"
                    placeholder="10-digit number"
                    value={phone}
                    onChange={e => setPhone(e.target.value.replace(/\D/, '').slice(0, 10))}
                    className="flex-1 px-4 py-3 rounded-xl bg-card-foreground/5 border border-border font-inter text-sm text-foreground outline-none focus:border-[#0B1F3A] dark:focus:border-saffron transition-all"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setStep('preferences')} className="flex-1 py-3.5 rounded-2xl border border-border text-foreground font-inter text-sm hover:bg-card-foreground/5 transition-all">{t('alerts.back')}</button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => phone.length === 10 && setShowVerify(true)}
                  disabled={phone.length !== 10}
                  className="flex-1 py-3.5 rounded-2xl bg-saffron text-[#0B1F3A] font-poppins font-bold text-sm disabled:opacity-30 saffron-glow hover:opacity-95 transition-all"
                >
                  {t('alerts.sendOtp')}
                </motion.button>
              </div>
            </motion.div>
          )}

          {step === 'contact' && showVerify && (
            <motion.div key="verify" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="pt-2">
              <OTPVerification phone={phone} onVerified={() => setStep('done')} onCancel={() => setShowVerify(false)} />
            </motion.div>
          )}

          {step === 'done' && (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-10">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 280 }}
                className="w-20 h-20 rounded-full bg-[#D1FAE5] flex items-center justify-center mx-auto mb-5"
              >
                <Bell size={34} className="text-[#1FA971]" />
              </motion.div>
              <h2 className="font-poppins font-bold text-2xl text-foreground mb-1">{t('alerts.allSet')}</h2>
              <p className="font-inter text-sm text-muted-foreground mb-6">{t('alerts.tracking')} {selectedOffices.length} {t('alerts.office')}</p>

              <div className="bg-card rounded-2xl p-4 card-shadow border border-border/20 mb-6 text-left space-y-2.5 transition-colors">
                {Object.entries(alertToggles).filter(([, v]) => v).map(([k]) => {
                  const type = ALERT_TYPES.find(t => t.id === k);
                  return type ? (
                    <div key={k} className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: type.bg }}>
                        <type.icon size={13} style={{ color: type.color }} />
                      </div>
                      <p className="font-inter text-sm text-foreground">{type.label}</p>
                    </div>
                  ) : null;
                })}
              </div>

              <button
                onClick={() => { setStep('offices'); setSelectedOffices([]); setPhone(''); setShowVerify(false); }}
                className="px-8 py-3.5 rounded-2xl bg-[#0B1F3A] text-white font-poppins font-semibold text-sm hover:opacity-90 transition-all"
              >
                {t('alerts.setMore')}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
