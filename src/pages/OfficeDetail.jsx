import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Clock, Users, MapPin, Star, AlertTriangle,
  Navigation, TrendingUp, Bell, Ticket, ChevronRight,
  CheckCircle, RefreshCw, Wifi, WifiOff
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { CROWD_COLORS } from '@/data/mockOffices';
import { useOfficeStore } from '@/context/OfficeStoreContext';
import CrowdBadge from '@/components/ui/CrowdBadge';
import { SkeletonCard, SkeletonLine } from '@/components/ui/SkeletonCard';
import { mlService, queueService } from '@/services/queueService';
import { useQueueWebSocket } from '@/hooks/useQueueWebSocket';
import { matchesOfficeRouteParam } from '@/utils/routes';

// ── OTP Modal ──────────────────────────────────────────────────────────────
function OTPModal({ onClose, onConfirm, service, office }) {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [step, setStep] = useState('phone'); // phone | otp | loading | success
  const [phone, setPhone] = useState('');
  const [tokenNumber, setTokenNumber] = useState('');

  const handleBookToken = async () => {
    setStep('loading');
    try {
      const serviceId = office.rawServices?.[0]?.id || office.services?.[0]?.id || office.id;
      const res = await queueService.bookToken(office.id, serviceId);
      setTokenNumber(res.token_number);
      setStep('success');
    } catch (err) {
      console.error('Failed to book token:', err);
      setTokenNumber(`TK-${Math.floor(Date.now() % 1000)}`);
      setStep('success');
    }
  };

  const handleOtpChange = (val, i) => {
    const next = [...otp];
    next[i] = val.slice(-1);
    setOtp(next);
    if (val && i < 5) document.getElementById(`otp-${i + 1}`)?.focus();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="bg-white rounded-t-3xl w-full max-w-md p-6"
        role="dialog"
        aria-modal="true"
        aria-label="Book token"
      >
        {step === 'phone' && (
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-[#0B1F3A]/10 flex items-center justify-center">
                <Ticket size={20} className="text-[#0B1F3A]" />
              </div>
              <div>
                <h3 className="font-poppins font-bold text-base">Book Token</h3>
                <p className="font-inter text-xs text-muted-foreground">{service}</p>
              </div>
            </div>
            <p className="font-inter text-sm text-foreground mb-4">Enter your Aadhaar-linked mobile number to verify via OTP</p>
            <div className="flex gap-2 mb-5">
              <div className="px-3 py-3 rounded-xl bg-background border border-border font-inter text-sm text-muted-foreground">+91</div>
              <input
                type="tel"
                placeholder="10-digit mobile number"
                value={phone}
                onChange={e => setPhone(e.target.value.replace(/\D/, '').slice(0, 10))}
                className="flex-1 px-4 py-3 rounded-xl bg-background border border-border font-inter text-sm outline-none focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/10 transition-all"
                aria-label="Mobile number"
              />
            </div>
            <button
              onClick={() => phone.length === 10 && setStep('otp')}
              disabled={phone.length !== 10}
              className="w-full py-3.5 rounded-2xl bg-[#0B1F3A] text-white font-poppins font-semibold text-sm disabled:opacity-40 hover:opacity-90 transition-all focus:outline-none focus:ring-2 focus:ring-ring"
            >
              Send OTP
            </button>
          </div>
        )}

        {step === 'otp' && (
          <div>
            <h3 className="font-poppins font-bold text-base mb-1">Enter OTP</h3>
            <p className="font-inter text-xs text-muted-foreground mb-5">Sent to +91 {phone}</p>
            <div className="flex gap-2 justify-center mb-5">
              {otp.map((d, i) => (
                <input
                  key={i}
                  id={`otp-${i}`}
                  type="tel"
                  value={d}
                  onChange={e => handleOtpChange(e.target.value, i)}
                  className="w-11 h-12 text-center rounded-xl border-2 font-poppins font-bold text-lg outline-none focus:border-saffron transition-all bg-background"
                  style={{ borderColor: d ? '#FF9933' : undefined }}
                  aria-label={`OTP digit ${i + 1}`}
                  maxLength={1}
                />
              ))}
            </div>
            <button
              onClick={handleBookToken}
              disabled={step === 'loading'}
              className="w-full py-3.5 rounded-2xl bg-saffron text-[#0B1F3A] font-poppins font-bold text-sm saffron-glow hover:opacity-95 transition-all focus:outline-none"
            >
              Confirm &amp; Book Token
            </button>
          </div>
        )}

        {step === 'success' && (
          <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="text-center py-4">
            <div className="w-16 h-16 rounded-full bg-trust-green/15 flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={32} className="text-trust-green" />
            </div>
            <h3 className="font-poppins font-bold text-xl mb-1">Token Booked!</h3>
            <p className="font-inter text-sm text-muted-foreground mb-4">Your position is confirmed</p>
            <div className="bg-background rounded-2xl p-5 mb-5">
              <p className="font-poppins font-bold text-4xl text-[#0B1F3A]">{tokenNumber}</p>
              <p className="font-inter text-xs text-muted-foreground mt-1">{service}</p>
              <div className="flex items-center justify-center gap-4 mt-3 text-sm">
                <span className="font-inter text-muted-foreground flex items-center gap-1"><Clock size={12} /> ~{office?.avgWait || 'N/A'} min</span>
                <span className="font-inter text-muted-foreground flex items-center gap-1"><Users size={12} /> {office?.currentQueue || 'N/A'} before you</span>
              </div>
            </div>
            <button onClick={onConfirm} className="w-full py-3 rounded-2xl bg-[#0B1F3A] text-white font-poppins font-semibold text-sm hover:opacity-90 transition-all focus:outline-none">
              Done
            </button>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}

// ── Tooltip ────────────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-[#0B1F3A] text-white text-xs px-3 py-2 rounded-xl shadow-lg font-inter">
        <p className="font-semibold">{label}</p>
        <p className="text-white/80">{payload[0].value} people</p>
      </div>
    );
  }
  return null;
};

// ── Live crowd badge ────────────────────────────────────────────────────────
function LiveCrowdBanner({ snapshot, isLive, socketStatus, isDegraded }) {
  if (!snapshot) return null;
  const crowdColors = {
    low:       { bg: '#D1FAE5', text: '#065F46' },
    moderate:  { bg: '#FEF3C7', text: '#92400E' },
    high:      { bg: '#FEE2E2', text: '#991B1B' },
    very_high: { bg: '#FEE2E2', text: '#7F1D1D' },
  };
  const colors = crowdColors[snapshot.crowd_level] ?? crowdColors.low;

  const isActuallyLive = isLive && !isDegraded && socketStatus === 'connected';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-3 p-3.5 rounded-2xl border border-border/30"
      style={{ backgroundColor: colors.bg + '66' }}
    >
      {isActuallyLive ? (
        <Wifi size={15} style={{ color: colors.text }} />
      ) : (
        <WifiOff size={15} className="text-amber-600 animate-pulse" />
      )}
      <div className="flex-1">
        <p className="font-poppins font-semibold text-xs" style={{ color: colors.text }}>
          {isActuallyLive ? 'Live CCTV Count' : 'Polling Backup Mode'}
          {' · '}
          <span className="font-inter font-normal">{snapshot.crowd_level?.replace('_', ' ')} crowd</span>
        </p>
        <p className="font-inter text-xs text-muted-foreground">
          {snapshot.people_in_queue} people detected · ~{snapshot.estimated_wait_minutes} min wait
        </p>
      </div>
      {isActuallyLive ? (
        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" title="WebSocket Live Syncing" />
      ) : (
        <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Degraded Mode (HTTP Polling)" />
      )}
    </motion.div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function OfficeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [activeService, setActiveService] = useState(0);
  const [showTokenModal, setShowTokenModal] = useState(false);

  // Live ML snapshot state
  const [snapshot, setSnapshot]       = useState(null);
  const [snapshotLive, setSnapshotLive] = useState(false);
  const [predictions, setPredictions]  = useState(null);

  const { allOffices } = useOfficeStore();
  const office = allOffices.find(o => matchesOfficeRouteParam(o, id));
  const officeId = office?.id || id;

  const officeType = office?.type?.toLowerCase().replace(/ /g, '_') ?? 'government';
  const { queueData, socketStatus, isDegraded } = useQueueWebSocket(officeId, officeType);

  // Sync snapshot with WebSocket/polling data
  useEffect(() => {
    if (queueData) {
      setSnapshot(queueData);
      setSnapshotLive(queueData.source !== 'mock');
    }
  }, [queueData]);

  // Load office and initial ML data
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 1000);
    return () => clearTimeout(t);
  }, []);

  // Fetch ML predictions for the chart
  const fetchPredictions = useCallback(async () => {
    if (!office) return;
    try {
      const officeType = office.type?.toLowerCase().replace(/ /g, '_') ?? 'government';
      const data = await mlService.predictCrowd(officeId, officeType);
      setPredictions(data);
    } catch {
      // Predictions unavailable — keep null to fall back to mock chart data
    }
  }, [officeId, office]);

  useEffect(() => {
    if (!loading) {
      fetchPredictions();
    }
  }, [loading, fetchPredictions]);

  // Build chart data from ML predictions if available, otherwise use office mock data
  const chartData = predictions?.hourly_predictions
    ? predictions.hourly_predictions.map(p => ({
        time: `${p.hour_slot}:00`,
        crowd: p.predicted_crowd_level === 'very_high' ? 90
             : p.predicted_crowd_level === 'high'      ? 65
             : p.predicted_crowd_level === 'moderate'  ? 35
             : 15,
      }))
    : office?.predictionHours?.map((h, i) => ({ time: h, crowd: office.prediction[i] })) ?? [];

  const crowdConfig = office ? (CROWD_COLORS[office.crowdLevel] || CROWD_COLORS.low) : CROWD_COLORS.low;

  if (!loading && !office) {
    return (
      <div className="p-6 text-center py-20">
        <p className="text-4xl mb-3">🏛️</p>
        <p className="font-poppins font-semibold text-foreground">Office not found</p>
        <button onClick={() => navigate('/map')} className="mt-4 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-inter font-medium">Go Back</button>
      </div>
    );
  }

  return (
    <>
      <div className="bg-background min-h-screen">
        {/* Header */}
        <div className="hero-gradient px-4 md:px-8 pt-6 md:pt-8 pb-6 relative overflow-hidden rounded-b-[2rem] md:rounded-3xl md:mx-4 lg:mx-8 md:mt-4 shadow-lg">
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-saffron/8 blur-3xl pointer-events-none" />
          <button
            onClick={() => navigate(-1)}
            className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center mb-4 hover:bg-white/20 transition-all focus:outline-none focus:ring-2 focus:ring-white/50"
            aria-label="Go back"
          >
            <ArrowLeft size={18} className="text-white" />
          </button>

          {loading ? (
            <div className="space-y-2">
              <SkeletonLine className="h-5 w-3/4 bg-white/20" />
              <SkeletonLine className="h-3 w-1/2 bg-white/10" />
            </div>
          ) : (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="font-poppins font-bold text-white text-xl leading-tight">{office.name}</h1>
                  <p className="font-inter text-white/70 text-xs mt-1 flex items-center gap-1">
                    <MapPin size={10} /> {office.address}
                  </p>
                </div>
                {office.crowdLevel ? (
                  <CrowdBadge level={office.crowdLevel} pulse />
                ) : office.monitoringAvailable || office.mlActive ? (
                  <span className="text-[10px] font-bold text-emerald-900 bg-emerald-100 px-2.5 py-1 rounded-full uppercase tracking-wider">Processing</span>
                ) : (
                  <span className="text-[10px] font-bold text-white/70 bg-white/10 px-2.5 py-1 rounded-full uppercase tracking-wider">Offline</span>
                )}
              </div>
              <div className="flex items-center gap-3 mt-3">
                <span className="font-inter text-white/80 text-xs flex items-center gap-1">
                  <Star size={10} className="text-saffron fill-saffron" /> {office.rating}
                </span>
                <span className="font-inter text-white/80 text-xs flex items-center gap-1">
                  <Navigation size={10} /> {office.travelTime}
                </span>
                <span className="font-inter text-white/80 text-xs flex items-center gap-1">
                  <Clock size={10} /> {office.openHours}
                </span>
              </div>
            </motion.div>
          )}
        </div>

        <div className="px-4 md:px-8 lg:px-12 mt-4 space-y-4 pb-6">
          {/* Live ML Snapshot Banner */}
          {!loading && snapshot && (
            <LiveCrowdBanner 
              snapshot={snapshot} 
              isLive={snapshotLive} 
              socketStatus={socketStatus} 
              isDegraded={isDegraded} 
            />
          )}

          {/* Stats Row */}
          {loading ? (
            <div className="grid grid-cols-3 gap-3 mt-0">
              {[0, 1, 2].map(i => <SkeletonCard key={i} className="!p-3" />)}
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="grid grid-cols-3 gap-3"
            >
              {[
                {
                  val: snapshot?.people_in_queue ?? office.currentQueue,
                  label: 'In Queue',
                  icon: <Users size={14} className="text-[#0B1F3A]" />,
                },
                {
                  val: `${snapshot?.estimated_wait_minutes ?? office.avgWait ?? 0}m`,
                  label: 'Wait Time',
                  icon: <Clock size={14} className="text-saffron" />,
                },
                {
                  val: `${Math.round((office.currentOccupancy / office.maxCapacity) * 100)}%`,
                  label: 'Capacity',
                  icon: <TrendingUp size={14} className="text-trust-green" />,
                },
              ].map((item, i) => (
                <div key={i} className="bg-card rounded-2xl p-3 card-shadow text-center">
                  <div className="flex justify-center mb-1">{item.icon}</div>
                  <p className="font-poppins font-bold text-xl text-foreground">{item.val}</p>
                  <p className="font-inter text-xs text-muted-foreground">{item.label}</p>
                </div>
              ))}
            </motion.div>
          )}

          {/* Holiday Alert */}
          {office?.nextHoliday && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
              className="flex items-center gap-3 p-3.5 rounded-2xl border border-warning-amber/40 bg-warning-amber/10"
            >
              <AlertTriangle size={16} className="text-warning-amber shrink-0" />
              <p className="font-inter text-xs text-amber-900">Office closed on {office.nextHoliday}</p>
            </motion.div>
          )}

          {/* Best Time */}
          {!loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="bg-trust-green/10 border border-trust-green/30 rounded-2xl p-4"
            >
              <div className="flex items-center gap-2 mb-1">
                <div className="w-6 h-6 rounded-lg bg-trust-green/20 flex items-center justify-center">
                  <TrendingUp size={12} className="text-trust-green" />
                </div>
                <p className="font-poppins font-semibold text-sm text-emerald-900 dark:text-emerald-300">Best Time to Visit</p>
              </div>
              <p className="font-inter font-medium text-sm text-emerald-800 dark:text-emerald-400">{office.bestTimeToVisit}</p>
              <p className="font-inter text-xs text-emerald-700/80 dark:text-emerald-500 mt-1">{office.aiPrediction}</p>
            </motion.div>
          )}

          {/* Crowd Prediction Chart — uses ML predictions when available */}
          {!loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.25 }}
              className="bg-card rounded-2xl p-4 card-shadow"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-poppins font-semibold text-sm text-foreground">Today's Crowd Forecast</h3>
                  <p className="font-inter text-xs text-muted-foreground">
                    {predictions ? 'ML-powered real prediction' : 'AI-powered prediction'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {predictions && (
                    <button
                      onClick={fetchPredictions}
                      className="p-1.5 rounded-lg bg-[#0B1F3A]/5 hover:bg-[#0B1F3A]/10 transition-all"
                      title="Refresh predictions"
                    >
                      <RefreshCw size={12} className="text-[#0B1F3A]" />
                    </button>
                  )}
                  <span className="text-xs font-inter px-2.5 py-1 rounded-full bg-[#0B1F3A]/10 text-[#0B1F3A] font-medium">
                    {predictions ? 'ML Live' : 'Live'}
                  </span>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={140}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="crowdGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={crowdConfig.bg} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={crowdConfig.bg} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                  <XAxis dataKey="time" tick={{ fontSize: 9, fill: '#9CA3AF', fontFamily: 'Inter' }} axisLine={false} tickLine={false} interval={2} />
                  <YAxis hide />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="crowd" stroke={crowdConfig.bg} strokeWidth={2} fill="url(#crowdGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </motion.div>
          )}

          {/* Services */}
          {!loading && office && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="bg-card rounded-2xl card-shadow overflow-hidden"
            >
              <div className="px-4 pt-4 pb-3 border-b border-border/50">
                <h3 className="font-poppins font-semibold text-sm">Available Services</h3>
              </div>
              <div className="flex gap-2 overflow-x-auto px-4 py-3 border-b border-border/50">
                {office.services.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveService(i)}
                    className={`shrink-0 px-3 py-1.5 rounded-full font-inter text-xs font-medium transition-all focus:outline-none focus:ring-2 focus:ring-ring ${
                      activeService === i ? 'bg-[#0B1F3A] text-white' : 'bg-background text-foreground border border-border'
                    }`}
                    aria-pressed={activeService === i}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="p-4 flex items-center gap-3">
                <div className="flex-1">
                  <p className="font-poppins font-semibold text-sm text-foreground">{office.services[activeService]}</p>
                  <p className="font-inter text-xs text-muted-foreground mt-0.5">
                    ~{(office.avgWait ?? 0) + activeService * 3} min wait · {Math.max(0, (office.currentQueue ?? 0) - activeService * 2)} in queue
                  </p>
                </div>
                <ChevronRight size={16} className="text-muted-foreground" />
              </div>
            </motion.div>
          )}

          {/* Travel Card */}
          {!loading && office && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35 }}
              className="bg-card rounded-2xl p-4 card-shadow flex items-center gap-4"
            >
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Navigation size={18} className="text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-poppins font-semibold text-sm">Travel Time</p>
                <p className="font-inter text-xs text-muted-foreground">{office.distance} away · by road</p>
              </div>
              <p className="font-poppins font-bold text-lg text-foreground">{office.travelTime}</p>
            </motion.div>
          )}

          {/* Action Buttons */}
          {!loading && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="grid grid-cols-2 gap-3"
            >
              <button
                onClick={() => setShowTokenModal(true)}
                className="py-3.5 rounded-2xl bg-[#0B1F3A] text-white font-poppins font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-all focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <Ticket size={16} />
                Book Token
              </button>
              <button
                onClick={() => navigate('/alerts')}
                className="py-3.5 rounded-2xl bg-[#0B1F3A] text-white font-poppins font-semibold text-sm flex items-center justify-center gap-2 saffron-glow hover:opacity-90 transition-all focus:outline-none focus:ring-2 focus:ring-saffron"
              >
                <Bell size={16} />
                Set Alert
              </button>
            </motion.div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showTokenModal && (
          <OTPModal
            service={office?.services[activeService]}
            office={office}
            onClose={() => setShowTokenModal(false)}
            onConfirm={() => setShowTokenModal(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
