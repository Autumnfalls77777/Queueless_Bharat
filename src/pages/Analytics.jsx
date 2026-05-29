import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import {
  TrendingUp, Users, Clock, Building2, Zap, ArrowUpRight, ArrowDownRight,
  Sparkles, Brain, Activity, AlertTriangle, CheckCircle2, Target,
  Cpu
} from 'lucide-react';
import { SkeletonStatCard, SkeletonLine } from '@/components/ui/SkeletonCard';
import { useLanguage } from '@/context/LanguageContext';
import { queueService } from '@/services/queueService';

// Different data per tab
const WEEK_DATA = [
  { day: 'Mon', tokens: 580, crowd: 112, wait: 38 },
  { day: 'Tue', tokens: 640, crowd: 128, wait: 42 },
  { day: 'Wed', tokens: 510, crowd: 98, wait: 32 },
  { day: 'Thu', tokens: 720, crowd: 142, wait: 48 },
  { day: 'Fri', tokens: 680, crowd: 135, wait: 45 },
  { day: 'Sat', tokens: 320, crowd: 68, wait: 22 },
  { day: 'Sun', tokens: 110, crowd: 25, wait: 10 },
];

const MONTH_DATA = [
  { week: 'W1', tokens: 2800, surge: 35, efficiency: 72 },
  { week: 'W2', tokens: 3200, surge: 42, efficiency: 68 },
  { week: 'W3', tokens: 2650, surge: 28, efficiency: 81 },
  { week: 'W4', tokens: 3500, surge: 55, efficiency: 65 },
];

const CITY_DATA = [
  { city: 'Delhi', crowd: 88, wait: 45, offices: 34 },
  { city: 'Mumbai', crowd: 95, wait: 78, offices: 28 },
  { city: 'Bengaluru', crowd: 72, wait: 32, offices: 22 },
  { city: 'Chennai', crowd: 58, wait: 24, offices: 18 },
  { city: 'Hyderabad', crowd: 64, wait: 28, offices: 15 },
];

const ALERT_ICONS = { high: AlertTriangle, medium: TrendingUp, low: CheckCircle2, undefined: Zap };
const ALERT_COLORS = { high: '#E63946', medium: '#F5B700', low: '#1FA971' };
const ALERT_BG = { high: '#FEE2E2', medium: '#FEF3C7', low: '#D1FAE5' };
const PIE_COLORS = ['#4F46E5', '#0B1F3A', '#1FA971', '#F5B700', '#E63946', '#6B7280'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-[#0B1F3A] text-white text-xs px-3 py-2.5 rounded-xl shadow-xl font-inter border border-white/10">
        <p className="font-semibold mb-1 text-white/80">{label}</p>
        {payload.map((p, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: p.color }} />
            <span style={{ color: p.color }}>{p.name}: {p.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

function KpiCard({ label, value, icon: KpiIcon, color, delta, positive, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-white dark:bg-[#0f2040] rounded-2xl p-4 card-shadow border border-border/20 dark:border-white/10"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: color + '18' }}>
          <KpiIcon size={17} style={{ color }} />
        </div>
        {delta && (
          <div className={`flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-inter font-semibold ${positive ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
            {positive ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
            {delta}
          </div>
        )}
      </div>
      <p className="font-poppins font-bold text-2xl text-foreground">{value}</p>
      <p className="font-inter text-xs text-muted-foreground mt-0.5">{label}</p>
    </motion.div>
  );
}

function buildLiveAnalytics(offices) {
  const monitored = offices.filter((office) => office.monitoringAvailable || office.mlActive || office.currentQueue != null);
  const totalQueue = monitored.reduce((sum, office) => sum + Number(office.currentQueue || 0), 0);
  const avgWait = monitored.length
    ? Math.round(monitored.reduce((sum, office) => sum + Number(office.avgWait || 0), 0) / monitored.length)
    : 0;
  const byType = new Map();

  monitored.forEach((office) => {
    const type = office.type || 'government';
    byType.set(type, (byType.get(type) || 0) + Number(office.currentQueue || 0));
  });

  const distribution = [...byType.entries()]
    .map(([name, value], index) => ({
      name,
      value: totalQueue > 0 ? Math.round((value / totalQueue) * 100) : 0,
      count: value,
      color: PIE_COLORS[index % PIE_COLORS.length],
    }))
    .filter((item) => item.count > 0);

  const sorted = [...monitored].sort((a, b) => Number(b.currentQueue || 0) - Number(a.currentQueue || 0));
  const chart = sorted.map((office) => ({
    time: (office.name || 'Office').split(' ').slice(0, 2).join(' '),
    crowd: Number(office.currentQueue || 0),
    predicted: Number(office.currentQueue || 0),
  }));

  const recommendations = sorted.slice(0, 3).map((office) => ({
    id: office.id,
    title: Number(office.currentQueue || 0) > 20 ? 'High crowd detected' : 'Monitoring active',
    description: `${office.name}: ${office.currentQueue ?? 0} people, ${office.avgWait ?? 0} min wait`,
    confidence: office.mlActive ? 95 : 70,
    impact: Number(office.currentQueue || 0) > 20 ? 'high' : Number(office.currentQueue || 0) > 8 ? 'medium' : 'low',
  }));

  return {
    monitored,
    totalQueue,
    avgWait,
    liveOfficeCount: monitored.filter((office) => office.mlActive).length,
    distribution,
    chart,
    recommendations,
  };
}

function LiveInsightCard({ rec, delay }) {
  const RIcon = ALERT_ICONS[rec.impact] ?? Zap;
  const recColor = ALERT_COLORS[rec.impact] || '#1FA971';
  const recBg = ALERT_BG[rec.impact] || '#D1FAE5';

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay }}
      className="bg-white dark:bg-[#0f2040] rounded-2xl p-4 card-shadow border border-border/20 dark:border-white/10 flex gap-3 items-start"
    >
      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: recBg }}>
        <RIcon size={16} style={{ color: recColor }} />
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between mb-1 gap-2">
          <p className="font-poppins font-semibold text-sm text-foreground">{rec.title}</p>
          <span className="text-xs font-inter font-medium px-2 py-0.5 rounded-full shrink-0" style={{ color: recColor, backgroundColor: recBg }}>
            {rec.confidence}%
          </span>
        </div>
        <p className="font-inter text-xs text-muted-foreground leading-relaxed">{rec.description}</p>
      </div>
    </motion.div>
  );
}

export default function Analytics() {
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('today');
  const { t } = useLanguage();
  const [liveAnalytics, setLiveAnalytics] = useState(() => buildLiveAnalytics([]));

  useEffect(() => {
    let mounted = true;
    const loadLiveAnalytics = async () => {
      try {
        const offices = await queueService.getOffices();
        if (mounted) setLiveAnalytics(buildLiveAnalytics(offices));
      } catch (error) {
        console.error('Failed to load live analytics:', error);
        if (mounted) setLiveAnalytics(buildLiveAnalytics([]));
      }
    };
    loadLiveAnalytics();
    const interval = setInterval(loadLiveAnalytics, 60000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(t);
  }, [tab]);

  return (
    <div className="w-full pb-8 flex flex-col items-center">
      {/* Header section */}
      <div className="w-full max-w-7xl hero-gradient px-4 md:px-8 py-6 md:py-8 md:rounded-3xl shadow-lg md:mx-4 lg:mx-8 mb-6 mt-4 md:mt-6 transition-colors relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-saffron/8 blur-3xl pointer-events-none" />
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
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="relative z-10">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-5 h-5 rounded-md bg-saffron/20 flex items-center justify-center">
              <Brain size={11} className="text-saffron" />
            </div>
            <span className="font-inter text-xs text-white/50 uppercase tracking-widest">{t('analytics.aiIntelligence')}</span>
          </div>
          <h1 className="font-poppins font-bold text-white text-2xl">{t('analytics.title')}</h1>
          <p className="font-inter text-white/50 text-xs mt-1">{t('analytics.desc')}</p>
        </motion.div>

        {/* Live monitoring pill */}
        <div className="flex items-center gap-2 mt-3 w-fit px-3 py-1.5 rounded-full bg-card/8 border border-white/10 relative z-10">
          <Activity size={11} className="text-[#1FA971]" />
          <span className="font-inter text-xs text-white/60">{t('analytics.liveMonitoring')}</span>
          <div className="w-1.5 h-1.5 rounded-full bg-[#1FA971] pulse-green" />
        </div>
      </div>

      <div className="w-full max-w-7xl px-4 space-y-6 pb-6">
        {/* Tab selector */}
        <div className="flex gap-1.5 bg-card rounded-2xl p-1.5 card-shadow border border-border/20 max-w-md mx-auto md:mx-0">
          {['today', 'week', 'month'].map(tType => (
            <motion.button
              key={tType}
              whileTap={{ scale: 0.95 }}
              onClick={() => setTab(tType)}
              className={`flex-1 py-2.5 rounded-xl font-poppins text-xs font-semibold capitalize transition-all ${
                tab === tType ? 'bg-[#0B1F3A] text-white shadow-md' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t(`analytics.tabs.${tType}`)}
            </motion.button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            {/* Main Content Grid for Desktop */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              <div className="lg:col-span-8 flex flex-col gap-6">
                {/* KPIs - different per tab */}
                {loading ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                    {[0,1,2,3].map(i => <SkeletonStatCard key={i} />)}
                  </div>
                ) : tab === 'today' ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                    <KpiCard label={t('analytics.kpi.tokensToday')} value={liveAnalytics.totalQueue.toLocaleString()} icon={Zap} color="#FF9933" delay={0} />
                    <KpiCard label={t('analytics.kpi.avgWaitTime')} value={`${liveAnalytics.avgWait} min`} icon={Clock} color="#1FA971" delay={0.05} />
                    <KpiCard label={t('analytics.kpi.liveOffices')} value={liveAnalytics.liveOfficeCount.toLocaleString()} icon={Building2} color="#0B1F3A" delay={0.1} />
                    <KpiCard label={t('analytics.kpi.citizensServed')} value={liveAnalytics.monitored.length.toLocaleString()} icon={Users} color="#4F46E5" delay={0.15} />
                  </div>
                ) : tab === 'week' ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                    <KpiCard label={t('analytics.kpi.weeklyTokens')} value="19,230" icon={Zap} color="#FF9933" delta="+8%" positive delay={0} />
                    <KpiCard label={t('analytics.kpi.busiestDay')} value="Thu" icon={TrendingUp} color="#E63946" delay={0.05} />
                    <KpiCard label={t('analytics.kpi.avgDailyWait')} value="38 min" icon={Clock} color="#F5B700" delta="+4min" positive={false} delay={0.1} />
                    <KpiCard label={t('analytics.kpi.peakCrowd')} value="195/day" icon={Activity} color="#4F46E5" delay={0.15} />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                    <KpiCard label={t('analytics.kpi.monthlyTokens')} value="82K+" icon={Zap} color="#FF9933" delta="+15%" positive delay={0} />
                    <KpiCard label={t('analytics.kpi.avgEfficiency')} value="72%" icon={Target} color="#1FA971" delta="+3%" positive delay={0.05} />
                    <KpiCard label={t('analytics.kpi.surgeWeeks')} value="2 of 4" icon={AlertTriangle} color="#E63946" delay={0.1} />
                    <KpiCard label={t('analytics.kpi.aiAccuracy')} value="94.2%" icon={Brain} color="#4F46E5" delta="+1.2%" positive delay={0.15} />
                  </div>
                )}

                {/* Main chart - different per tab */}
                <div className="bg-card rounded-2xl p-5 md:p-6 card-shadow border border-border/20">
              {tab === 'today' && (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-poppins font-semibold text-sm">{t('analytics.chart1.title')}</h3>
                      <p className="font-inter text-xs text-muted-foreground">{t('analytics.chart1.desc')}</p>
                    </div>
                    <div className="flex gap-3 text-xs font-inter text-muted-foreground">
                      <span className="flex items-center gap-1"><span className="w-3 h-1 rounded bg-saffron inline-block" />{t('analytics.chart1.actual')}</span>
                      <span className="flex items-center gap-1"><span className="w-3 h-1 rounded bg-[#1FA971] inline-block" />{t('analytics.chart1.predicted')}</span>
                    </div>
                  </div>
                  {loading ? <SkeletonLine className="h-40 w-full rounded-xl" /> : (
                    <>
                      {liveAnalytics.chart.length > 0 && (
                        <div className="flex items-center gap-1.5 mb-2">
                          <Cpu size={11} className="text-[#4F46E5]" />
                          <span className="font-inter text-xs text-[#4F46E5]">Live ML snapshots active</span>
                        </div>
                      )}
                      <ResponsiveContainer width="99%" height={160}>
                        <AreaChart data={liveAnalytics.chart.length > 0 ? liveAnalytics.chart : []}>
                          <defs>
                            <linearGradient id="gActual" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#FF9933" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#FF9933" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="gPred" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#1FA971" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="#1FA971" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                          <XAxis dataKey="time" tick={{ fontSize: 9, fill: '#9CA3AF', fontFamily: 'Inter' }} axisLine={false} tickLine={false} interval={0} />
                          <YAxis hide />
                          <Tooltip content={<CustomTooltip />} />
                          <Area type="monotone" dataKey="crowd" name="Actual" stroke="#FF9933" strokeWidth={2.5} fill="url(#gActual)" dot={false} />
                          <Area type="monotone" dataKey="predicted" name="Predicted" stroke="#1FA971" strokeWidth={2} strokeDasharray="5 3" fill="url(#gPred)" dot={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </>
                  )}
                </>
              )}

              {tab === 'week' && (
                <>
                  <div className="mb-4">
                    <h3 className="font-poppins font-semibold text-sm">{t('analytics.chart2.title')}</h3>
                    <p className="font-inter text-xs text-muted-foreground">{t('analytics.chart2.desc')}</p>
                  </div>
                  {loading ? <SkeletonLine className="h-40 w-full rounded-xl" /> : (
                    <ResponsiveContainer width="99%" height={160}>
                      <BarChart data={WEEK_DATA} barGap={4}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                        <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#9CA3AF', fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
                        <YAxis hide />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar dataKey="crowd" name="Crowd" radius={[5,5,0,0]} fill="#0B1F3A" />
                        <Bar dataKey="tokens" name="Tokens" radius={[5,5,0,0]} fill="#FF9933" fillOpacity={0.7} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </>
              )}

              {tab === 'month' && (
                <>
                  <div className="mb-4">
                    <h3 className="font-poppins font-semibold text-sm">{t('analytics.chart3.title')}</h3>
                    <p className="font-inter text-xs text-muted-foreground">{t('analytics.chart3.desc')}</p>
                  </div>
                  {loading ? <SkeletonLine className="h-40 w-full rounded-xl" /> : (
                    <ResponsiveContainer width="99%" height={160}>
                      <LineChart data={MONTH_DATA}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                        <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#9CA3AF', fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
                        <YAxis hide />
                        <Tooltip content={<CustomTooltip />} />
                        <Line type="monotone" dataKey="tokens" name="Tokens" stroke="#FF9933" strokeWidth={2.5} dot={{ fill: '#FF9933', r: 4 }} />
                        <Line type="monotone" dataKey="efficiency" name="Efficiency%" stroke="#1FA971" strokeWidth={2} strokeDasharray="5 3" dot={{ fill: '#1FA971', r: 3 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Right Column: Secondary Charts & Insights */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            {/* Secondary chart - changes per tab */}
            {tab === 'today' && (
              <div className="bg-card rounded-2xl p-5 card-shadow border border-border/20">
                <h3 className="font-poppins font-semibold text-sm mb-1">{t('analytics.officeDist.title')}</h3>
                <p className="font-inter text-xs text-muted-foreground mb-4">{t('analytics.officeDist.desc')}</p>
                {loading ? <SkeletonLine className="h-32 w-full rounded-xl" /> : (
                  <div className="flex items-center gap-4">
                    <ResponsiveContainer width={130} height={130}>
                      <PieChart>
                        <Pie data={liveAnalytics.distribution} cx="50%" cy="50%" innerRadius={38} outerRadius={58} dataKey="value" paddingAngle={3}>
                          {liveAnalytics.distribution.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                        </Pie>
                        <Tooltip formatter={(v, n, p) => {
                          const translated = t(`category.${p.payload.name}`);
                          const label = translated !== `category.${p.payload.name}` ? translated : (p.payload.name ? p.payload.name.charAt(0).toUpperCase() + p.payload.name.slice(1) : '');
                          return [`${v}%`, label];
                        }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex-1 space-y-2">
                      {(liveAnalytics.distribution.length > 0 ? liveAnalytics.distribution : [{ name: 'government', value: 0, color: '#6B7280' }]).map((item, i) => {
                        const translated = t(`category.${item.name}`);
                        const displayLabel = translated !== `category.${item.name}` ? translated : (item.name ? item.name.charAt(0).toUpperCase() + item.name.slice(1) : '');
                        return (
                        <div key={i} className="flex items-center justify-between">
                          <span className="flex items-center gap-2 font-inter text-xs text-muted-foreground">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                            {displayLabel}
                          </span>
                          <span className="font-inter text-xs font-semibold text-foreground">{item.value}%</span>
                        </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === 'week' && (
              <div className="bg-card rounded-2xl p-5 card-shadow border border-border/20">
                <h3 className="font-poppins font-semibold text-sm mb-1">{t('analytics.avgWaitDay.title')}</h3>
                <p className="font-inter text-xs text-muted-foreground mb-4">{t('analytics.chart2.desc')}</p>
                {loading ? <SkeletonLine className="h-32 w-full rounded-xl" /> : (
                  <ResponsiveContainer width="99%" height={140}>
                    <AreaChart data={WEEK_DATA}>
                      <defs>
                        <linearGradient id="gWait" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#9CA3AF', fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
                      <YAxis hide />
                      <Tooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="wait" name="Wait (min)" stroke="#4F46E5" strokeWidth={2.5} fill="url(#gWait)" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            )}

            {tab === 'month' && (
              <div className="bg-card rounded-2xl p-5 card-shadow border border-border/20">
                <h3 className="font-poppins font-semibold text-sm mb-4">{t('analytics.cityLoad.title')}</h3>
                {loading ? <SkeletonLine className="h-32 w-full rounded-xl" /> : (
                  <div className="space-y-3">
                    {CITY_DATA.map((city, i) => (
                      <div key={i}>
                        <div className="flex justify-between mb-1">
                          <span className="font-inter text-xs font-medium text-foreground">{city.city}</span>
                          <span className="font-inter text-xs text-muted-foreground">{city.crowd}% load</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-gray-100">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${city.crowd}%` }}
                            transition={{ delay: i * 0.1, duration: 0.5 }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: city.crowd > 85 ? '#E63946' : city.crowd > 65 ? '#F5B700' : '#1FA971' }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

                {/* AI Recommendations */}
                <div className="bg-card rounded-2xl p-5 card-shadow border border-border/20">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF9933] to-[#e68a2e] flex items-center justify-center shadow-md">
                        <Sparkles size={18} color="#ffffff" className="fill-white" />
                      </div>
                      <h3 className="font-poppins font-semibold text-sm">{t('analytics.aiRec.title')}</h3>
                    </div>
                    <span className="font-inter text-xs text-muted-foreground capitalize">{t(`analytics.tabs.${tab}`)}</span>
                  </div>
                  <div className="space-y-4">
                {loading
                  ? [0,1,2].map(i => <SkeletonStatCard key={i} />)
                  : liveAnalytics.recommendations.length > 0
                    ? liveAnalytics.recommendations.map((rec, i) => (
                      <LiveInsightCard key={rec.id} rec={rec} delay={0.1 + i * 0.07} />
                    ))
                    : (
                      <div className="rounded-2xl border border-dashed border-border/40 p-4 text-sm text-muted-foreground">
                        No live CCTV analytics yet. Upload footage from Registered Nodes to populate this panel.
                      </div>
                    )
                }
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
