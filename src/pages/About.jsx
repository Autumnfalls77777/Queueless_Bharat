import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Shield, Zap, Brain, Eye, Users, Clock, Map,
  Server, Database, Cpu, Globe, ChevronRight, Sparkles,
  Camera, BarChart3, Bell, Smartphone, Heart, Target,
  CheckCircle2, Code2, Layers
} from 'lucide-react';

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { delay, duration: 0.5, ease: 'easeOut' },
});

const FEATURES = [
  {
    icon: Camera, color: '#FF9933', bg: '#FFF7ED',
    darkBg: 'rgba(255,153,51,0.15)',
    title: 'Live CCTV Crowd Detection',
    desc: 'YOLOv8-powered people counting from CCTV feeds gives you real-time crowd levels at any monitored office.',
  },
  {
    icon: Zap, color: '#1FA971', bg: '#F0FDF4',
    darkBg: 'rgba(31,169,113,0.15)',
    title: 'Virtual Token Booking',
    desc: 'Book your queue token from home. Get a time slot, skip the physical line, and arrive exactly when it\'s your turn.',
  },
  {
    icon: Brain, color: '#4F46E5', bg: '#EEF2FF',
    darkBg: 'rgba(79,70,229,0.15)',
    title: 'AI "Best Time to Visit"',
    desc: 'Machine learning models analyze historical and live data to recommend the optimal time for your visit.',
  },
  {
    icon: Map, color: '#0B1F3A', bg: '#EFF6FF',
    darkBg: 'rgba(96,165,250,0.15)',
    title: 'Interactive Live Map',
    desc: 'See every monitored office on an interactive map with live crowd badges, wait times, and distance estimates.',
  },
  {
    icon: Bell, color: '#E63946', bg: '#FEE2E2',
    darkBg: 'rgba(230,57,70,0.15)',
    title: 'Smart Alerts',
    desc: 'Get notified when the queue at your favourite office drops below your threshold. Never wait in line again.',
  },
  {
    icon: BarChart3, color: '#FF9933', bg: '#FEF3C7',
    darkBg: 'rgba(245,158,11,0.15)',
    title: 'Crowd Analytics & Forecasts',
    desc: 'Hourly and weekly crowd forecast charts powered by ML predictions, helping you plan your week ahead.',
  },
];

const STEPS = [
  { num: '01', icon: Camera, title: 'CCTV Captures', desc: 'Live footage from government offices is captured via RTSP streams or uploaded video files.' },
  { num: '02', icon: Cpu, title: 'AI Processes', desc: 'YOLOv8 detects and counts people in real-time. Crowd levels, wait times, and trends are computed instantly.' },
  { num: '03', icon: Globe, title: 'Data Flows', desc: 'Processed crowd data is pushed to the backend via REST APIs. Node.js & FastAPI services store and broadcast it.' },
  { num: '04', icon: Smartphone, title: 'Citizens See', desc: 'The React dashboard shows live crowd levels, AI predictions, and lets citizens book virtual tokens from home.' },
];

const TECH = [
  { name: 'React + Vite', desc: 'Frontend', icon: Code2, color: '#61DAFB' },
  { name: 'FastAPI', desc: 'Python Backend', icon: Server, color: '#009688' },
  { name: 'Node.js + Express', desc: 'CCTV Worker', icon: Layers, color: '#68A063' },
  { name: 'YOLOv8', desc: 'People Detection', icon: Eye, color: '#FF9933' },
  { name: 'PostgreSQL', desc: 'Database', icon: Database, color: '#336791' },
  { name: 'Redis', desc: 'Real-time Pub/Sub', icon: Zap, color: '#DC382D' },
];

export default function About() {
  return (
    <div className="w-full pb-12 flex flex-col items-center">
      {/* Hero */}
      <div className="w-full max-w-7xl hero-gradient px-4 md:px-8 py-8 md:py-14 md:rounded-3xl shadow-lg md:mx-4 lg:mx-8 relative overflow-hidden mb-8 md:mt-6 transition-colors">
        <div className="absolute top-0 right-0 w-60 h-60 rounded-full bg-saffron/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-40 h-40 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />

        <motion.div {...fadeUp()} className="relative z-10">
          <Link to="/profile" className="inline-flex items-center gap-1.5 text-white/50 hover:text-white/80 transition-colors mb-6 font-inter text-sm">
            <ArrowLeft size={16} /> Back to Profile
          </Link>

          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center border border-white/10">
              <Heart size={22} className="text-saffron" />
            </div>
            <div>
              <h1 className="font-poppins font-extrabold text-white text-2xl md:text-4xl tracking-tight leading-none">
                Queue-less <span className="text-saffron">BHARAT</span>
              </h1>
              <p className="font-inter text-xs text-white/50 mt-0.5">A Digital India Initiative</p>
            </div>
          </div>

          <p className="font-inter text-sm md:text-base text-white/70 leading-relaxed max-w-2xl">
            A real-time, AI-powered queue management system for Indian government offices, banks, hospitals, and public service centres. Citizens can see live crowd levels before leaving home, book virtual tokens, and get ML-powered recommendations.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            {['Hackathon Project', 'Open Source', 'Made in India 🇮🇳'].map((tag, i) => (
              <span key={i} className="px-3 py-1.5 rounded-full bg-white/10 border border-white/10 font-inter text-xs text-white/70">
                {tag}
              </span>
            ))}
          </div>
        </motion.div>
      </div>

      <div className="w-full max-w-7xl px-4 md:px-8 flex flex-col gap-10">

        {/* Mission Section */}
        <motion.section {...fadeUp(0.1)}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-xl bg-[#0B1F3A] dark:bg-white/10 flex items-center justify-center shadow-md">
              <Target size={16} className="text-saffron" />
            </div>
            <h2 className="font-poppins font-bold text-foreground text-lg">Our Mission</h2>
          </div>
          <div className="bg-card rounded-2xl p-6 card-shadow border border-border/20 transition-colors">
            <p className="font-inter text-sm text-foreground/80 leading-relaxed">
              Every day, millions of Indians waste hours standing in queues at government offices, hospitals, and banks.
              <strong className="text-foreground"> Queue-less Bharat</strong> aims to eliminate this by using
              <strong className="text-saffron"> AI and computer vision</strong> to provide real-time crowd intelligence directly to citizens' phones.
            </p>
            <p className="font-inter text-sm text-foreground/80 leading-relaxed mt-3">
              Our vision is a future where no citizen has to guess how crowded an office is. You check the app, see the live crowd level,
              book a virtual token, and arrive exactly when it's your turn — <em>saving hours every week</em>.
            </p>
          </div>
        </motion.section>

        {/* How It Works */}
        <motion.section {...fadeUp(0.15)}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-xl bg-[#0B1F3A] dark:bg-white/10 flex items-center justify-center shadow-md">
              <Sparkles size={16} className="text-saffron" />
            </div>
            <h2 className="font-poppins font-bold text-foreground text-lg">How It Works</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {STEPS.map((step, i) => (
              <motion.div
                key={i}
                {...fadeUp(0.2 + i * 0.08)}
                className="bg-card rounded-2xl p-5 card-shadow border border-border/20 relative overflow-hidden group hover:border-saffron/30 transition-all hover:shadow-lg"
              >
                <span className="absolute top-3 right-3 font-poppins font-extrabold text-4xl text-foreground/5 dark:text-white/5 select-none">
                  {step.num}
                </span>
                <div className="w-10 h-10 rounded-xl bg-saffron/10 flex items-center justify-center mb-3">
                  <step.icon size={20} className="text-saffron" />
                </div>
                <h3 className="font-poppins font-semibold text-sm text-foreground mb-1">{step.title}</h3>
                <p className="font-inter text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
                {i < STEPS.length - 1 && (
                  <ChevronRight size={16} className="text-saffron/40 absolute right-2 top-1/2 -translate-y-1/2 hidden lg:block" />
                )}
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Features Grid */}
        <motion.section {...fadeUp(0.2)}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-xl bg-[#0B1F3A] dark:bg-white/10 flex items-center justify-center shadow-md">
              <Zap size={16} className="text-saffron" />
            </div>
            <h2 className="font-poppins font-bold text-foreground text-lg">Key Features</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((feat, i) => (
              <motion.div
                key={i}
                {...fadeUp(0.25 + i * 0.06)}
                className="bg-card rounded-2xl p-5 card-shadow border border-border/20 hover:border-saffron/20 transition-all hover:shadow-lg group"
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center mb-3 shadow-sm transition-colors"
                  style={{ backgroundColor: `var(--feat-bg-${i})` }}
                >
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ backgroundColor: feat.bg }}>
                    <feat.icon size={20} style={{ color: feat.color }} />
                  </div>
                </div>
                <h3 className="font-poppins font-semibold text-sm text-foreground mb-1">{feat.title}</h3>
                <p className="font-inter text-xs text-muted-foreground leading-relaxed">{feat.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Tech Stack */}
        <motion.section {...fadeUp(0.25)}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-xl bg-[#0B1F3A] dark:bg-white/10 flex items-center justify-center shadow-md">
              <Code2 size={16} className="text-saffron" />
            </div>
            <h2 className="font-poppins font-bold text-foreground text-lg">Tech Stack</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {TECH.map((tech, i) => (
              <motion.div
                key={i}
                {...fadeUp(0.3 + i * 0.05)}
                className="bg-card rounded-2xl p-4 card-shadow border border-border/20 flex flex-col items-center text-center hover:border-saffron/20 transition-all hover:shadow-lg"
              >
                <div className="w-10 h-10 rounded-xl bg-foreground/5 dark:bg-white/10 flex items-center justify-center mb-2">
                  <tech.icon size={20} style={{ color: tech.color }} />
                </div>
                <p className="font-poppins font-semibold text-xs text-foreground">{tech.name}</p>
                <p className="font-inter text-xs text-muted-foreground mt-0.5">{tech.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Data Architecture Summary */}
        <motion.section {...fadeUp(0.3)}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-xl bg-[#0B1F3A] dark:bg-white/10 flex items-center justify-center shadow-md">
              <Layers size={16} className="text-saffron" />
            </div>
            <h2 className="font-poppins font-bold text-foreground text-lg">Architecture</h2>
          </div>
          <div className="bg-card rounded-2xl p-6 card-shadow border border-border/20 transition-colors">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { label: 'ML Service', port: ':8001', desc: 'YOLOv8 detection, crowd snapshots, hourly predictions', color: '#FF9933' },
                { label: 'FastAPI Backend', port: ':8000', desc: 'Auth, offices, queues, WebSocket real-time updates', color: '#1FA971' },
                { label: 'Node.js Worker', port: ':5001', desc: 'Polls ML API every 10s, writes crowd data to PostgreSQL', color: '#4F46E5' },
              ].map((svc, i) => (
                <div key={i} className="bg-background rounded-xl p-4 border border-border/20">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: svc.color }} />
                    <span className="font-poppins font-semibold text-sm text-foreground">{svc.label}</span>
                    <span className="font-mono text-xs text-muted-foreground ml-auto">{svc.port}</span>
                  </div>
                  <p className="font-inter text-xs text-muted-foreground leading-relaxed">{svc.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Values / Why */}
        <motion.section {...fadeUp(0.35)}>
          <div className="hero-gradient rounded-3xl p-6 md:p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-saffron/10 blur-3xl pointer-events-none" />
            <div className="relative z-10">
              <h2 className="font-poppins font-bold text-white text-lg mb-4">Why Queue-less Bharat?</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { icon: Clock, title: 'Save Time', desc: 'Citizens save an average of 2+ hours per government visit with virtual tokens and crowd intelligence.' },
                  { icon: Shield, title: 'Transparent', desc: 'Live CCTV-verified crowd data. No guesswork, no manipulation. What you see is what\'s actually happening.' },
                  { icon: Users, title: 'For Everyone', desc: 'Designed for Bharat — multilingual (EN/HI), mobile-first, works even on low-bandwidth connections.' },
                ].map((val, i) => (
                  <div key={i} className="bg-white/8 rounded-2xl p-4 border border-white/10">
                    <val.icon size={20} className="text-saffron mb-2" />
                    <h3 className="font-poppins font-semibold text-sm text-white mb-1">{val.title}</h3>
                    <p className="font-inter text-xs text-white/60 leading-relaxed">{val.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        {/* Footer */}
        <motion.div {...fadeUp(0.4)} className="text-center py-4">
          <p className="font-inter text-xs text-muted-foreground">
            Queue-less BHARAT v1.0 · Digital India Initiative · Made with <Heart size={12} className="inline text-red-500" /> for Bharat
          </p>
          <Link to="/profile" className="inline-flex items-center gap-1 mt-2 text-saffron font-inter text-sm font-medium hover:underline">
            <ArrowLeft size={14} /> Back to Profile
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
