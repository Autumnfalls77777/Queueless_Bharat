import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { motion } from 'framer-motion';
import { Bell, Bookmark, Shield, ChevronRight,
  Moon, Sun, LogIn, Settings, Ticket, TrendingUp,
  HelpCircle, Info, ArrowRight, CheckCircle2, Zap, LogOut, MessageSquare
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { format } from 'date-fns';
import { ENDPOINTS } from '@/api/endpoints';
import { nodeApiClient } from '@/api/apiClient';
import { OFFICES } from '@/data/mockOffices';
import CrowdBadge from '@/components/ui/CrowdBadge';
import { useAuth } from '@/lib/AuthContext';
import { officePath } from '@/utils/routes';

const SAVED_OFFICES = OFFICES.slice(0, 3);

const RECENT_TOKENS = [
  { id: 'TK-2201', office: 'Aadhaar Seva Kendra', service: 'Address Update', date: 'Today', status: 'completed' },
  { id: 'TK-1984', office: 'SBI Main Branch', service: 'Loan Inquiry', date: 'Yesterday', status: 'completed' },
  { id: 'TK-1742', office: 'Passport Seva Kendra', service: 'Renewal', date: 'May 15', status: 'completed' },
];

const MENU_ITEMS = [
  { icon: Bell, label: 'Notification Preferences', path: '/alerts', color: '#FF9933' },
  { icon: Shield, label: 'Privacy & Security', path: '/privacy', color: '#4F46E5' },
  { icon: HelpCircle, label: 'Help & Support', path: '/support', color: '#1FA971' },
  { icon: Info, label: 'About Queue-less BHARAT', path: '/about', color: '#0B1F3A' },
];

function StatBadge({ value, label, color }) {
  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/10 flex flex-col items-center justify-center">
      <p className="font-poppins font-bold text-2xl" style={{ color }}>{value}</p>
      <p className="font-inter text-xs text-white/80 mt-1 text-center">{label}</p>
    </div>
  );
}

export default function Profile() {
  const [darkMode, setDarkMode] = useState(() => document.documentElement.classList.contains('dark'));
  const [tokens, setTokens] = useState(RECENT_TOKENS);
  const { user, isAuthenticated, logout } = useAuth();
  const isAdmin = isAuthenticated && user?.role === 'admin';
  const isGuest = !isAuthenticated;
  const { toast } = useToast();
  const [userTickets, setUserTickets] = useState([]);

  useEffect(() => {
    if (isAuthenticated && user?.email) {
      nodeApiClient(ENDPOINTS.TICKETS.USER_LIST(user.email))
        .then(setUserTickets)
        .catch(console.error);
    }
  }, [isAuthenticated, user]);

  const removeToken = (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    setTokens(tokens.filter(t => t.id !== id));
  };

  const toggleDarkMode = () => {
    const isDark = !darkMode;
    setDarkMode(isDark);
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  const { t } = useLanguage();

  const handleMenuClick = (e, path) => {
    if (isGuest && (path === '/support' || path === '/privacy')) {
      e.preventDefault();
      toast({
        title: "Requires Login First",
        description: "You must be logged in to access this page.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="w-full pb-12 flex flex-col items-center">
      {/* Header */}
      <div className="w-full max-w-7xl hero-gradient px-4 md:px-8 py-6 md:py-10 md:rounded-3xl shadow-lg md:mx-4 lg:mx-8 relative overflow-hidden mb-6 md:mt-6 transition-colors">
        <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-saffron/10 blur-3xl pointer-events-none" />

        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-2 border-white/20 hover:border-white/40 transition-colors flex items-center justify-center overflow-hidden">
                  <img src="/avatar.png" alt="Avatar" className="w-full h-full object-cover" />
                </div>
                {isGuest && (
                  <div className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-full bg-white text-[9px] font-poppins font-semibold text-[#0B1F3A]">
                    {t('profile.guestUser') === 'Guest User' ? 'Guest' : 'अतिथि'}
                  </div>
                )}
              </div>
              <div>
                <h2 className="font-poppins font-bold text-white text-lg">{isGuest ? t('profile.guestUser') : user?.name}</h2>
                <p className="font-inter text-white/50 text-xs mt-0.5">{isGuest ? t('profile.loginToPersonalize') : user?.email}</p>
              </div>
            </div>
            <Link to="/privacy" onClick={(e) => handleMenuClick(e, '/privacy')} className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center border border-white/10 hover:bg-white/20 transition-colors">
              <Settings size={16} className="text-white/80" />
            </Link>
          </div>

          {/* Stats row */}
          <div className="mt-8 grid grid-cols-3 gap-3 md:gap-4">
            <StatBadge value="3" label={t('profile.savedOffices')} color="#FF9933" />
            <StatBadge value="8" label={t('profile.tokensBooked')} color="#1FA971" />
            <StatBadge value="2h" label={t('profile.timeSaved')} color="#60A5FA" />
          </div>
        </motion.div>
      </div>

      <div className="w-full max-w-7xl px-4 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Login CTA for guest */}
            {isGuest && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card rounded-2xl p-4 card-shadow border border-saffron/20 transition-colors"
              >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-saffron/15 flex items-center justify-center shrink-0">
                <Zap size={18} className="text-saffron" />
              </div>
              <div className="flex-1">
                <p className="font-poppins font-semibold text-sm text-foreground">{t('profile.unlockFullExperience')}</p>
                <p className="font-inter text-xs text-muted-foreground mt-0.5 leading-relaxed">
                  {t('profile.unlockDesc')}
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <Link to="/auth" className="py-3 rounded-xl bg-primary text-primary-foreground font-poppins font-semibold text-sm hover:opacity-90 transition-all flex items-center justify-center gap-1.5">
                <LogIn size={14} />
                {t('profile.signIn')}
              </Link>
              <Link to="/auth" className="py-3 rounded-xl border-2 border-primary text-primary font-poppins font-semibold text-sm hover:bg-primary/10 transition-all flex items-center justify-center">
                {t('profile.signUp')}
              </Link>
            </div>
            <button className="w-full mt-2 py-2 text-center font-inter text-xs text-muted-foreground hover:text-foreground transition-colors">
              {t('profile.continueAsGuest')} →
            </button>
          </motion.div>
        )}

            {/* Saved Offices */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-card rounded-2xl card-shadow border border-border/20 transition-colors"
            >
          <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-border/20">
            <div className="flex items-center gap-2">
              <Bookmark size={15} className="text-[#4F46E5]" />
              <span className="font-poppins font-semibold text-sm">{t('profile.savedOffices')}</span>
            </div>
            <Link to="/map" className="text-xs font-inter text-saffron">{t('profile.viewAll')}</Link>
          </div>
          {SAVED_OFFICES.map((office, i) => (
            <Link key={office.id} to={officePath(office)}>
              <div className={`flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors ${i < SAVED_OFFICES.length - 1 ? 'border-b border-border/20' : ''}`}>
                <div className="w-9 h-9 rounded-xl bg-[#F0F4F8] flex items-center justify-center text-base shrink-0">
                  {['🪪', '🏦', '🚂'][i]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-inter font-medium text-sm text-foreground truncate">{t(`office.${office.name.replace(/\s+/g, '')}`) || office.name}</p>
                  <p className="font-inter text-xs text-muted-foreground">{t(`city.${office.city.replace(/\s+/g, '')}`) || office.city} • {office.distance}</p>
                </div>
                <CrowdBadge level={office.crowdLevel} size="xs" />
              </div>
            </Link>
          ))}
        </motion.div>

            {/* Recent Tokens */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="bg-card rounded-2xl card-shadow border border-border/20 transition-colors"
            >
              <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-border/20">
                <div className="flex items-center gap-2">
                  <Ticket size={15} className="text-[#FF9933]" />
                  <span className="font-poppins font-semibold text-sm">{t('profile.recentTokens')}</span>
                </div>
              </div>
              {tokens.map((token, i) => (
                <Link key={token.id} to={`/token/${token.id}`}>
                  <div className={`flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition-colors ${i < tokens.length - 1 ? 'border-b border-border/20' : ''}`}>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#1FA971]/10 flex items-center justify-center shrink-0">
                        <CheckCircle2 size={16} className="text-[#1FA971]" />
                      </div>
                      <div className="flex-1">
                        <p className="font-poppins font-semibold text-sm text-foreground">{t(`office.${token.office.replace(/\s+/g, '')}`) || token.office}</p>
                        <p className="font-inter text-xs text-muted-foreground mt-0.5">{t(`service.${token.service.replace(/\s+/g, '')}`) || token.service} • {t(`date.${token.date.replace(/\s+/g, '')}`) || token.date}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="font-inter text-xs font-medium text-muted-foreground">{token.id}</span>
                      <button onClick={(e) => removeToken(e, token.id)} className="text-[10px] text-red-500 font-semibold hover:underline">Clear</button>
                    </div>
                  </div>
                </Link>
              ))}
            </motion.div>

            {/* My Tickets */}
            {isAuthenticated && userTickets.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18 }}
                className="bg-card rounded-2xl card-shadow border border-border/20 transition-colors"
              >
                <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-border/20">
                  <div className="flex items-center gap-2">
                    <HelpCircle size={15} className="text-[#1FA971]" />
                    <span className="font-poppins font-semibold text-sm">Tickets</span>
                  </div>
                </div>
                {userTickets.map((ticket, i) => (
                  <div key={ticket.id} className={`flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition-colors ${i < userTickets.length - 1 ? 'border-b border-border/20' : ''}`}>
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-[#1FA971]/10 flex items-center justify-center shrink-0">
                        <MessageSquare size={16} className="text-[#1FA971]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-poppins font-semibold text-sm text-foreground truncate">{ticket.subject || "Support Request"}</p>
                        <p className="font-inter text-xs text-muted-foreground mt-0.5 truncate">{ticket.message}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0 ml-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase ${
                        ticket.status === 'OPEN' ? 'bg-amber-100 text-amber-700' :
                        ticket.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-700' :
                        ticket.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                        ticket.status === 'HOLD' ? 'bg-purple-100 text-purple-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {ticket.status}
                      </span>
                      <span className="font-inter text-[10px] font-medium text-muted-foreground">
                        {format(new Date(ticket.updatedAt || ticket.createdAt), 'MMM dd, h:mm a')}
                      </span>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </div>

          <div className="lg:col-span-4 flex flex-col gap-6">
            {/* Preferences */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-card rounded-2xl card-shadow border border-border/20 transition-colors"
            >
              <div className="px-4 pt-4 pb-3 border-b border-border/20">
                <span className="font-poppins font-semibold text-sm">{t('profile.preferences')}</span>
              </div>
              {/* Dark mode toggle */}
              <div className="flex items-center justify-between px-4 py-3.5 border-b border-border/20">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-card-foreground/5 flex items-center justify-center">
                    {darkMode ? <Moon size={15} className="text-foreground" /> : <Sun size={15} className="text-[#FF9933]" />}
                  </div>
                  <p className="font-inter text-sm text-foreground">Dark Mode</p>
                </div>
            <button
              onClick={toggleDarkMode}
              className={`relative w-11 h-6 rounded-full transition-colors ${darkMode ? 'bg-[#0B1F3A]' : 'bg-gray-200'}`}
            >
              <motion.div
                animate={{ x: darkMode ? 22 : 2 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm"
              />
            </button>
          </div>

          {MENU_ITEMS.map((item, i) => {
            const labels = {
              'Notification Preferences': t('profile.notificationPrefs'),
              'Privacy & Security': t('profile.privacySecurity'),
              'Help & Support': t('profile.helpSupport'),
              'About Queue-less BHARAT': t('profile.aboutApp'),
            };
            return (
              <Link key={item.label} to={item.path} onClick={(e) => handleMenuClick(e, item.path)}>
                <div className={`flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 transition-colors ${i < MENU_ITEMS.length - 1 ? 'border-b border-border/20' : ''}`}>
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: item.color + '15' }}>
                    <item.icon size={15} style={{ color: item.color }} />
                  </div>
                  <p className="flex-1 font-inter text-sm text-foreground">{labels[item.label] || item.label}</p>
                  <ChevronRight size={14} className="text-muted-foreground" />
                </div>
              </Link>
            )
          })}
        </motion.div>

        {isAdmin && (
          <Link to="/admin">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="flex items-center gap-3 p-4 bg-[#0B1F3A] rounded-2xl card-shadow"
            >
              <div className="w-10 h-10 rounded-xl bg-saffron/15 flex items-center justify-center">
                <TrendingUp size={18} className="text-saffron" />
              </div>
              <div className="flex-1">
                <p className="font-poppins font-semibold text-sm text-white">{t('profile.adminDashboard')}</p>
                <p className="font-inter text-xs text-white/40">{t('profile.officeMgmt')}</p>
              </div>
              <ArrowRight size={15} className="text-saffron" />
            </motion.div>
          </Link>
        )}

        {isAuthenticated && (
          <button
            onClick={() => logout(true)}
            className="w-full py-3.5 rounded-2xl border-2 border-red-500/20 bg-red-500/5 text-red-500 font-poppins font-semibold text-sm hover:bg-red-500/10 transition-all flex items-center justify-center gap-2 mt-2"
          >
            <LogOut size={16} />
            {t('profile.logout') === 'profile.logout' || !t('profile.logout') ? 'Log Out' : t('profile.logout')}
          </button>
        )}

        <p className="text-center font-inter text-xs text-muted-foreground py-4">
              {t('profile.footer')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
