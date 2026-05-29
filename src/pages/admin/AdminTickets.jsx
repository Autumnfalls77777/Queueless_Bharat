import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Ticket, Search, Filter, Loader2, Mail, Phone, Calendar, User, MessageSquare } from 'lucide-react';
import { nodeApiClient } from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';
import { format } from 'date-fns';
import { useToast } from '@/components/ui/use-toast';

export default function AdminTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const data = await nodeApiClient(ENDPOINTS.TICKETS.LIST);
      setTickets(data);
    } catch (err) {
      console.error('Failed to load tickets', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredTickets = tickets.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.subject?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const updateTicketStatus = async (id, newStatus) => {
    try {
      await nodeApiClient(ENDPOINTS.TICKETS.UPDATE_STATUS(id), {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      setTickets(tickets.map(t => t.id === id ? { ...t, status: newStatus } : t));
      toast({
        title: "Status Updated",
        description: `Ticket status has been changed to ${newStatus}.`,
      });
    } catch (err) {
      console.error('Failed to update status', err);
      toast({
        title: "Error",
        description: "Failed to update ticket status. Please try again.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3 mb-1.5"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{
                background: 'rgba(255,153,51,0.15)',
                border: '1px solid rgba(255,153,51,0.25)',
                boxShadow: '0 0 20px rgba(255,153,51,0.2)',
              }}
            >
              <Ticket className="text-[#FF9933]" size={20} />
            </div>
            <h1
              className="font-bold text-3xl text-white tracking-tight"
              style={{ fontFamily: 'Poppins, sans-serif' }}
            >
              Support Tickets
            </h1>
          </motion.div>
          <p className="text-sm text-white/40 ml-[52px]" style={{ fontFamily: 'Inter, sans-serif' }}>Manage user inquiries and support requests</p>
        </div>
      </div>

      <div 
        className="p-4 rounded-2xl flex items-center justify-between gap-4"
        style={{
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.08)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <div className="flex-1 max-w-md relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
          <input 
            type="text" 
            placeholder="Search by name, email, or subject..." 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl font-inter text-sm text-white outline-none focus:border-[#FF9933]/50 focus:bg-white/10 transition-colors placeholder:text-white/20"
          />
        </div>
        <button className="px-4 py-2 rounded-xl border border-white/10 flex items-center gap-2 text-sm font-inter text-white/60 hover:bg-white/5 hover:text-white transition-colors">
          <Filter size={16} /> Filter
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center h-64 gap-3 text-white/40">
          <Loader2 size={32} className="animate-spin text-[#FF9933]" />
          <p className="font-inter text-sm">Loading tickets...</p>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div 
          className="flex flex-col items-center justify-center h-64 gap-3 rounded-2xl border border-white/10 border-dashed"
          style={{ background: 'rgba(255,255,255,0.02)' }}
        >
          <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
            <Ticket size={24} className="text-white/40" />
          </div>
          <p className="font-inter text-sm text-white/40">No tickets found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-6">
          {filteredTickets.map((ticket, i) => (
            <motion.div 
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              key={ticket.id} 
              className="rounded-2xl p-5 relative overflow-hidden group"
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                backdropFilter: 'blur(12px)',
              }}
            >
              <div className="absolute top-0 right-0 w-40 h-40 bg-[#FF9933]/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />

              <div className="flex items-start justify-between relative z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#FF9933]/10 flex items-center justify-center border border-[#FF9933]/20">
                    <User size={18} className="text-[#FF9933]" />
                  </div>
                  <div>
                    <h3 className="font-poppins font-semibold text-white">{ticket.name}</h3>
                    <div className="flex items-center gap-3 font-inter text-xs text-white/40 mt-0.5">
                      <span className="flex items-center gap-1"><Mail size={12}/> {ticket.email}</span>
                      {ticket.phone && <span className="flex items-center gap-1"><Phone size={12}/> {ticket.phone}</span>}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase ${
                    ticket.status === 'OPEN' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                    ticket.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                    ticket.status === 'REJECTED' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                    ticket.status === 'HOLD' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' :
                    'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                  }`}>
                    {ticket.status}
                  </span>
                  <span className="flex items-center gap-1 font-inter text-[10px] text-white/30">
                    <Calendar size={10}/> {format(new Date(ticket.createdAt), 'MMM dd, h:mm a')}
                  </span>
                </div>
              </div>
              
              <div className="mt-4 bg-white/5 rounded-xl p-4 border border-white/10 relative z-10">
                {ticket.subject && <h4 className="font-poppins font-semibold text-sm text-white/90 mb-1.5">{ticket.subject}</h4>}
                <div className="flex items-start gap-2">
                  <MessageSquare size={14} className="text-white/40 mt-0.5 shrink-0" />
                  <p className="font-inter text-sm text-white/60 whitespace-pre-wrap">{ticket.message}</p>
                </div>
                {ticket.age && (
                  <div className="absolute top-4 right-4 bg-[#080F1E] px-2.5 py-1 rounded-lg text-[10px] font-semibold text-white/50 border border-white/10">
                    Age: {ticket.age}
                  </div>
                )}
              </div>
              
              <div className="mt-4 flex items-center gap-2 relative z-10 pt-4 border-t border-white/10">
                <span className="font-inter text-xs text-white/40 mr-auto">Change Status:</span>
                <button onClick={() => updateTicketStatus(ticket.id, 'APPROVED')} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors border border-emerald-500/20">
                  Approve
                </button>
                <button onClick={() => updateTicketStatus(ticket.id, 'HOLD')} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 transition-colors border border-purple-500/20">
                  Hold
                </button>
                <button onClick={() => updateTicketStatus(ticket.id, 'REJECTED')} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors border border-red-500/20">
                  Reject
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
