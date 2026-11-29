import { motion, AnimatePresence } from 'framer-motion';
import { CreditCard, Smartphone, Building2, X, Zap, Sparkles } from 'lucide-react';

export default function PaymentMethodsModal({ isOpen, onClose, onProceed }) {
    if (!isOpen) return null;

    const paymentMethods = [
        {
            id: 'cards',
            name: 'Cards',
            icon: CreditCard,
            description: 'Credit, Debit & Prepaid Cards',
            featured: false
        },
        {
            id: 'netbanking',
            name: 'Netbanking',
            icon: Building2,
            description: 'All major banks supported',
            featured: false
        },
        {
            id: 'upi',
            name: 'UPI',
            icon: Smartphone,
            description: 'GPay, PhonePe, Paytm & more',
            featured: true
        }
    ];

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                    />

                    {/* Modal Content */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ duration: 0.2 }}
                        className="relative w-full max-w-md bg-gradient-to-br from-stone-900 via-stone-800 to-stone-900 border border-amber-500/30 rounded-2xl shadow-2xl shadow-amber-900/20 overflow-hidden"
                    >
                        {/* Header */}
                        <div className="relative px-6 py-5 border-b border-amber-500/20 bg-gradient-to-r from-amber-900/20 to-transparent">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="font-cinzel text-xl font-bold text-amber-100 tracking-wide">
                                        Choose Payment Method
                                    </h2>
                                    <p className="text-xs text-amber-200/60 font-mono mt-1">
                                        Secure payment via Razorpay
                                    </p>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="p-2 rounded-lg text-amber-400/60 hover:text-amber-200 hover:bg-white/5 transition-all"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Payment Methods */}
                        <div className="p-6 space-y-4">
                            {paymentMethods.map((method) => (
                                <button
                                    key={method.id}
                                    onClick={() => {
                                        onProceed(method.id);
                                        onClose();
                                    }}
                                    className={`relative w-full p-4 rounded-xl border-2 transition-all duration-300 group
                                        ${method.featured 
                                            ? 'border-amber-500/50 bg-gradient-to-br from-amber-900/30 to-amber-950/30 hover:border-amber-400 hover:from-amber-800/40 hover:to-amber-950/40' 
                                            : 'border-stone-700/50 bg-stone-900/30 hover:border-amber-500/30 hover:bg-stone-800/40'
                                        }
                                    `}
                                >
                                    {/* Featured Badge */}
                                    {method.featured && (
                                        <div className="absolute -top-3 -right-3">
                                            <div className="flex items-center gap-1 px-3 py-1 bg-gradient-to-r from-amber-500 to-amber-600 rounded-full shadow-lg shadow-amber-500/30">
                                                <Zap size={12} className="text-white" />
                                                <span className="text-[10px] font-bold text-white font-oxanium tracking-wider uppercase">
                                                    Popular
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Content */}
                                    <div className="flex items-center gap-4">
                                        <div className={`p-3 rounded-xl ${
                                            method.featured 
                                                ? 'bg-amber-500/20 text-amber-400' 
                                                : 'bg-stone-800/50 text-stone-400 group-hover:text-amber-400'
                                        } transition-colors`}>
                                            {method.featured ? (
                                                <div className="relative">
                                                    <method.icon size={24} />
                                                    <motion.div
                                                        className="absolute -top-1 -right-1"
                                                        animate={{
                                                            rotate: [0, 360],
                                                        }}
                                                        transition={{
                                                            duration: 2,
                                                            repeat: Infinity,
                                                            ease: "linear",
                                                        }}
                                                    >
                                                        <Sparkles size={12} className="text-amber-200" />
                                                    </motion.div>
                                                </div>
                                            ) : (
                                                <method.icon size={24} />
                                            )}
                                        </div>
                                        <div className="flex-1 text-left">
                                            <div className="flex items-center gap-2">
                                                <h3 className={`font-cinzel font-bold text-base ${
                                                    method.featured ? 'text-amber-200' : 'text-stone-200 group-hover:text-amber-100'
                                                } transition-colors`}>
                                                    {method.name}
                                                </h3>
                                                {method.featured && (
                                                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/30 text-[10px] font-bold text-amber-400 font-oxanium tracking-wider uppercase">
                                                        Recommended
                                                    </span>
                                                )}
                                            </div>
                                            <p className={`text-xs mt-1 ${
                                                method.featured ? 'text-amber-300/70' : 'text-stone-500 group-hover:text-stone-400'
                                            } transition-colors`}>
                                                {method.description}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Hover Glow Effect */}
                                    {method.featured && (
                                        <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-amber-500/10 via-transparent to-amber-500/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                                    )}
                                </button>
                            ))}
                        </div>

                        {/* Footer */}
                        <div className="px-6 py-4 border-t border-amber-500/20 bg-stone-900/30">
                            <div className="flex items-center justify-center gap-2 text-[10px] text-stone-500 font-mono">
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                </svg>
                                <span>256-bit SSL Encrypted • 100% Secure</span>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
