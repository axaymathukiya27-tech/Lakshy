import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Smartphone, Sparkles } from 'lucide-react';

export default function UPIMarketingBanner() {
    const [isVisible, setIsVisible] = useState(false);
    const [isDismissed, setIsDismissed] = useState(false);

    useEffect(() => {
        // Show banner on every page reload
        const showTimer = setTimeout(() => {
            setIsVisible(true);
        }, 1000); // Show after 1 second

        // Auto-dismiss after 50 seconds
        const dismissTimer = setTimeout(() => {
            setIsVisible(false);
            setIsDismissed(true);
        }, 50000); // 50 seconds

        return () => {
            clearTimeout(showTimer);
            clearTimeout(dismissTimer);
        };
    }, []);

    const handleDismiss = () => {
        setIsVisible(false);
        setIsDismissed(true);
    };

    if (!isVisible || isDismissed) return null;

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 0, x: 100, scale: 0.9 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 100, scale: 0.9 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    className="fixed top-4 right-4 z-[100] max-w-sm bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 backdrop-blur-md border border-amber-300/50 shadow-2xl rounded-xl overflow-hidden"
                >
                    {/* Subtle shine effect */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] animate-[shimmer_3s_infinite] pointer-events-none" />
                    
                    <div className="relative px-5 py-4">
                        {/* Close button */}
                        <button
                            onClick={handleDismiss}
                            className="absolute right-3 top-3 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-amber-950/70 hover:text-amber-950 transition-all hover:scale-110"
                        >
                            <X size={16} strokeWidth={2} />
                        </button>

                        {/* Content */}
                        <div className="flex items-start gap-4 pr-8">
                            <div className="flex-shrink-0 mt-0.5 relative">
                                <div className="bg-white/30 p-2.5 rounded-xl backdrop-blur-sm">
                                    <Smartphone size={20} className="text-amber-950" />
                                </div>
                                <motion.div
                                    className="absolute -top-2 -right-2"
                                    animate={{
                                        rotate: [0, 360],
                                        scale: [1, 1.2, 1],
                                    }}
                                    transition={{
                                        duration: 2,
                                        repeat: Infinity,
                                        ease: "linear",
                                    }}
                                >
                                    <Sparkles size={14} className="text-amber-100" fill="currentColor" />
                                </motion.div>
                            </div>
                            <div className="text-left">
                                <p className="text-amber-950 font-cinzel text-base font-bold tracking-wide leading-tight">
                                    UPI Payments Accepted
                                </p>
                                <p className="text-amber-900/90 text-xs font-mono tracking-wide mt-1.5">
                                    GPay • PhonePe • Paytm & more
                                </p>
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
