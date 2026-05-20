import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, CheckCircle2, Smartphone, MessageSquare, Mail, Zap,
  TrendingDown, AlertTriangle, Clock, CalendarX, Ticket, ArrowRight,
  Shield, ChevronRight, Users
} from 'lucide-react';
import { OFFICES } from '@/data/mockOffices';
import CrowdBadge from '@/components/ui/CrowdBadge';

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
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-3xl p-6 card-shadow-lg border border-border/20">
      {!verified ? (
        <>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-[#0B1F3A]/10 flex items-center justify-center">
              <Shield size={22} className="text-[#0B1F3A]" />
            </div>
            <div>
              <h3 className="font-poppins font-bold text-base">Verify Number</h3>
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
                className="w-11 h-13 text-center rounded-xl border-2 font-poppins font-bold text-lg outline-none focus:border-saffron transition-all bg-[#F8FAFC]"
                style={{ height: '52px', borderColor: d ? '#FF9933' : undefined }}
                maxLength={1}
              />
            ))}
          </div>
          <div className="flex gap-3">
            <button onClick={onCancel} className="flex-1 py-3.5 rounded-xl border border-border text-foreground font-inter text-sm hover:bg-gray-50 transition-all">Cancel</button>
            <button onClick={handleVerify} className="flex-1 py-3.5 rounded-xl bg-[#0B1F3A] text-white font-poppins font-semibold text-sm hover:opacity-90 transition-all">Verify OTP</button>
          </div>
        </>
      ) : (
        <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="text-center py-4">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 300 }}
            className="w-16 h-16 rounded-full bg-[#D1FAE5] flex items-center justify-center mx-auto mb-4"
          >
            <CheckCircle2 size={32} className="text-[#1FA971]" />
          </motion.div>
          <p className="font-poppins font-bold text-lg">Alerts Activated!</p>
          <p className="font-inter text-xs text-muted-foreground mt-1">You'll receive alerts on +91 {phone}</p>
        </motion.div>
      )}
    </motion.div>
  );
}

export default function SmartAlerts() {
  const [step, setStep] = useState('offices');
  const [selectedOffices, setSelectedOffices] = useState([]);
  const [alertToggles, setAlertToggles] = useState(
    Object.fromEntries(ALERT_TYPES.map(t => [t.id, t.default]))
  );
  const [phone, setPhone] = useState('');
  const [channel, setChannel] = useState('whatsapp');
  const [showVerify, setShowVerify] = useState(false);

  const toggleOffice = id =>
    setSelectedOffices(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const steps = ['offices', 'preferences', 'contact'];
  const stepIdx = steps.indexOf(step);
  const stepLabels = ['Offices', 'Alert Types', 'Contact'];

  return (
    <div className="bg-[#F0F4F8] min-h-screen">
      {/* Header */}
      <div className="hero-gradient px-5 pt-12 pb-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-saffron/8 blur-3xl pointer-events-none" />
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-2 mb-1">
            <Bell size={13} className="text-saffron" />
            <span className="font-inter text-xs text-white/50 uppercase tracking-widest">Smart Alerts</span>
          </div>
          <h1 className="font-poppins font-bold text-white text-2xl">Stay Ahead of Queues</h1>
          <p className="font-inter text-white/50 text-xs mt-1">AI-powered personalized notifications</p>
        </motion.div>

        {/* Step progress */}
        <div className="mt-5 space-y-2">
          <div className="flex gap-2">
            {steps.map((s, i) => (
              <div key={s} className={`h-1 flex-1 rounded-full transition-all duration-500 ${i <= stepIdx ? 'bg-saffron' : 'bg-white/15'}`} />
            ))}
          </div>
          <div className="flex justify-between">
            {stepLabels.map((l, i) => (
              <span key={l} className={`font-inter text-[10px] transition-colors ${i <= stepIdx ? 'text-saffron/80' : 'text-white/25'}`}>{l}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="px-4 pt-4 pb-8 space-y-4">
        <AnimatePresence mode="wait">
          {step === 'offices' && (
            <motion.div key="offices" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
              <div>
                <h2 className="font-poppins font-semibold text-foreground text-base">Which offices to track?</h2>
                <p className="font-inter text-xs text-muted-foreground mt-0.5">Select your frequently visited offices</p>
              </div>
              {OFFICES.map(office => {
                const selected = selectedOffices.includes(office.id);
                return (
                  <motion.button
                    key={office.id}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => toggleOffice(office.id)}
                    className={`w-full flex items-center gap-3 p-4 rounded-2xl border-2 transition-all text-left ${
                      selected ? 'border-[#0B1F3A] bg-white shadow-sm' : 'border-border/30 bg-white/70 hover:border-[#0B1F3A]/30'
                    }`}
                  >
                    <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all ${selected ? 'border-[#0B1F3A] bg-[#0B1F3A]' : 'border-gray-300 bg-white'}`}>
                      {selected && <CheckCircle2 size={13} className="text-white" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-poppins font-semibold text-sm text-foreground truncate">{office.name}</p>
                      <p className="font-inter text-xs text-muted-foreground">{office.city} • {office.distance}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <CrowdBadge level={office.crowdLevel} size="xs" />
                      <span className="font-inter text-xs text-muted-foreground">{office.avgWait}m wait</span>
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
                Continue — {selectedOffices.length} selected <ArrowRight size={15} className="inline ml-1" />
              </motion.button>
            </motion.div>
          )}

          {step === 'preferences' && (
            <motion.div key="prefs" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
              <div>
                <h2 className="font-poppins font-semibold text-foreground text-base">Choose alert types</h2>
                <p className="font-inter text-xs text-muted-foreground mt-0.5">Customize what notifies you</p>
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
                <button onClick={() => setStep('offices')} className="flex-1 py-3.5 rounded-2xl border border-border font-inter text-sm hover:bg-gray-50 transition-all">Back</button>
                <button onClick={() => setStep('contact')} className="flex-1 py-3.5 rounded-2xl bg-[#0B1F3A] text-white font-poppins font-semibold text-sm hover:opacity-90 transition-all">Next</button>
              </div>
            </motion.div>
          )}

          {step === 'contact' && !showVerify && (
            <motion.div key="contact" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
              <div>
                <h2 className="font-poppins font-semibold text-foreground text-base">How should we reach you?</h2>
                <p className="font-inter text-xs text-muted-foreground mt-0.5">Choose your preferred notification channel</p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {CHANNELS.map(ch => (
                  <motion.button
                    key={ch.id}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setChannel(ch.id)}
                    className={`p-3.5 rounded-2xl border-2 text-center transition-all ${channel === ch.id ? 'border-[#0B1F3A] bg-white shadow-sm' : 'border-border/30 bg-white/70'}`}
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

              <div className="bg-white rounded-2xl p-4 card-shadow border border-border/20">
                <p className="font-poppins font-semibold text-sm mb-3">Your Mobile Number</p>
                <div className="flex gap-2">
                  <div className="px-3 py-3 rounded-xl bg-[#F8FAFC] border border-border font-inter text-sm text-muted-foreground shrink-0">+91</div>
                  <input
                    type="tel"
                    placeholder="10-digit number"
                    value={phone}
                    onChange={e => setPhone(e.target.value.replace(/\D/, '').slice(0, 10))}
                    className="flex-1 px-4 py-3 rounded-xl bg-[#F8FAFC] border border-border font-inter text-sm outline-none focus:border-[#0B1F3A] transition-all"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setStep('preferences')} className="flex-1 py-3.5 rounded-2xl border border-border font-inter text-sm hover:bg-gray-50 transition-all">Back</button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => phone.length === 10 && setShowVerify(true)}
                  disabled={phone.length !== 10}
                  className="flex-1 py-3.5 rounded-2xl bg-saffron text-[#0B1F3A] font-poppins font-bold text-sm disabled:opacity-30 saffron-glow hover:opacity-95 transition-all"
                >
                  Send OTP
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
              <h2 className="font-poppins font-bold text-2xl text-foreground mb-1">You're all set!</h2>
              <p className="font-inter text-sm text-muted-foreground mb-6">Tracking {selectedOffices.length} office{selectedOffices.length > 1 ? 's' : ''} for you</p>

              <div className="bg-white rounded-2xl p-4 card-shadow border border-border/20 mb-6 text-left space-y-2.5">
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
                Set More Alerts
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}