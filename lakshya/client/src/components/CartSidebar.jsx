import { useRef, useEffect } from 'react';
import { X, Trash2, ArrowRight, ShoppingCart, Zap } from 'lucide-react';
import gsap from 'gsap';
import PricingDisplay from './PricingDisplay';
import { calculatePrice } from '../lib/pricingCalculator';

export default function CartSidebar({ cart, onClose, removeFromCart, onCheckout }) {
    const sidebarRef = useRef(null);
    const backdropRef = useRef(null);

    useEffect(() => {
        const tl = gsap.timeline();
        tl.fromTo(backdropRef.current, { opacity: 0 }, { opacity: 1, duration: 0.3 })
          .fromTo(sidebarRef.current, { x: '100%' }, { x: '0%', duration: 0.4, ease: 'power3.out' }, '-=0.2');
    }, []);

    const handleClose = () => {
        const tl = gsap.timeline({ onComplete: onClose });
        tl.to(sidebarRef.current, { x: '100%', duration: 0.3, ease: 'power3.in' })
          .to(backdropRef.current, { opacity: 0, duration: 0.2 }, '-=0.1');
    };

    // Compute a frontend preview total (display only — backend is authoritative at checkout).
    // For team events we use minMembers as the estimate since actual count isn't known yet.
    const previewTotal = cart.reduce((sum, item) => {
        const ev = item.event;
        const partConfig = ev.participationConfig;

        // Estimate member count using minMembers for team events
        const isTeam = partConfig?.mode === 'team' || partConfig?.mode === 'both' || ev.eventType === 'team';
        const estimatedCount = isTeam
            ? (partConfig?.minMembers || ev.teamSizeMin || 2)
            : 1;

        const regMode = isTeam ? 'team' : 'individual';
        const clientPrice = calculatePrice(ev.pricingConfig, estimatedCount, regMode);
        
        return sum + clientPrice.amount;
    }, 0);


    const hasItems = cart.length > 0;

    return (
        <div className="fixed inset-0 z-50 flex justify-end">
            <div 
                ref={backdropRef} 
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={handleClose}
            />

            <div 
                ref={sidebarRef} 
                className="relative w-full max-w-md h-full bg-[#0a0f18] border-l border-blue-900/30 shadow-2xl flex flex-col pt-safe"
            >
                {/* Header */}
                <div className="p-6 border-b border-white/5">
                    <div className="flex items-center justify-between mb-2">
                        <h2 className="text-xl font-cinzel text-cyan-300 flex items-center gap-2">
                            <Zap size={20} className="text-blue-500"/> Registration Desk
                        </h2>
                        <button onClick={handleClose} className="p-2 rounded-full hover:bg-white/5 text-blue-200/50 hover:text-white transition-colors">
                            <X size={20} />
                        </button>
                    </div>
                    <p className="text-[10px] text-blue-200/40 uppercase tracking-[0.2em] font-mono">Review your selected events before proceeding to registration.</p>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 scrollbar-custom">
                    {!hasItems ? (
                        <div className="h-full flex flex-col items-center justify-center text-center opacity-60">
                            <ShoppingCart size={48} className="text-white/20 mb-4" />
                            <p className="font-cinzel text-lg mb-2 text-white/70">Your desk is empty</p>
                            <p className="text-sm font-light text-white/50 max-w-[200px]">Add events from the arena to begin registration.</p>
                            <button 
                                onClick={handleClose}
                                className="mt-6 px-6 py-2 border border-blue-800/40 rounded text-sm text-blue-300/80 hover:bg-blue-900/20 transition-all font-cinzel"
                            >
                                Browse Events
                            </button>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            {cart.map((item, i) => {
                                const ev = item.event;
                                const partConfig = ev.participationConfig;
                                const partMode = partConfig?.mode || (ev.eventType === 'team' ? 'team' : 'individual');

                                return (
                                    <div 
                                        key={item.eventId}
                                        className="bg-white/[0.02] border border-white/10 rounded-xl p-4 flex gap-4 transition-all hover:bg-white/[0.04]"
                                        style={{ animation: `slideUp 0.4s ease-out ${i * 0.1}s both` }}
                                    >
                                        <div className="flex-1">
                                            <div className="flex items-start justify-between mb-1">
                                                <h3 className="font-medium text-xl text-blue-100">{ev.title || ev.name}</h3>
                                                <button 
                                                    onClick={() => removeFromCart(item.eventId)}
                                                    className="text-red-400/60 hover:text-red-400 p-1 -mr-1 -mt-1 transition-colors"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                            <div className="flex items-center gap-3 mb-3">
                                                <span className="text-[10px] uppercase tracking-widest font-mono text-white/40 bg-white/5 px-2 py-0.5 rounded">
                                                    {partMode === 'team' ? 'Team Event' : partMode === 'both' ? 'Individual / Team' : 'Solo Event'}
                                                </span>
                                                <span className="text-[10px] uppercase tracking-widest font-mono text-amber-500/70">
                                                    {ev.category === 'flagship' ? 'Flagship' : 'General'}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between mt-auto pt-2 border-t border-white/5">
                                                <span className="text-xs text-blue-200/50 font-light flex items-center gap-1"><Zap size={12}/> Pricing</span>
                                                <PricingDisplay event={ev} compact />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Footer */}
                {hasItems && (
                    <div className="p-6 border-t border-white/10 bg-black/40 backdrop-blur-md">
                        <div className="mb-4">
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-sm font-cinzel text-white/60 uppercase tracking-widest">Min. Estimate</span>
                                <span className="text-2xl font-mono text-blue-300 font-medium">
                                    {previewTotal > 0 ? `₹${previewTotal}` : 'Free'}
                                </span>
                            </div>
                            <p className="text-[10px] text-blue-200/30 leading-tight">Based on minimum team size. Final total is calculated by the server at checkout based on your actual team size and pricing rules.</p>
                        </div>

                        <button 
                            onClick={onCheckout}
                            className="w-full relative group overflow-hidden rounded-lg p-[1px]"
                        >
                            <span className="absolute inset-0 bg-gradient-to-r from-blue-600 to-cyan-400 opacity-80 group-hover:opacity-100 transition-opacity" />
                            <div className="relative bg-black/50 backdrop-blur-sm group-hover:bg-transparent transition-colors px-6 py-4 rounded-lg flex items-center justify-center gap-2">
                                <span className="font-cinzel font-bold text-sm tracking-widest uppercase text-white">Proceed to Checkout</span>
                                <ArrowRight size={16} className="text-white group-hover:translate-x-1 transition-transform" />
                            </div>
                        </button>
                    </div>
                )}
            </div>
            
            <style>{`
                @keyframes slideUp {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>
    );
}
