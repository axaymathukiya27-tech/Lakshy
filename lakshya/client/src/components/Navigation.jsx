import { useState, useEffect } from 'react';
import {
    Home, Landmark, Layers, Calendar, Briefcase, Users, 
    HelpCircle, UserCircle, ShoppingCart, Trophy,
    Hotel
} from 'lucide-react';

const ShieldUser = ({ size = 20, className = "" }) => (
    <svg 
        width={size} height={size} 
        viewBox="0 0 24 24" fill="none" 
        stroke="currentColor" strokeWidth="2" 
        strokeLinecap="round" strokeLinejoin="round" 
        className={className}
    >
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
        <path d="M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
        <path d="M7 18a5 5 0 0 1 10 0" />
    </svg>
);

const icons = [Home, Landmark, Layers, Calendar, Briefcase, Users, HelpCircle];

const ERA_COLORS = {
    heritage: 'rgba(201,147,58',
    transformation: 'rgba(245,158,11',
    modern: 'rgba(59,130,246',
};

const ERA_ACTIVE = {
    heritage: 'from-amber-500 via-yellow-400 to-amber-600',
    transformation: 'from-amber-500 via-orange-400 to-blue-600',
    modern: 'from-blue-500 via-cyan-400 to-blue-600',
};

const ERA_LABELS = {
    0: 'heritage', 1: 'heritage',
    2: 'transformation', 3: 'transformation',
    4: 'modern', 5: 'modern', 6: 'modern',
};

export default function Navigation({ scenes, activeScene, onNavigate, isTransitioning, currentEra, currentUser, cartCount = 0, onProfile, onLogin, onCart, onAccommodation, registrationStatus, isTester = false }) {
    const eraColor = ERA_COLORS[currentEra];
    const isLoggedIn = !!currentUser;
    const [showInitialPopup, setShowInitialPopup] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => setShowInitialPopup(false), 2000);
        return () => clearTimeout(timer);
    }, []);

    const AuthButton = () => isLoggedIn ? (
        <button
            onClick={onProfile}
            className="group relative w-10 h-10 flex items-center justify-center rounded-sm bg-stone-900/50 border border-stone-700/30 hover:bg-stone-800/60 hover:border-purple-700/60 transition-all duration-300 hover:scale-110"
            aria-label="My Profile"
            title={`Hello, ${currentUser?.name?.split(' ')[0] || 'User'}!`}
        >
            {/* Green online dot */}
            <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-green-400 rounded-full border border-black" />
            <UserCircle size={16} className="text-purple-300 transition-colors" />
            <div className="absolute right-full mr-3 top-1/2 -translate-y-1/2 whitespace-nowrap opacity-0 translate-x-3 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                <div className="relative px-3 py-1.5 backdrop-blur-sm rounded" style={{ background: 'rgba(0,0,0,0.85)', border: '1px solid rgba(120,40,200,0.35)' }}>
                    <span className="text-purple-200 text-xs font-light tracking-wider uppercase font-cinzel">
                        {currentUser?.name?.split(' ')[0] || 'Profile'}
                    </span>
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full w-0 h-0 border-t-4 border-b-4 border-l-4 border-transparent border-l-black/85" />
                </div>
            </div>
        </button>
    ) : (
        <button
            onClick={onLogin}
            className="group relative w-10 h-10 flex items-center justify-center rounded-sm bg-[#1a1500] border border-amber-900/40 hover:bg-[#2a2000] hover:border-[#C9933A]/60 shadow-[0_0_15px_rgba(201,147,58,0.2)] hover:shadow-[0_0_20px_rgba(201,147,58,0.5)] transition-all duration-300 hover:scale-110"
            aria-label="Login"
            title="SIGN IN"
        >
            <ShieldUser size={20} className="text-amber-500 transition-colors group-hover:text-amber-400" />
            
            {showInitialPopup && (
                <div className="absolute right-full mr-5 top-1/2 -translate-y-1/2 animate-bounce">
                    <div className="bg-amber-500 text-black text-[10px] font-bold px-2 py-1 rounded shadow-[0_0_15px_rgba(251,191,36,0.5)]">
                        LOGIN
                    </div>
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full w-0 h-0 border-t-4 border-b-4 border-l-4 border-transparent border-l-amber-500" />
                </div>
            )}

            <div className="absolute right-full mr-3 top-1/2 -translate-y-1/2 whitespace-nowrap opacity-0 translate-x-3 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                <div className="relative px-3 py-1.5 backdrop-blur-sm rounded" style={{ background: 'rgba(0,0,0,0.9)', border: '1px solid rgba(201,147,58,0.4)' }}>
                    <span className="text-amber-200 text-xs font-bold tracking-wider uppercase font-cinzel">SIGN IN</span>
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full w-0 h-0 border-t-4 border-b-4 border-l-4 border-transparent border-l-black/90" />
                </div>
            </div>
        </button>
    );

    const CartButton = () => {
        if (registrationStatus === 'registration_starting_soon' && !isTester) return null;

        return (
        <button
            onClick={onCart}
            className="group relative w-10 h-10 flex items-center justify-center rounded-sm bg-stone-900/50 border border-stone-700/30 hover:bg-stone-800/60 hover:border-cyan-700/60 transition-all duration-300 hover:scale-110"
            aria-label="Cart"
            title="Registration Cart"
        >
            {cartCount > 0 && (
                <div className="absolute -top-1.5 -right-1.5 min-w-[1.25rem] h-5 px-1 bg-cyan-500 text-black text-[10px] font-bold rounded-full flex items-center justify-center border border-black shadow-[0_0_10px_rgba(6,182,212,0.5)] z-10 transition-transform">
                    {cartCount}
                </div>
            )}
            <ShoppingCart size={16} className={`${cartCount > 0 ? 'text-cyan-400' : 'text-stone-400/70 group-hover:text-cyan-300'} transition-colors`} />
            <div className="absolute right-full mr-3 top-1/2 -translate-y-1/2 whitespace-nowrap opacity-0 translate-x-3 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                <div className="relative px-3 py-1.5 backdrop-blur-sm rounded" style={{ background: 'rgba(0,0,0,0.85)', border: '1px solid rgba(6,182,212,0.35)' }}>
                    <span className="text-cyan-200 text-xs font-light tracking-wider uppercase font-cinzel">Cart</span>
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full w-0 h-0 border-t-4 border-b-4 border-l-4 border-transparent border-l-black/85" />
                </div>
            </div>
        </button>
        );
    };

    const AccommodationButton = () => (
        <button
            onClick={onAccommodation}
            className="group relative w-10 h-10 flex items-center justify-center rounded-sm bg-stone-900/50 border border-stone-700/30 hover:bg-stone-800/60 hover:border-amber-700/60 transition-all duration-300 hover:scale-110"
            aria-label="Accommodation"
            title="Nearby Accommodation"
        >
            <Hotel size={16} className="text-stone-400/70 group-hover:text-amber-400 transition-colors" />
            <div className="absolute right-full mr-3 top-1/2 -translate-y-1/2 whitespace-nowrap opacity-0 translate-x-3 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                <div className="relative px-3 py-1.5 backdrop-blur-sm rounded" style={{ background: 'rgba(0,0,0,0.85)', border: '1px solid rgba(245,158,11,0.35)' }}>
                    <span className="text-amber-200 text-xs font-light tracking-wider uppercase font-cinzel">Accommodation</span>
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full w-0 h-0 border-t-4 border-b-4 border-l-4 border-transparent border-l-black/85" />
                </div>
            </div>
        </button>
    );

    return (
        <>
        <nav className="hidden md:flex fixed right-6 top-1/2 -translate-y-1/2 z-50 flex-col gap-2 items-center">
            
            <div className="mb-3 flex flex-col items-center gap-1">
                <div
                    className="w-px h-10 transition-all duration-700"
                    style={{ background: `linear-gradient(to bottom, transparent, ${eraColor}, 0.4))` }}
                />
                <div
                    className="text-[9px] font-mono uppercase tracking-widest transition-all duration-700 rotate-90 origin-center mb-2"
                    style={{ color: `${eraColor}, 0.5)`, writingMode: 'vertical-rl', textOrientation: 'mixed', transform: 'none' }}
                >
                    {currentEra}
                </div>
            </div>

            {scenes.map((scene, index) => {
                const Icon = icons[index];
                const isActive = activeScene === scene.id;
                const sceneEra = ERA_LABELS[scene.id];
                const sceneColor = ERA_COLORS[sceneEra];

                return (
                    <button
                        key={scene.id}
                        onClick={() => onNavigate(scene.id)}
                        disabled={isTransitioning}
                        className="group relative"
                        aria-label={scene.name}
                    >
                        <div
                            className={`relative w-10 h-10 flex items-center justify-center transition-all duration-500 ${isActive ? 'scale-110' : 'scale-100 hover:scale-110'}`}
                        >
                            <div
                                className={`absolute inset-0 rounded-sm transition-all duration-500 ${isActive
                                    ? `bg-gradient-to-br ${ERA_ACTIVE[sceneEra]} shadow-lg`
                                    : 'bg-stone-900/50 border border-stone-700/30 hover:bg-stone-800/60'
                                    }`}
                                style={isActive ? { boxShadow: `0 4px 20px ${sceneColor}, 0.35)` } : {}}
                            />

                            {isActive && (
                                <div className="absolute inset-0 rounded-sm overflow-hidden">
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shine" />
                                </div>
                            )}

                            <Icon
                                size={16}
                                className={`relative z-10 transition-all duration-300 ${isActive ? 'text-black' : 'text-stone-400/70 group-hover:text-stone-200'}`}
                            />

                            <div
                                className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full transition-all duration-500"
                                style={{ backgroundColor: isActive ? `${sceneColor},0.8)` : 'transparent' }}
                            />
                        </div>

                        <div
                            className={`absolute right-full mr-3 top-1/2 -translate-y-1/2 whitespace-nowrap transition-all duration-300 ${isActive ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-3 group-hover:opacity-100 group-hover:translate-x-0'}`}
                        >
                            <div className="relative px-3 py-1.5 backdrop-blur-sm rounded"
                                style={{ background: 'rgba(0,0,0,0.85)', border: `1px solid ${sceneColor},0.25)` }}>
                                <span className="text-stone-200 text-xs font-light tracking-wider uppercase font-cinzel">
                                    {scene.name}
                                </span>
                                <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full w-0 h-0 border-t-4 border-b-4 border-l-4 border-transparent border-l-black/85" />
                            </div>
                        </div>

                        <div
                            className={`absolute left-0 top-1/2 -translate-y-1/2 h-px transition-all duration-500 ${isActive ? 'w-3 -translate-x-full' : 'w-0'}`}
                            style={isActive ? { background: `linear-gradient(to left, ${sceneColor}, 0.5), transparent)` } : {}}
                        />
                    </button>
                );
            })}

            <div className="mt-3">
                <div
                    className="w-px h-10 transition-all duration-700"
                    style={{ background: `linear-gradient(to bottom, ${eraColor}, 0.4), transparent)` }}
                />
            </div>

            {/* Tools buttons */}
            <div className="flex flex-col gap-2 mt-1">
                <AccommodationButton />
                <CartButton />
                <AuthButton />
            </div>
        </nav>

        {/* Mobile bottom nav */}
        <nav className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-full px-4 flex justify-center">
            <div className="flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 bg-stone-900/80 backdrop-blur-lg rounded-full border border-white/10 shadow-[0_4px_25px_rgba(0,0,0,0.6)] max-w-fit overflow-x-auto no-scrollbar">
                {scenes.map((scene, index) => {
                    const Icon = icons[index];
                    const isActive = activeScene === scene.id;
                    const sceneEra = ERA_LABELS[scene.id];
                    const sceneColor = ERA_COLORS[sceneEra];
                    return (
                        <button
                            key={scene.id}
                            onClick={() => onNavigate(scene.id)}
                            disabled={isTransitioning}
                            aria-label={scene.name}
                            className={`relative w-9 h-9 flex items-center justify-center rounded active:scale-95 transition ${isActive ? 'bg-stone-800/70' : 'bg-transparent'}`}
                            style={isActive ? { boxShadow: `0 0 0 1px ${sceneColor},0.35)` } : {}}
                        >
                            <Icon size={16} className={isActive ? 'text-white' : 'text-stone-300/80'} />
                        </button>
                    );
                })}
                
                {/* Cart button */}
                {(registrationStatus !== 'registration_starting_soon' || isTester) && (
                    <button
                        onClick={onCart}
                        className="group relative w-9 h-9 flex items-center justify-center rounded active:scale-95 transition"
                        aria-label="Cart"
                        title="Registration Cart"
                    >
                        {cartCount > 0 && (
                            <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-cyan-500 text-black text-[9px] font-bold rounded-full flex items-center justify-center border border-black z-10">
                                {cartCount}
                            </div>
                        )}
                        <ShoppingCart size={16} className={cartCount > 0 ? 'text-cyan-400' : 'text-stone-300/80'} />
                    </button>
                )}

                {/* Accommodation button */}
                <button
                    onClick={onAccommodation}
                    className="group relative w-9 h-9 flex items-center justify-center rounded active:scale-95 transition"
                    aria-label="Accommodation"
                    title="Nearby Accommodation"
                >
                    <Hotel size={16} className="text-stone-300/80 group-hover:text-amber-400" />
                </button>

                {isLoggedIn ? (
                    <button
                        onClick={onProfile}
                        className="relative w-9 h-9 flex items-center justify-center rounded active:scale-95 transition"
                        aria-label="Profile"
                    >
                        <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-400 rounded-full" />
                        <UserCircle size={16} className="text-purple-400" />
                    </button>
                ) : (
                    <button
                        onClick={onLogin}
                        className="relative w-10 h-10 flex items-center justify-center rounded bg-[#1a1500] border border-amber-900/40 shadow-[0_0_15px_rgba(201,147,58,0.3)] active:scale-95 transition"
                        aria-label="Login"
                        title="SIGN IN"
                    >
                        {showInitialPopup && (
                            <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 animate-bounce">
                                <div className="bg-amber-500 text-black text-[9px] font-bold px-2 py-0.5 rounded shadow-[0_0_15px_rgba(251,191,36,0.6)]">
                                    LOGIN
                                </div>
                                <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-amber-500" />
                            </div>
                        )}
                        <ShieldUser size={18} className="text-amber-500" />
                    </button>
                )}
            </div>
        </nav>
        <style>{`
            @keyframes login-pulse {
                0% { box-shadow: 0 0 0 0 rgba(201, 147, 58, 0.4); }
                70% { box-shadow: 0 0 0 8px rgba(201, 147, 58, 0); }
                100% { box-shadow: 0 0 0 0 rgba(201, 147, 58, 0); }
            }
            .animate-login-pulse {
                animation: login-pulse 2s infinite;
            }
        `}</style>
        </>
    );
}
