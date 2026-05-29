import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Mail, ArrowLeft, Send, CheckCircle2, Loader2, Phone, User, Info, FileText } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { nodeApiClient } from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';

export default function HelpSupport() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    age: '',
    subject: '',
    message: ''
  });
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [errorMessage, setErrorMessage] = useState('');
  
  const { isAuthenticated, authChecked, user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      toast({
        title: "Requires Login First",
        description: "You must be logged in to create a support ticket.",
        variant: "destructive"
      });
      navigate('/auth', { replace: true });
    }
  }, [authChecked, isAuthenticated, navigate, toast]);

  useEffect(() => {
    if (user && formData.name === '') {
      setFormData(prev => ({
        ...prev,
        name: user.name || user.display_name || '',
        email: user.email || ''
      }));
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) return;
    
    setStatus('loading');
    setErrorMessage('');
    
    try {
      await nodeApiClient(ENDPOINTS.TICKETS.SUBMIT, {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      setStatus('success');
      setFormData({ name: '', email: '', phone: '', age: '', subject: '', message: '' });
    } catch (err) {
      console.error(err);
      setStatus('error');
      setErrorMessage(err.message || 'Failed to submit ticket. Please try again.');
    }
  };

  return (
    <div className="w-full pb-12 flex flex-col items-center">
      {/* Hero Header */}
      <div className="w-full max-w-7xl hero-gradient px-4 md:px-8 py-6 md:py-10 md:rounded-3xl shadow-lg md:mx-4 lg:mx-8 relative overflow-hidden mb-6 md:mt-6 transition-colors">
        <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-[#1FA971]/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />

        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="relative z-10">
          <Link to="/profile" className="inline-flex items-center gap-1.5 text-white/70 hover:text-white transition-colors mb-4 font-inter text-sm">
            <ArrowLeft size={16} /> Back to Profile
          </Link>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center border border-white/30 drop-shadow-md">
                <Info size={24} className="text-[#1FA971]" />
              </div>
              <div>
                <h1 className="font-poppins font-bold text-white text-xl md:text-2xl drop-shadow-sm uppercase tracking-wider">Help & Support</h1>
                <p className="font-inter text-xs text-white/80 mt-0.5">We're here to assist you with any issues.</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="w-full max-w-7xl px-4 flex flex-col gap-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Support Form */}
          <motion.div 
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="lg:col-span-8 bg-[#0B1F3A] border border-[#1FA971]/30 rounded-3xl p-6 md:p-10 card-shadow relative overflow-hidden"
          >
            {/* Cyberpunk inspired decorative dots */}
            <div className="absolute top-20 left-10 w-1.5 h-1.5 rounded-full bg-saffron shadow-[0_0_8px_rgba(255,153,51,0.8)]" />
            <div className="absolute top-40 right-20 w-1.5 h-1.5 rounded-full bg-[#1FA971] shadow-[0_0_8px_rgba(31,169,113,0.8)]" />
            <div className="absolute bottom-32 right-12 w-1 h-1 rounded-full bg-saffron shadow-[0_0_8px_rgba(255,153,51,0.8)]" />
            
            <h2 className="font-poppins font-bold text-[#1FA971] text-lg uppercase tracking-widest mb-8">Send Us A Message</h2>

            <form onSubmit={handleSubmit} className="flex flex-col gap-6 relative z-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col gap-2">
                  <label className="font-poppins text-xs font-bold text-white/80 uppercase tracking-wider">Your Name *</label>
                  <input required name="name" value={formData.name} onChange={handleChange}
                    className="bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 font-inter text-sm text-white outline-none focus:border-[#1FA971] focus:bg-white/10 transition-colors"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="font-poppins text-xs font-bold text-white/80 uppercase tracking-wider">Email Address *</label>
                  <input required type="email" name="email" value={formData.email} onChange={handleChange}
                    className="bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 font-inter text-sm text-white outline-none focus:border-[#1FA971] focus:bg-white/10 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col gap-2">
                  <label className="font-poppins text-xs font-bold text-white/80 uppercase tracking-wider">Mobile Number</label>
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange}
                    className="bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 font-inter text-sm text-white outline-none focus:border-[#1FA971] focus:bg-white/10 transition-colors"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="font-poppins text-xs font-bold text-white/80 uppercase tracking-wider">Age</label>
                  <input type="number" name="age" value={formData.age} onChange={handleChange} min="12" max="100"
                    className="bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 font-inter text-sm text-white outline-none focus:border-[#1FA971] focus:bg-white/10 transition-colors"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="font-poppins text-xs font-bold text-white/80 uppercase tracking-wider">Subject</label>
                <select name="subject" value={formData.subject} onChange={handleChange}
                  className="bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 font-inter text-sm text-white outline-none focus:border-[#1FA971] focus:bg-white/10 transition-colors appearance-none"
                  style={{ backgroundImage: 'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23FFFFFF%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 1rem top 50%', backgroundSize: '0.65rem auto' }}
                >
                  <option value="" disabled className="text-black">Select a subject</option>
                  <option value="Account Issue" className="text-black">Account Issue</option>
                  <option value="Booking Problem" className="text-black">Booking Problem</option>
                  <option value="Bug Report" className="text-black">Bug Report</option>
                  <option value="General Inquiry" className="text-black">General Inquiry</option>
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <label className="font-poppins text-xs font-bold text-white/80 uppercase tracking-wider">Message *</label>
                <textarea required name="message" value={formData.message} onChange={handleChange} rows="5"
                  className="bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 font-inter text-sm text-white outline-none focus:border-[#1FA971] focus:bg-white/10 transition-colors resize-none"
                />
              </div>
              
              {status === 'error' && (
                <p className="font-inter text-sm text-red-400 bg-red-500/10 p-3 rounded-lg border border-red-500/20">{errorMessage}</p>
              )}

              <button disabled={status === 'loading'}
                className="w-full mt-4 py-4 rounded-lg bg-[#1FA971] text-[#0B1F3A] font-poppins font-bold text-sm uppercase tracking-widest hover:bg-[#1FA971]/90 transition-all active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {status === 'loading' ? (
                  <><Loader2 size={18} className="animate-spin" /> SENDING...</>
                ) : status === 'success' ? (
                  <><CheckCircle2 size={18} /> SENT SUCCESSFULLY!</>
                ) : (
                  <><Send size={18} /> SEND MESSAGE</>
                )}
              </button>
            </form>
          </motion.div>

          {/* Right: Direct Contact Options */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
              className="bg-card rounded-2xl card-shadow border border-border/20 p-6 flex flex-col justify-center text-center items-center gap-4"
            >
              <div className="w-16 h-16 rounded-full bg-saffron/10 flex items-center justify-center">
                <Mail size={28} className="text-saffron" />
              </div>
              <div>
                <h3 className="font-poppins font-bold text-lg text-foreground mb-1">Email Us Directly</h3>
                <p className="font-inter text-sm text-muted-foreground leading-relaxed">
                  Prefer to use your own email client? You can reach out to our administration directly.
                </p>
              </div>
              <a href="mailto:prabaljaiswal69420@gmail.com" 
                className="w-full py-3 mt-2 rounded-xl bg-saffron/10 text-saffron font-poppins font-semibold text-sm hover:bg-saffron/20 transition-all"
              >
                prabaljaiswal69420@gmail.com
              </a>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
              className="bg-[#0B1F3A] rounded-2xl card-shadow p-6 flex flex-col gap-4 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-blue-500/20 blur-2xl pointer-events-none" />
              <h3 className="font-poppins font-bold text-lg text-white mb-2 relative z-10">What happens next?</h3>
              
              {[
                { icon: FileText, title: 'Ticket Created', desc: 'Your message securely enters our system.' },
                { icon: User, title: 'Agent Assigned', desc: 'A dedicated support agent reviews it.' },
                { icon: Phone, title: 'Resolution', desc: 'We will reach out to you directly via Email or Phone.' },
              ].map((step, i) => (
                <div key={i} className="flex items-start gap-3 relative z-10">
                  <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                    <step.icon size={14} className="text-[#60A5FA]" />
                  </div>
                  <div>
                    <p className="font-poppins font-semibold text-sm text-white">{step.title}</p>
                    <p className="font-inter text-xs text-white/60">{step.desc}</p>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>

        </div>
      </div>
    </div>
  );
}
