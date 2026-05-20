import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { TrendingUp, TrendingDown, Download } from 'lucide-react';
import { HOURLY_CROWD_DATA, WEEKLY_CROWD_DATA, ANALYTICS_OVERVIEW } from '@/data/mockAnalytics';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-[#0B1F3A] text-white text-xs px-3 py-2.5 rounded-xl shadow-xl font-inter">
        <p className="font-semibold mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }}>{p.name}: {p.value}</p>
        ))}
      </div>
    );
  }
  return null;
};

const KPI_CARDS = [
  { label: 'Peak Hour Today', value: '11:00 AM', change: 'Same as yesterday', up: null },
  { label: 'Busiest Day', value: 'Thursday', change: '42% above average', up: false },
  { label: 'Completion Rate', value: '91.4%', change: '+2.1% this week', up: true },
  { label: 'Drop-off Rate', value: '8.6%', change: '-1.2% improvement', up: true },
];

export default function AdminAnalytics() {
  const [period, setPeriod] = useState('week');

  return (
    <div className="p-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-poppins font-bold text-2xl text-foreground">Analytics</h1>
          <p className="font-inter text-xs text-muted-foreground">Performance overview for Aadhaar Seva Kendra, Delhi</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-1 bg-white rounded-xl p-1 border border-border">
            {['week', 'month', 'quarter'].map(p => (
              <button key={p} onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-lg font-inter text-xs capitalize transition-all focus:outline-none ${period === p ? 'bg-[#0B1F3A] text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                aria-pressed={period === p}>
                {p}
              </button>
            ))}
          </div>
          <button className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-white font-inter text-xs hover:bg-gray-50 transition-all focus:outline-none">
            <Download size={13} /> Export
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {KPI_CARDS.map((kpi, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            className="bg-white rounded-2xl p-5 card-shadow">
            <p className="font-inter text-xs text-muted-foreground mb-2">{kpi.label}</p>
            <p className="font-poppins font-bold text-2xl text-foreground">{kpi.value}</p>
            <div className="flex items-center gap-1 mt-1">
              {kpi.up === true && <TrendingUp size={10} className="text-trust-green" />}
              {kpi.up === false && <TrendingDown size={10} className="text-error-red" />}
              <p className={`font-inter text-xs ${kpi.up === true ? 'text-trust-green' : kpi.up === false ? 'text-error-red' : 'text-muted-foreground'}`}>
                {kpi.change}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-2xl p-5 card-shadow">
          <h3 className="font-poppins font-semibold text-base mb-1">Hourly Crowd Distribution</h3>
          <p className="font-inter text-xs text-muted-foreground mb-4">Today — Actual vs Predicted</p>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={HOURLY_CROWD_DATA}>
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF9933" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#FF9933" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1FA971" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#1FA971" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
              <XAxis dataKey="time" tick={{ fontSize: 9, fill: '#9CA3AF', fontFamily: 'Inter' }} axisLine={false} tickLine={false} interval={3} />
              <YAxis tick={{ fontSize: 9, fill: '#9CA3AF', fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="crowd" name="Actual" stroke="#FF9933" strokeWidth={2} fill="url(#g1)" dot={false} />
              <Area type="monotone" dataKey="predicted" name="Predicted" stroke="#1FA971" strokeWidth={1.5} strokeDasharray="4 2" fill="url(#g2)" dot={false} />
              <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'Inter' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-2xl p-5 card-shadow">
          <h3 className="font-poppins font-semibold text-base mb-1">Weekly Token Volume</h3>
          <p className="font-inter text-xs text-muted-foreground mb-4">Total tokens issued per day</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={WEEKLY_CROWD_DATA} barSize={24}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#9CA3AF', fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 9, fill: '#9CA3AF', fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="tokens" name="Tokens" radius={[6, 6, 0, 0]} fill="#0B1F3A" />
              <Bar dataKey="peak" name="Peak Crowd" radius={[6, 6, 0, 0]} fill="#FF9933" opacity={0.6} />
              <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'Inter' }} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Line Chart - Wait Times */}
      <div className="bg-white rounded-2xl p-5 card-shadow">
        <h3 className="font-poppins font-semibold text-base mb-1">Average Wait Time Trend</h3>
        <p className="font-inter text-xs text-muted-foreground mb-4">Per hour throughout the day</p>
        <ResponsiveContainer width="100%" height={160}>
          <LineChart data={HOURLY_CROWD_DATA.map(d => ({ ...d, waitTime: Math.round(d.crowd * 0.35) }))}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
            <XAxis dataKey="time" tick={{ fontSize: 9, fill: '#9CA3AF', fontFamily: 'Inter' }} axisLine={false} tickLine={false} interval={2} />
            <YAxis tick={{ fontSize: 9, fill: '#9CA3AF', fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey="waitTime" name="Avg Wait (min)" stroke="#4F46E5" strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}