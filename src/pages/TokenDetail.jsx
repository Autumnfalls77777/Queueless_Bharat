import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, MapPin, Users, Clock, CheckCircle } from 'lucide-react';
import { useOfficeStore } from '@/context/OfficeStoreContext';

export default function TokenDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { allOffices } = useOfficeStore();

  // Mock queue position details based on token ID
  const isFirst = id === 'TK-2201'; // just for demo purpose
  const usersInFront = isFirst ? 0 : 4;
  
  // Find an office or mock it
  const office = allOffices[0] || {
    name: 'Aadhaar Seva Kendra',
    address: 'Connaught Place, Block A, New Delhi - 110001',
    city: 'New Delhi',
    avgWait: 15,
  };

  return (
    <div className="bg-background min-h-screen pb-8 flex flex-col items-center">
      {/* Header */}
      <div className="w-full max-w-7xl mt-4 mx-4 md:mt-6 hero-gradient px-4 md:px-8 py-6 md:py-8 rounded-3xl shadow-lg relative overflow-hidden transition-colors">
        <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-saffron/8 blur-3xl pointer-events-none" />
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center mb-6 hover:bg-white/20 transition-all z-10 relative"
        >
          <ArrowLeft size={18} className="text-white" />
        </button>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-md">
                <CheckCircle size={20} className="text-white" />
              </div>
              <div>
                <p className="font-poppins font-bold text-white text-xl">Token {id}</p>
                <p className="font-inter text-white/70 text-xs">Confirmed & Active</p>
              </div>
            </div>
            
            <button 
              onClick={() => {
                alert('Token Cancelled');
                navigate('/profile');
              }}
              className="px-3 py-1.5 bg-red-500/20 text-red-100 hover:bg-red-500/40 hover:text-white rounded-lg border border-red-500/30 transition-colors font-poppins font-semibold text-xs"
            >
              Cancel
            </button>
          </div>
        </motion.div>
      </div>

      <div className="w-full max-w-7xl px-4 mt-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-3xl p-6 md:p-8 card-shadow border border-border/20 max-w-md mx-auto"
        >
          {/* Queue Status */}
          <div className="text-center pb-6 border-b border-border/20">
            {usersInFront === 0 ? (
              <div>
                <p className="font-poppins font-bold text-3xl text-emerald-600 mb-1">It's Your Turn!</p>
                <p className="font-inter text-sm text-muted-foreground">Please proceed to the counter</p>
              </div>
            ) : (
              <div>
                <p className="font-poppins font-bold text-5xl text-foreground mb-2">{usersInFront}</p>
                <p className="font-inter text-sm font-semibold text-foreground">People ahead of you</p>
                <p className="font-inter text-xs text-muted-foreground mt-1">Est. wait ~{usersInFront * 5} min</p>
              </div>
            )}
          </div>

          {/* Office Info */}
          <div className="pt-6 space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-saffron/10 flex items-center justify-center shrink-0">
                <MapPin size={16} className="text-saffron" />
              </div>
              <div>
                <p className="font-poppins font-semibold text-sm text-foreground">{office.name}</p>
                <p className="font-inter text-xs text-muted-foreground mt-1 leading-relaxed">{office.address}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#0B1F3A]/10 flex items-center justify-center shrink-0">
                <Users size={16} className="text-[#0B1F3A]" />
              </div>
              <div>
                <p className="font-poppins font-semibold text-sm text-foreground">General Service</p>
                <p className="font-inter text-xs text-muted-foreground mt-1 leading-relaxed">Please keep your documents ready</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
