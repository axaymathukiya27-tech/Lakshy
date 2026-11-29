import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ArrowLeft, MapPin, Phone, Building2, Hotel, Info, Search, Filter, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { getAccommodations } from '../api.js';

export default function AccommodationPage({ onBack }) {
  const [accommodations, setAccommodations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const headerRef = useRef(null);
  const cardsRef = useRef(null);

  useEffect(() => {
    setLoading(true);
    getAccommodations()
      .then(res => {
        setAccommodations(res.data.accommodations || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to fetch accommodations:', err);
        setError(err.message || 'Could not connect to the server');
        setLoading(false);
      });

    const tl = gsap.timeline();
    tl.fromTo(headerRef.current, 
      { y: -50, opacity: 0 }, 
      { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }
    );
  }, []);

  const filteredData = useMemo(() => {
    return accommodations.filter(item => {
      const matchesFilter = filter === 'All' || item.Category === filter;
      const matchesSearch = (item.Name || '').toLowerCase().includes(search.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [accommodations, filter, search]);

  const handleCall = (number) => {
    if (!number) return;
    const numStr = String(number);
    window.open(`tel:${numStr.replace(/\s/g, '')}`, '_self');
  };

  const accentColor = "amber"; // Matching the general heritage/modern vibe

  return (
    <div className="min-h-screen bg-[#050505] text-white font-oxanium selection:bg-amber-500/30">
      {/* Background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-amber-500/5 blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-blue-500/5 blur-[120px]" />
      </div>

      {/* Header */}
      <div ref={headerRef} className="sticky top-0 z-30 backdrop-blur-xl bg-black/60 border-b border-white/10 py-5 px-6 md:px-12 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xl shadow-black/50">
        <div className="flex items-center gap-6">
          <button 
            onClick={onBack}
            className="group flex items-center justify-center w-10 h-10 rounded-full border border-white/10 hover:border-amber-500/40 hover:bg-amber-500/5 transition-all duration-300"
          >
            <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          </button>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold font-cinzel tracking-widest text-amber-500 drop-shadow-[0_0_10px_rgba(245,158,11,0.3)]">ACCOMMODATION</h1>
            <p className="text-[10px] uppercase tracking-[0.4em] text-stone-400 font-medium">Stay nearby during Lakshya 2026</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative w-full sm:w-72 group">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-500/50 group-focus-within:text-amber-500 transition-colors" />
            <input 
              type="text"
              placeholder="Search by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white/10 border border-white/20 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-amber-500/50 focus:bg-white/[0.15] transition-all placeholder:text-stone-500"
            />
          </div>

          {/* Filters */}
          <div className="flex bg-white/10 border border-white/20 rounded-xl p-1 w-full sm:w-auto backdrop-blur-sm">
            {['All', 'PG', 'Hotel'].map((type) => (
              <button
                key={type}
                onClick={() => setFilter(type)}
                className={`flex-1 sm:px-6 py-2 rounded-lg text-[10px] font-black tracking-widest uppercase transition-all duration-300 ${
                  filter === type 
                    ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.4)]' 
                    : 'text-stone-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-12 py-10">
        <AnimatePresence mode="popLayout">
          {loading ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-20"
            >
              <div className="w-12 h-12 border-2 border-amber-500/20 border-t-amber-500 rounded-full animate-spin mb-4" />
              <p className="font-cinzel text-xs tracking-[0.3em] text-amber-500/60 uppercase">Fetching Stay Details...</p>
            </motion.div>
          ) : error ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-20 text-center"
            >
              <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4 border border-red-500/20">
                <AlertTriangle size={32} className="text-red-500" />
              </div>
              <h3 className="font-cinzel text-xl text-red-400 mb-2 uppercase tracking-widest">Connection Error</h3>
              <p className="text-stone-500 text-sm mb-6 max-w-md">{error}. Please ensure the backend server is running.</p>
              <button 
                onClick={() => window.location.reload()}
                className="px-6 py-2 bg-white/5 border border-white/10 hover:bg-white/10 rounded-lg text-xs uppercase tracking-widest transition-colors"
              >
                Try Again
              </button>
            </motion.div>
          ) : filteredData.length > 0 ? (
            <motion.div 
              layout
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filteredData.map((item, idx) => (
                <motion.div
                  key={item.Name}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.4, delay: idx * 0.05 }}
                  className="group relative overflow-hidden rounded-2xl border border-white/20 bg-zinc-900/60 backdrop-blur-md p-7 hover:border-amber-500 hover:bg-zinc-800 transition-all duration-500"
                >
                  <div className="absolute top-0 right-0 p-5 opacity-20 group-hover:opacity-100 group-hover:text-amber-500 transition-all transform group-hover:scale-110 group-hover:-rotate-12 duration-700">
                    {item.Category === 'Hotel' ? <Hotel size={56} /> : <Building2 size={56} />}
                  </div>

                  <div className="relative z-10">
                    <div className="flex items-start justify-between mb-4">
                       <span className={`px-3 py-1.5 rounded-md text-[10px] uppercase font-black tracking-[0.25em] ${
                        item.Category === 'Hotel' 
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' 
                          : 'bg-amber-500 text-black shadow-lg shadow-amber-900/40'
                      }`}>
                        {item.Category}
                      </span>
                      {item.Distance && item.Distance !== '-' && (
                        <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-100 font-black">
                          <MapPin size={12} className="text-amber-500" />
                          {item.Distance} AWAY
                        </div>
                      )}
                    </div>

                    <h3 className="text-2xl md:text-3xl font-black mb-6 font-cinzel text-white group-hover:text-amber-500 transition-colors uppercase leading-tight min-h-[4rem] tracking-wider drop-shadow-md">
                      {item.Name}
                    </h3>

                    <div className="space-y-5 mb-8">
                      <div className="flex items-center justify-between text-sm border-b border-white/20 pb-3">
                        <span className="text-amber-500 uppercase tracking-[0.2em] font-black">Price</span>
                        <span className="font-black text-white text-lg tracking-tight">{item.Price}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm border-b border-white/20 pb-3">
                        <span className="text-amber-500 uppercase tracking-[0.2em] font-black">Availability</span>
                        <span className="font-black text-white text-lg tracking-tight">{item.Availability || 'TBA'}</span>
                      </div>
                      
                      {item.Rules && (
                        <div className="flex flex-col gap-3 mt-4">
                          <span className="text-xs text-amber-400 uppercase font-black tracking-[0.3em] flex items-center gap-2">
                            <Info size={14} /> Rules / Details
                          </span>
                          <div className="bg-black/60 border border-white/10 rounded-xl p-4 shadow-inner">
                            <p className="text-sm text-zinc-100 leading-relaxed font-bold">
                              {item.Rules}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => handleCall(item.Contact)}
                      disabled={!item.Contact}
                      className={`w-full flex items-center justify-center gap-3 py-4 rounded-xl font-black text-xs uppercase tracking-[0.4em] transition-all duration-300 ${
                        item.Contact 
                          ? 'bg-amber-500 text-black border-2 border-amber-600 hover:bg-white hover:text-black hover:border-white shadow-[0_10px_30px_rgba(245,158,11,0.3)] active:scale-[0.98]' 
                          : 'bg-zinc-800 text-zinc-600 border border-white/10 cursor-not-allowed opacity-50'
                      }`}
                    >
                      <Phone size={16} fill="currentColor" />
                      {item.Contact ? 'Contact Now' : 'No Contact Provided'}
                    </button>
                  </div>

                  {/* Decorative corner glow */}
                  <div className={`absolute -bottom-10 -right-10 w-20 h-20 rounded-full blur-[40px] opacity-0 group-hover:opacity-20 transition-opacity duration-500 ${
                    item.Category === 'Hotel' ? 'bg-blue-500' : 'bg-amber-500'
                  }`} />
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-20 opacity-40"
            >
              <Search size={48} className="mb-4" />
              <p className="font-cinzel tracking-widest">No matching accommodation found</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Footer Spacing */}
      <div className="h-24 md:hidden" />
    </div>
  );
}
