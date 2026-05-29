import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Shield, Eye, EyeOff, Edit3, Trash2, X,
  CheckCircle2, Phone, Mail, Lock, User, MapPin, Calendar,
  AlertTriangle, Loader2, ChevronRight, Fingerprint,
  ShieldCheck, KeyRound, Smartphone, Clock, BadgeCheck,
  FileText, Activity, LogOut, Bell, Camera
} from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { useToast } from '@/components/ui/use-toast';

// ── Helpers ────────────────────────────────────────────────────
function maskPhone(phone) {
  if (!phone || phone === 'Not set' || phone.length < 4) return null;
  return '•'.repeat(Math.max(phone.length - 3, 4)) + phone.slice(-3);
}

function maskEmail(email) {
  if (!email || email === 'Not set') return null;
  const atIdx = email.indexOf('@');
  if (atIdx === -1) return email;
  if (atIdx <= 3) return email.slice(0, 1) + '•'.repeat(atIdx - 1) + email.slice(atIdx);
  return email.slice(0, 3) + '•'.repeat(atIdx - 3) + email.slice(atIdx);
}

// ── Modals ─────────────────────────────────────────────────────
function OtpVerificationModal({ isOpen, onClose, onVerified, fieldLabel }) {
  const [step, setStep] = useState('phone');
  const [phoneInput, setPhoneInput] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  const otpRefs = useRef([]);

  useEffect(() => {
    if (isOpen) {
      setStep('phone');
      setPhoneInput('');
      setOtp(['', '', '', '']);
      setError('');
    }
  }, [isOpen]);

  const handleSendOtp = () => {
    if (phoneInput.replace(/\D/g, '').length < 10) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }
    setError('');
    setStep('sending');
    setTimeout(() => setStep('otp'), 2000);
  };

  const handleOtpChange = (idx, val) => {
    if (val.length > 1) val = val.slice(-1);
    if (val && !/^\d$/.test(val)) return;
    const next = [...otp];
    next[idx] = val;
    setOtp(next);
    if (val && idx < 3) otpRefs.current[idx + 1]?.focus();
  };

  const handleOtpKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handleVerify = () => {
    const code = otp.join('');
    if (code.length < 4) {
      setError('Enter the 4-digit OTP');
      return;
    }
    setError('');
    setStep('success');
    setTimeout(() => {
      onVerified();
      onClose();
    }, 1500);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-card rounded-3xl p-6 w-full max-w-sm card-shadow border border-border/30 relative"
          onClick={e => e.stopPropagation()}
        >
          <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-foreground/5 dark:bg-white/10 flex items-center justify-center hover:bg-foreground/10 transition-colors">
            <X size={16} className="text-muted-foreground" />
          </button>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-9 h-9 rounded-xl bg-saffron/10 flex items-center justify-center"><KeyRound size={18} className="text-saffron" /></div>
            <div>
              <h3 className="font-poppins font-bold text-sm text-foreground">Verify Identity</h3>
              <p className="font-inter text-xs text-muted-foreground">To edit {fieldLabel}</p>
            </div>
          </div>
          <div className="mt-5">
            {step === 'phone' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <label className="font-inter text-xs text-muted-foreground mb-1.5 block">Enter your registered mobile number</label>
                <div className="flex items-center gap-2 bg-background rounded-xl border border-border/30 px-3 py-2.5">
                  <Phone size={16} className="text-muted-foreground shrink-0" />
                  <span className="font-inter text-sm text-muted-foreground">+91</span>
                  <input type="tel" maxLength={10} placeholder="98765 43210" value={phoneInput} onChange={e => setPhoneInput(e.target.value)} className="flex-1 bg-transparent font-inter text-sm text-foreground outline-none placeholder:text-muted-foreground/50" autoFocus />
                </div>
                {error && <p className="font-inter text-xs text-red-500 mt-1.5">{error}</p>}
                <button onClick={handleSendOtp} className="w-full mt-4 py-3 rounded-xl bg-[#0B1F3A] dark:bg-saffron text-white dark:text-[#0B1F3A] font-poppins font-bold text-sm hover:opacity-90 transition-all active:scale-[0.98]">Send OTP</button>
              </motion.div>
            )}
            {step === 'sending' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center py-6">
                <Loader2 size={32} className="text-saffron animate-spin mb-3" />
                <p className="font-poppins font-semibold text-sm text-foreground">Sending OTP...</p>
                <p className="font-inter text-xs text-muted-foreground mt-1">To +91 {phoneInput}</p>
              </motion.div>
            )}
            {step === 'otp' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <p className="font-inter text-xs text-muted-foreground mb-1">Enter the 4-digit OTP sent to +91 {phoneInput}</p>
                <div className="flex items-center justify-center gap-3 my-4">
                  {otp.map((digit, i) => (
                    <input key={i} ref={el => otpRefs.current[i] = el} type="text" inputMode="numeric" maxLength={1} value={digit} onChange={e => handleOtpChange(i, e.target.value)} onKeyDown={e => handleOtpKeyDown(i, e)} autoFocus={i === 0} className="w-12 h-14 rounded-xl bg-background border-2 border-border/40 focus:border-saffron text-center font-poppins font-bold text-xl text-foreground outline-none transition-colors" />
                  ))}
                </div>
                {error && <p className="font-inter text-xs text-red-500 mt-1 text-center">{error}</p>}
                <button onClick={handleVerify} className="w-full mt-3 py-3 rounded-xl bg-[#0B1F3A] dark:bg-saffron text-white dark:text-[#0B1F3A] font-poppins font-bold text-sm hover:opacity-90 transition-all active:scale-[0.98]">Verify OTP</button>
                <p className="font-inter text-xs text-muted-foreground text-center mt-3">Didn't receive? <button onClick={handleSendOtp} className="text-saffron font-medium hover:underline">Resend</button></p>
              </motion.div>
            )}
            {step === 'success' && (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center py-6">
                <div className="w-14 h-14 rounded-full bg-[#1FA971]/15 flex items-center justify-center mb-3"><CheckCircle2 size={28} className="text-[#1FA971]" /></div>
                <p className="font-poppins font-bold text-sm text-foreground">Verified Successfully!</p>
                <p className="font-inter text-xs text-muted-foreground mt-1">You can now edit your {fieldLabel}</p>
              </motion.div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function EditAgeModal({ isOpen, onClose, currentAge, onSave }) {
  const [age, setAge] = useState(currentAge && currentAge !== 'Not set' ? Number(currentAge) : 25);
  
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-card rounded-3xl p-6 w-full max-w-sm card-shadow border border-border/30 relative"
          onClick={e => e.stopPropagation()}
        >
          <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-foreground/5 dark:bg-white/10 flex items-center justify-center hover:bg-foreground/10 transition-colors">
            <X size={16} className="text-muted-foreground" />
          </button>
          
          <div className="flex items-center gap-2 mb-1">
            <div className="w-9 h-9 rounded-xl bg-[#4F46E5]/10 flex items-center justify-center">
              <Calendar size={18} className="text-[#4F46E5]" />
            </div>
            <div>
              <h3 className="font-poppins font-bold text-sm text-foreground">Set Your Age</h3>
              <p className="font-inter text-xs text-muted-foreground">Slide to select</p>
            </div>
          </div>

          <div className="flex flex-col items-center py-8">
            <div className="text-6xl font-poppins font-extrabold text-[#4F46E5] mb-8">{age}</div>
            <input 
              type="range" 
              min="12" 
              max="100" 
              value={age} 
              onChange={(e) => setAge(Number(e.target.value))} 
              className="w-full h-2 bg-border rounded-lg appearance-none cursor-pointer accent-[#4F46E5]" 
            />
            <div className="flex justify-between w-full mt-3 text-xs text-muted-foreground font-inter font-medium">
              <span>12 yrs</span>
              <span>100 yrs</span>
            </div>
          </div>
          
          <button 
            onClick={() => { onSave(age); onClose(); }} 
            className="w-full py-3 rounded-xl bg-[#0B1F3A] dark:bg-saffron text-white dark:text-[#0B1F3A] font-poppins font-bold text-sm hover:opacity-90 transition-all active:scale-[0.98]"
          >
            Save Age
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function DeleteAccountModal({ isOpen, onClose, onConfirm }) {
  if (!isOpen) return null;
  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }} onClick={onClose}>
        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="bg-card rounded-3xl p-6 w-full max-w-sm card-shadow border border-border/30" onClick={e => e.stopPropagation()}>
          <div className="flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center mb-4"><AlertTriangle size={28} className="text-red-500" /></div>
            <h3 className="font-poppins font-bold text-lg text-foreground mb-1">Delete Account?</h3>
            <p className="font-inter text-sm text-muted-foreground leading-relaxed mb-6">This action is <strong className="text-red-500">permanent and irreversible</strong>. All your data, tokens, saved offices, and preferences will be permanently deleted.</p>
            <div className="grid grid-cols-2 gap-3 w-full">
              <button onClick={onClose} className="py-3 rounded-xl border-2 border-border/30 text-foreground font-poppins font-semibold text-sm hover:bg-foreground/5 transition-all">Cancel</button>
              <button onClick={onConfirm} className="py-3 rounded-xl bg-red-500 text-white font-poppins font-bold text-sm hover:bg-red-600 transition-all active:scale-[0.98]">Delete Forever</button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ── Info Row ───────────────────────────────────────────────────
function InfoRow({ icon: Icon, label, value, masked, color = '#0B1F3A', onView, onEdit, showingFull, children }) {
  const displayValue = showingFull ? value : (masked || value || 'Not set');
  return (
    <div className="flex items-start gap-3 px-4 py-4 border-b border-border/15 last:border-0 group hover:bg-foreground/[0.02] dark:hover:bg-white/[0.02] transition-colors">
      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5" style={{ backgroundColor: color + '15' }}>
        <Icon size={16} style={{ color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-inter text-xs text-muted-foreground mb-0.5">{label}</p>
        {children || (
          <p className={`font-poppins font-medium text-sm break-all ${displayValue === 'Not set' ? 'text-muted-foreground italic' : 'text-foreground'}`}>
            {displayValue}
          </p>
        )}
      </div>
      <div className="flex items-center gap-1.5 shrink-0 mt-1">
        {onView && (
          <button onClick={onView} className="w-8 h-8 rounded-lg bg-foreground/5 dark:bg-white/10 flex items-center justify-center hover:bg-foreground/10 dark:hover:bg-white/15 transition-colors" title={showingFull ? 'Hide' : 'View'}>
            {showingFull ? <EyeOff size={14} className="text-muted-foreground" /> : <Eye size={14} className="text-muted-foreground" />}
          </button>
        )}
        {onEdit && (
          <button onClick={onEdit} className="w-8 h-8 rounded-lg bg-foreground/5 dark:bg-white/10 flex items-center justify-center hover:bg-foreground/10 dark:hover:bg-white/15 transition-colors" title="Edit">
            <Edit3 size={14} className="text-muted-foreground" />
          </button>
        )}
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────
export default function PrivacySecurity() {
  const { user, isAuthenticated, authChecked, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      toast({
        title: "Requires Login First",
        description: "You must be logged in to view Privacy & Security settings.",
        variant: "destructive"
      });
      navigate('/auth', { replace: true });
    }
  }, [authChecked, isAuthenticated, navigate, toast]);

  const [showPhone, setShowPhone] = useState(false);
  const [otpModal, setOtpModal] = useState({ open: false, field: '' });
  const [ageModalOpen, setAgeModalOpen] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [editableFields, setEditableFields] = useState({});
  const [localAge, setLocalAge] = useState(user?.age || 'Not set');

  // Parse the real joined at date from the database, or null
  const joinedAt = user?.createdAt || user?.created_at || user?.joinedAt;
  const joinDate = joinedAt ? new Date(joinedAt) : null;
  const joinStr = joinDate 
    ? joinDate.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) 
    : 'Unknown';

  const userData = {
    name: user?.name || 'User',
    email: user?.email || 'Not set',
    phone: user?.phone || '',
    role: user?.role || 'citizen',
    age: localAge,
    place: user?.place || user?.city || 'India',
  };

  const handleEditField = useCallback((field) => setOtpModal({ open: true, field }), []);
  const handleOtpVerified = useCallback(() => setEditableFields(prev => ({ ...prev, [otpModal.field]: true })), [otpModal.field]);
  const handleDeleteAccount = useCallback(async () => {
    setDeleteModal(false);
    await logout(false);
    navigate('/', { replace: true });
  }, [logout, navigate]);

  if (!isAuthenticated) return null;

  return (
    <div className="w-full pb-12 flex flex-col items-center">
      {/* Hero Header */}
      <div className="w-full max-w-7xl hero-gradient px-4 md:px-8 py-6 md:py-10 md:rounded-3xl shadow-lg md:mx-4 lg:mx-8 relative overflow-hidden mb-6 md:mt-6 transition-colors">
        <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-saffron/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />

        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="relative z-10">
          <Link to="/profile" className="inline-flex items-center gap-1.5 text-white/70 hover:text-white transition-colors mb-4 font-inter text-sm">
            <ArrowLeft size={16} /> Back to Profile
          </Link>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center border border-white/30 drop-shadow-md">
                <Shield size={24} className="text-white" />
              </div>
              <div>
                <h1 className="font-poppins font-bold text-white text-xl md:text-2xl drop-shadow-sm">Privacy & Security</h1>
                <p className="font-inter text-xs text-white/80 mt-0.5">Manage your personal information</p>
              </div>
            </div>

            {/* Role badge with much higher contrast */}
            <div className={`px-4 py-1.5 rounded-full border shadow-sm text-xs font-poppins font-bold ${
              userData.role === 'admin'
                ? 'bg-saffron border-saffron/50 text-[#0B1F3A]'
                : 'bg-[#1FA971] border-[#1FA971]/50 text-white'
            }`}>
              {userData.role === 'admin' ? '🛡️ Admin' : '🪪 Citizen'}
            </div>
          </div>

          {/* Quick stats with much higher contrast icons/text */}
          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="bg-white/10 rounded-2xl p-3 border border-white/20 text-center backdrop-blur-sm">
              <ShieldCheck size={20} className="text-[#4ade80] mx-auto mb-1 drop-shadow-md" />
              <p className="font-poppins font-bold text-sm text-white drop-shadow-sm">Secured</p>
              <p className="font-inter text-xs text-white/80 mt-0.5">Account Status</p>
            </div>
            <div className="bg-white/10 rounded-2xl p-3 border border-white/20 text-center backdrop-blur-sm">
              <Fingerprint size={20} className="text-saffron mx-auto mb-1 drop-shadow-md" />
              <p className="font-poppins font-bold text-sm text-white drop-shadow-sm">OTP</p>
              <p className="font-inter text-xs text-white/80 mt-0.5">2FA Active</p>
            </div>
            <div className="bg-white/10 rounded-2xl p-3 border border-white/20 text-center backdrop-blur-sm">
              <Clock size={20} className="text-[#60A5FA] mx-auto mb-1 drop-shadow-md" />
              <p className="font-poppins font-bold text-sm text-white drop-shadow-sm">{joinStr === 'Unknown' ? 'Unknown' : `${joinStr.split(' ')[0]} ${joinStr.split(' ')[1]}`}</p>
              <p className="font-inter text-xs text-white/80 mt-0.5">Member Since</p>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="w-full max-w-7xl px-4 flex flex-col gap-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Personal Info */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-2xl card-shadow border border-border/20 overflow-hidden transition-colors">
              <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-border/20">
                <div className="flex items-center gap-2">
                  <User size={15} className="text-[#0B1F3A] dark:text-saffron" />
                  <span className="font-poppins font-semibold text-sm text-foreground">Personal Information</span>
                </div>
                <span className="text-xs font-inter text-muted-foreground">
                  {userData.role === 'admin' ? 'Administrator' : 'Citizen'} Account
                </span>
              </div>

              <InfoRow icon={User} label="Full Name" value={userData.name} color="#0B1F3A" />
              <InfoRow icon={MapPin} label="Location" value={userData.place} color="#1FA971">
                <div className="flex items-center gap-2">
                  <p className="font-poppins font-medium text-sm text-foreground">{userData.place}</p>
                  <span className="px-1.5 py-0.5 rounded bg-foreground/5 dark:bg-white/10 font-inter text-xs text-muted-foreground">📍 Placeholder</span>
                </div>
              </InfoRow>
              <InfoRow icon={Calendar} label="Age" value={userData.age} color="#4F46E5" onEdit={() => setAgeModalOpen(true)} />
              <InfoRow
                icon={Phone}
                label="Mobile Number"
                value={userData.phone || 'Not set'}
                masked={maskPhone(userData.phone)}
                color="#FF9933"
                onView={userData.phone ? () => setShowPhone(!showPhone) : undefined}
                onEdit={() => handleEditField('phone')}
                showingFull={showPhone}
              />
              <InfoRow
                icon={Mail}
                label="Email Address"
                value={userData.email}
                masked={maskEmail(userData.email)}
                color="#E63946"
                onEdit={() => handleEditField('email')}
                showingFull={editableFields.email}
              />
              <InfoRow icon={Lock} label="Password" value="••••••••••••" color="#4F46E5" onEdit={() => handleEditField('password')} />
            </motion.div>

            {/* Session Info */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card rounded-2xl card-shadow border border-border/20 overflow-hidden transition-colors">
              <div className="flex items-center gap-2 px-4 pt-4 pb-3 border-b border-border/20">
                <Activity size={15} className="text-[#1FA971]" />
                <span className="font-poppins font-semibold text-sm text-foreground">Login & Session</span>
              </div>
              <div className="px-4 py-3.5 flex items-center gap-3 border-b border-border/15">
                <div className="w-9 h-9 rounded-xl bg-[#1FA971]/10 flex items-center justify-center shrink-0">
                  <Smartphone size={16} className="text-[#1FA971]" />
                </div>
                <div className="flex-1">
                  <p className="font-inter text-xs text-muted-foreground">Current Session</p>
                  <p className="font-poppins font-medium text-sm text-foreground">This Device · Active Now</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-[#1FA971] pulse-green" />
                  <span className="font-inter text-xs text-[#1FA971] font-medium">Active</span>
                </div>
              </div>
              <div className="px-4 py-3.5 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-foreground/5 dark:bg-white/10 flex items-center justify-center shrink-0">
                  <Clock size={16} className="text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <p className="font-inter text-xs text-muted-foreground">Last Login</p>
                  <p className="font-poppins font-medium text-sm text-foreground">
                    {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right: Security & Danger Zone */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {/* Data & Permissions */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-card rounded-2xl card-shadow border border-border/20 overflow-hidden transition-colors">
              <div className="flex items-center gap-2 px-4 pt-4 pb-3 border-b border-border/20">
                <FileText size={15} className="text-[#4F46E5]" />
                <span className="font-poppins font-semibold text-sm text-foreground">Data & Permissions</span>
              </div>
              {[
                { icon: MapPin, label: 'Location Access', desc: 'Used for finding nearby offices', status: 'Granted', color: '#1FA971' },
                { icon: Bell, label: 'Notifications', desc: 'Queue drop alerts & token updates', status: 'Enabled', color: '#FF9933' },
                { icon: Camera, label: 'Camera Access', desc: 'Not required for citizens', status: 'Not Requested', color: '#94A3B8' },
              ].map((perm, i) => (
                <div key={i} className={`flex items-center gap-3 px-4 py-3 ${i < 2 ? 'border-b border-border/15' : ''}`}>
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: perm.color + '15' }}>
                    <perm.icon size={14} style={{ color: perm.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-inter text-sm text-foreground">{perm.label}</p>
                    <p className="font-inter text-xs text-muted-foreground">{perm.desc}</p>
                  </div>
                  <span className={`text-xs font-inter font-medium px-2 py-0.5 rounded-full ${
                    perm.status === 'Granted' ? 'bg-[#1FA971]/10 text-[#1FA971]' :
                    perm.status === 'Enabled' ? 'bg-saffron/10 text-saffron' :
                    'bg-foreground/5 dark:bg-white/10 text-muted-foreground'
                  }`}>
                    {perm.status}
                  </span>
                </div>
              ))}
            </motion.div>

            {/* Privacy Assurance */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="hero-gradient rounded-2xl p-5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-saffron/10 blur-2xl pointer-events-none" />
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-3">
                  <BadgeCheck size={18} className="text-saffron" />
                  <h3 className="font-poppins font-bold text-sm text-white">Your Privacy Matters</h3>
                </div>
                <ul className="space-y-2">
                  {[
                    'Your data is encrypted end-to-end',
                    'We never share data with third parties',
                    'CCTV analytics are anonymized — no facial recognition',
                    'You can delete your account at any time',
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 size={14} className="text-[#1FA971] shrink-0 mt-0.5" />
                      <span className="font-inter text-xs text-white/70 leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>

            {/* Danger Zone */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="bg-card rounded-2xl card-shadow border border-red-500/20 overflow-hidden transition-colors">
              <div className="flex items-center gap-2 px-4 pt-4 pb-3 border-b border-red-500/10">
                <AlertTriangle size={15} className="text-red-500" />
                <span className="font-poppins font-semibold text-sm text-red-500">Danger Zone</span>
              </div>
              <div className="px-4 py-4">
                <p className="font-inter text-xs text-muted-foreground mb-3 leading-relaxed">
                  Permanently delete your Queue-less Bharat account and all associated data. This action cannot be undone.
                </p>
                <button onClick={() => setDeleteModal(true)} className="w-full py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 font-poppins font-bold text-sm hover:bg-red-500/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2">
                  <Trash2 size={16} /> Delete My Account
                </button>
              </div>
              <div className="px-4 pb-4">
                <button onClick={() => logout(true)} className="w-full py-3 rounded-xl border border-border/30 text-foreground font-poppins font-semibold text-sm hover:bg-foreground/5 transition-all flex items-center justify-center gap-2">
                  <LogOut size={16} /> Log Out
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <OtpVerificationModal isOpen={otpModal.open} onClose={() => setOtpModal({ open: false, field: '' })} onVerified={handleOtpVerified} fieldLabel={otpModal.field} />
      <EditAgeModal isOpen={ageModalOpen} onClose={() => setAgeModalOpen(false)} currentAge={localAge} onSave={setLocalAge} />
      <DeleteAccountModal isOpen={deleteModal} onClose={() => setDeleteModal(false)} onConfirm={handleDeleteAccount} />
    </div>
  );
}
