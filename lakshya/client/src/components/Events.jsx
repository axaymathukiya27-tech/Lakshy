import { useEffect, useState, useRef, useCallback } from 'react';
import {
    Cpu, Zap, Leaf, BarChart2, Bot, Building,
    Rocket, Brain, Code2, Star, Shield, Globe, Compass,
    Award, Beaker, Plus, ArrowRight, Check, X
} from 'lucide-react';
import './Events.css';
import { eventsGetAll } from '../api';
import { hackathonExternalUrl, isHackathonEvent } from '../lib/eventPolicies';
// import { BackgroundBeams } from './ui/background-beams';
import { Meteors } from './ui/meteors';
import { usePageReveal } from '../lib/usePageReveal';

const ICON_MAP = {
    Cpu, Zap, Leaf, BarChart2, Bot, Building,
    Rocket, Brain, Code2, Star, Shield, Globe, Compass,
    Award, Beaker,
};

const getIcon = (iconKey) => ICON_MAP[iconKey] || Star;

// ─── Throttle helper (RAF-based) ─────────────────────────────────────────────
function useRAFThrottle(fn) {
    const rafRef = useRef(null);
    return useCallback((...args) => {
        if (rafRef.current !== null) return;
        rafRef.current = requestAnimationFrame(() => {
            fn(...args);
            rafRef.current = null;
        });
    }, [fn]);
}

// ─── EventCard ────────────────────────────────────────────────────────────────
const EventCard = ({ event, index, onClick, isFlagship = true, addToCart, removeFromCart, isInCart, myRegistrations = [], registrationsLoading = false, showToast, registrationStatus, currentUser, isTester = false, className }) => {
    const cardRef = useRef(null);
    const [dynamicEra, setDynamicEra] = useState('heritage');
    const isRegistered = !registrationsLoading && myRegistrations.some(reg => {
        const eid = reg.eventId?._id || reg.eventId || reg.event?._id || reg.event;
        return String(eid) === String(event._id);
    });

    // ── Era detection: debounced, shared resize listener ─────────────────────
    useEffect(() => {
        const isMobile = window.innerWidth < 768;
        if (isMobile) return; // Skip expensive layout checks on mobile

        let scheduled = false;

        const updateEra = () => {
            if (!cardRef.current) return;
            const rect = cardRef.current.getBoundingClientRect();
            const xMid = rect.left + rect.width / 2;
            const yMid = rect.top + rect.height / 2;
            const screenWidth = window.innerWidth;
            const screenHeight = window.innerHeight;
            const tan8 = Math.tan(8 * Math.PI / 180);
            const lineXAtY = screenWidth / 2 - (yMid - screenHeight / 2) * tan8;
            setDynamicEra(xMid < lineXAtY ? 'heritage' : 'modern');
        };

        // Throttle via RAF so rapid scroll/resize only fires once per frame
        const throttledUpdate = () => {
            if (scheduled) return;
            scheduled = true;
            requestAnimationFrame(() => {
                updateEra();
                scheduled = false;
            });
        };

        updateEra(); // run once immediately
        const t = setTimeout(updateEra, 150); // single deferred check (was 4 timers)

        const scrollContainer = cardRef.current?.closest('.overflow-y-auto');
        window.addEventListener('resize', throttledUpdate, { passive: true });
        if (scrollContainer) scrollContainer.addEventListener('scroll', throttledUpdate, { passive: true });

        return () => {
            clearTimeout(t);
            window.removeEventListener('resize', throttledUpdate);
            if (scrollContainer) scrollContainer.removeEventListener('scroll', throttledUpdate);
        };
    }, []);

    const Icon = getIcon(event.iconKey);
    const isHeritage = dynamicEra === 'heritage';

    // ── Spotlight: update CSS vars (no React re-render) ───────────────────────
    const handleMouseMove = useRAFThrottle(
        useCallback((e) => {
            // Disable spotlight on touch devices to save CPU
            if (window.matchMedia('(pointer: coarse)').matches) return;

            const el = cardRef.current;
            if (!el) return;
            const rect = el.getBoundingClientRect();
            el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
            el.style.setProperty('--my', `${e.clientY - rect.top}px`);
        }, [])
    );

    // ── Flagship card ─────────────────────────────────────────────────────────
    if (isFlagship) {
        return (
            <div
                ref={cardRef}
                onMouseMove={handleMouseMove}
                className={`events-category-panel overflow-hidden group relative flex flex-col z-10 hover:-translate-y-1 transition-all duration-300 ${isHeritage ? 'heritage-shadow hover:shadow-[0_0_25px_rgba(245,158,11,0.25)]' : 'modern-shadow hover:shadow-[0_0_25px_rgba(59,130,246,0.25)]'} ${className || ''}`}
                style={{ transitionDelay: `${index * 60}ms` }}
            >
                {/* Spotlight Effect */}
                <div
                    className="absolute inset-0 z-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                    style={{
                        background: `radial-gradient(600px circle at var(--mx, 0px) var(--my, 0px), ${isHeritage ? 'rgba(217, 119, 6, 0.25)' : 'rgba(37, 99, 235, 0.25)'}, transparent 40%)`
                    }}
                />

                <div className={`absolute inset-0 rounded transition-all duration-500 z-0 ${isHeritage ? 'bg-gradient-to-br from-amber-950/30 to-stone-950/50 group-hover:from-amber-900/40' : 'bg-gradient-to-br from-blue-950/30 to-stone-950/50 group-hover:from-blue-900/40'}`} />

                {/* Shine Sweep */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none overflow-hidden rounded z-0">
                    <div className={`absolute inset-0 border border-transparent bg-gradient-to-r from-transparent ${isHeritage ? 'via-amber-500/10' : 'via-blue-500/10'} to-transparent animate-shine`} />
                </div>

                <div className={`absolute inset-0 rounded z-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 ${isHeritage ? 'bg-gradient-to-br from-amber-700/20 to-transparent' : 'bg-gradient-to-br from-blue-700/20 to-transparent'}`} />
                <div className={`absolute inset-0 border rounded z-10 pointer-events-none transition-colors duration-500 ${isHeritage ? 'border-amber-900/30 group-hover:border-amber-500/60' : 'border-blue-900/30 group-hover:border-blue-500/60'}`} />

                <div className="relative p-6 flex flex-col flex-1 z-10">
                    <div className={`inline-flex items-center justify-center w-10 h-10 rounded mb-3 transition-transform duration-300 group-hover:scale-110 ${isHeritage ? 'bg-amber-800/20' : 'bg-blue-800/20'}`}>
                        {event.logoUrl ? (
                            <img src={event.logoUrl} alt={event.title} className="w-8 h-8 object-contain" />
                        ) : (
                            <Icon size={20} className={isHeritage ? 'text-amber-400 group-hover:text-amber-300' : 'text-blue-400 group-hover:text-blue-300'} />
                        )}
                    </div>
                    <h3 className={`font-cinzel text-lg font-bold mb-1 transition-colors ${isHeritage ? 'text-amber-100 group-hover:text-amber-50' : 'text-blue-100 group-hover:text-blue-50'}`}>{event.title}</h3>
                    <p className={`text-xs tracking-[0.15em] font-medium uppercase mb-3 ${isHeritage ? 'text-amber-500' : 'text-blue-400'}`}>{event.tagline}</p>
                    <p className={`text-sm line-clamp-3 leading-relaxed transition-colors flex-1 ${isHeritage ? 'text-amber-100/60' : 'text-blue-100/60'}`}>{event.description}</p>

                    <div className="mt-4 flex flex-col gap-2 flex-wrap min-w-0">
                        <div className="flex justify-between items-center text-[11px] sm:text-xs font-mono mb-1 opacity-80 gap-2 shrink-0">
                            <span className={`shrink text-ellipsis overflow-hidden whitespace-nowrap ${isHeritage ? 'text-amber-500' : 'text-blue-400'}`}>{event.date}</span>
                            {event.prizePool && event.prizePool !== '—' && (
                                <span className={`shrink-0 ${isHeritage ? 'text-amber-300 font-bold' : 'text-blue-200 font-bold'}`}>Prize: {event.prizePool}</span>
                            )}
                        </div>
                        {event.venue && event.venue !== '—' && (
                            <div className={`text-[10px] font-mono leading-tight mb-1 line-clamp-2 ${isHeritage ? 'text-amber-700/60' : 'text-blue-700/60'}`}>Venue: {event.venue}</div>
                        )}
                        {event.websiteUrl && (
                            <div className="flex flex-col gap-2 mt-2 mb-2">
                                <a
                                    href={event.websiteUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded text-xs tracking-widest uppercase transition-all border-2 font-black group/weblink ${isHeritage ? 'border-amber-500/50 text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 hover:border-amber-400' : 'border-blue-500/50 text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 hover:border-blue-400'}`}
                                >
                                    <Globe size={16} className="group-hover/weblink:rotate-12 transition-transform" />
                                    <span>TarkShaashtra Website</span>
                                </a>
                            </div>
                        )}
                        {(isHackathonEvent(event) || event.unstopLink) && (
                            <div className="flex flex-col gap-2 mt-2 mb-2">
                                <div className="flex items-center gap-2">
                                    <div className="flex items-center justify-center bg-white rounded-md p-1.5 shadow-[0_2px_8px_rgba(255,255,255,0.1)]">
                                        <img src="/unstop.png" alt="Unstop Logo" className="h-8 object-contain opacity-100 shrink-0" />
                                    </div>
                                    <span className="hidden sm:inline font-mono text-[9px] text-white/30 tracking-widest uppercase ml-auto">Official Partner</span>
                                </div>

                            </div>
                        )}
                        <div className="flex flex-col gap-2 mt-auto">
                            <button
                                onClick={(e) => { e.stopPropagation(); onClick(event); }}
                                className={`w-full flex items-center justify-center gap-2 py-3 px-3 rounded text-xs tracking-wider uppercase transition-all border
                                    ${isHeritage
                                        ? 'border-amber-900/40 text-amber-200/70 hover:bg-amber-900/30 hover:border-amber-600/50'
                                        : 'border-blue-900/40 text-blue-200/70 hover:bg-blue-900/30 hover:border-blue-600/50'}`}
                            >
                                Details <ArrowRight size={14} />
                            </button>

                            {/* Unstop Dedicated External Link */}
                            {event.unstopLink && (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        window.open(event.unstopLink, '_blank');
                                    }}
                                    className={`w-full flex items-center justify-center gap-3 rounded-lg text-xs tracking-widest uppercase font-black transition-all py-3 px-4 active:scale-[0.98] border border-white/10
                                    ${isHeritage
                                            ? 'bg-amber-600 hover:bg-amber-500 text-black shadow-[0_4px_15px_rgba(245,158,11,0.3)]'
                                            : 'bg-blue-600 hover:bg-blue-500 text-white shadow-[0_4px_15px_rgba(37,99,235,0.3)]'}`}
                                >
                                    <div className="bg-white rounded-md p-1 shrink-0 shadow-sm opacity-50">
                                        <img src="/unstop.png" alt="Unstop" className="h-5 w-5 object-contain" />
                                    </div>
                                    <span className="whitespace-nowrap">Register on Unstop</span>
                                </button>
                            )}

                            {/* Already Registered / Add to Cart — portal checkout when event + global registration open OR user is tester */}
                            {!event.unstopLink && (registrationStatus === 'registration_open' || (isTester && registrationStatus !== 'registration_closed')) && event.isRegistrationOpen !== false && event.slug !== 'c2c-project-display' && (
                                registrationsLoading ? (
                                    // Skeleton while checking registration status — prevents race condition clicks
                                    <div className={`w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded text-xs tracking-widest uppercase border opacity-40 cursor-wait
                                        ${isHeritage ? 'border-amber-900/30 text-amber-600' : 'border-blue-900/30 text-blue-600'}`}>
                                        <svg className="animate-spin w-3 h-3" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>
                                        Checking...
                                    </div>
                                ) : isRegistered ? (
                                    <div className={`w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded text-xs tracking-widest uppercase border font-bold opacity-80 cursor-default
                                        ${isHeritage ? 'border-green-500/50 bg-green-900/20 text-green-400' : 'border-emerald-500/50 bg-emerald-900/20 text-emerald-400'}`}>
                                        <Check size={14} /> Already Registered
                                    </div>
                                ) : (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (!currentUser) {
                                                showToast('Please login to add events to your cart.', 'info');
                                                onClick({ ...event, forceOverlay: 'login' });
                                                return;
                                            }
                                            if (isInCart(event._id)) {
                                                removeFromCart(event._id);
                                            } else {
                                                addToCart(event);
                                            }
                                        }}
                                        className={`w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded text-xs tracking-widest uppercase transition-all border font-bold
                                            ${isInCart(event._id)
                                                ? (isHeritage ? 'border-amber-500 bg-amber-900/60 text-amber-100 shadow-[0_0_10px_rgba(245,158,11,0.3)]' : 'border-blue-500 bg-blue-900/60 text-blue-100 shadow-[0_0_10px_rgba(59,130,246,0.3)]')
                                                : (isHeritage ? 'border-amber-400/60 text-amber-300 bg-amber-900/20 hover:bg-amber-700/40 hover:border-amber-300 hover:text-amber-100 font-[800] tracking-widest cart-pulse-animation shadow-[0_0_15px_rgba(245,158,11,0.15)] shadow-amber-900/50' : 'border-blue-400/60 text-blue-300 bg-blue-900/20 hover:bg-blue-700/40 hover:border-blue-300 hover:text-blue-100 font-[800] tracking-widest cart-pulse-animation shadow-[0_0_15px_rgba(59,130,246,0.15)] shadow-blue-900/50')}`}
                                        style={{ animationDelay: `${(index % 4) * 0.5}s` }}
                                    >
                                        {isInCart(event._id)
                                            ? <><Check size={14} /> {isHackathonEvent(event) ? 'In cart' : 'In Cart'}</>
                                            : <><Plus size={14} /> {isHackathonEvent(event) ? 'Register' : 'Add to Cart'}</>}
                                    </button>
                                )
                            )}

                            {/* Hackathon: Unstop when portal checkout is off for this event but Unstop stays available */}

                            {!event.unstopLink && !(registrationStatus === 'registration_open' || (isTester && registrationStatus !== 'registration_closed')) && event.slug !== 'c2c-project-display' && (
                                <button
                                    disabled={registrationStatus === 'registration_closed' || event.isRegistrationOpen === false}
                                    onClick={(e) => {
                                        console.log('[DEBUG] EventCard onClick:', { registrationStatus, currentUser, qfixUrl: event.qfixUrl });
                                        const isHackathon = isHackathonEvent(event);
                                        const isClosed = registrationStatus === 'registration_closed' || event.isRegistrationOpen === false;

                                        if (isClosed) {
                                            onClick(event); // Show details instead
                                            return;
                                        }

                                        if (registrationStatus === 'registration_starting_soon' && !isHackathon) {
                                            if (currentUser) {
                                                showToast('You are already logged in to the portal! You will get an update as soon as the registration starts.', 'info');
                                            } else {
                                                showToast('Registrations coming soon! Register on the portal to get all the updates for Lakshya 2026.', 'info');
                                            }
                                        } else if (registrationStatus === 'registration_open' || (isHackathon && !isClosed)) {
                                            if (!currentUser) {
                                                showToast('Please login to the portal to register for events.', 'info');
                                                onClick({ ...event, forceOverlay: 'login' }); // Special trigger to show login
                                                return;
                                            }

                                            const regUrl = isHackathon ? hackathonExternalUrl(event) : event.qfixUrl;

                                            if (regUrl) {
                                                window.open(regUrl, '_blank');
                                            } else {
                                                showToast('Registration link not found. Please contact coordinator.', 'error');
                                            }
                                        } else {
                                            onClick(event);
                                        }
                                    }}
                                    className={`w-full flex items-center justify-center gap-3 rounded-lg text-xs tracking-widest uppercase font-black transition-all py-3 px-4 active:scale-[0.98] border border-white/10 disabled:opacity-50 disabled:cursor-not-allowed
                                    ${isHeritage
                                            ? 'bg-amber-600 hover:bg-amber-500 text-black shadow-[0_4px_15px_rgba(245,158,11,0.3)]'
                                            : 'bg-blue-600 hover:bg-blue-500 text-white shadow-[0_4px_15px_rgba(37,99,235,0.3)]'}`}
                                >
                                    {isHackathonEvent(event) && (
                                        <div className="bg-white rounded-md p-1 shrink-0 shadow-sm opacity-50">
                                            <img src="/unstop.png" alt="Unstop" className="h-5 w-5 object-contain" />
                                        </div>
                                    )}
                                    <span className="whitespace-nowrap">
                                        {event.isCapacityFull ? 'Capacity Full' : (registrationStatus === 'registration_closed' || event.isRegistrationOpen === false) ? 'Registration Closed' :
                                            registrationStatus === 'registration_starting_soon' ? 'Starting Soon' : 'REGISTER'}
                                    </span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // ── Non-flagship card ─────────────────────────────────────────────────────
    return (
        <div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            className={`group relative overflow-hidden rounded p-4 border transition-all duration-400 z-10 hover:-translate-y-1 flex flex-col ${isHeritage ? 'glass-heritage border-amber-900/20 hover:border-amber-500/60 hover:shadow-[0_0_20px_rgba(245,158,11,0.2)]' : 'glass-neon border-blue-900/20 hover:border-blue-500/60 hover:shadow-[0_0_20px_rgba(59,130,246,0.2)]'} ${className || ''}`}
            style={{ transitionDelay: `${index * 30}ms` }}
        >
            {/* Spotlight Effect */}
            <div
                className="absolute inset-0 z-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                style={{
                    background: `radial-gradient(400px circle at var(--mx, 0px) var(--my, 0px), ${isHeritage ? 'rgba(217, 119, 6, 0.2)' : 'rgba(37, 99, 235, 0.2)'}, transparent 40%)`
                }}
            />

            {/* Shine Sweep */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none overflow-hidden rounded z-0">
                <div className={`absolute inset-0 border border-transparent bg-gradient-to-r from-transparent ${isHeritage ? 'via-amber-500/10' : 'via-blue-500/10'} to-transparent animate-shine`} />
            </div>

            <div className="relative z-10 flex items-center gap-3 mb-2 cursor-pointer" onClick={() => onClick(event)}>
                <div className={`w-8 h-8 rounded flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110 ${isHeritage ? 'bg-amber-900/20' : 'bg-blue-900/20'}`}>
                    {event.logoUrl ? (
                        <img src={event.logoUrl} alt={event.title} className="w-6 h-6 object-contain" />
                    ) : (
                        <Icon size={16} className={isHeritage ? 'text-amber-400 group-hover:text-amber-300' : 'text-blue-400 group-hover:text-blue-300'} />
                    )}
                </div>
                <h4 className={`font-cinzel text-base font-bold transition-colors line-clamp-1 ${isHeritage ? 'text-amber-100/90 group-hover:text-white' : 'text-blue-100/90 group-hover:text-white'}`}>{event.title}</h4>
            </div>
            <p className={`relative z-10 text-[10px] tracking-[0.15em] font-medium uppercase mb-2 ${isHeritage ? 'text-amber-500' : 'text-blue-400'}`}>{event.tagline}</p>
            <p className={`relative z-10 text-xs line-clamp-2 leading-relaxed flex-1 transition-colors cursor-pointer ${isHeritage ? 'text-amber-100/50' : 'text-blue-100/50'}`}
                onClick={() => onClick(event)}>
                {event.description?.split('.')[0] || event.description}.
            </p>

            <div className={`relative z-10 mt-3 pt-3 border-t flex flex-col gap-2 ${isHeritage ? 'border-amber-900/20' : 'border-blue-900/20'}`}>
                <div className={`text-[10px] sm:text-[11px] font-mono mb-1 flex justify-between tracking-wide opacity-80 gap-2 ${isHeritage ? 'text-amber-500' : 'text-blue-400'}`}>
                    <span className="truncate">{event.date}</span>
                    {event.prizePool && event.prizePool !== '—' && <span className={`shrink-0 font-bold ${isHeritage ? 'text-amber-400' : 'text-blue-300'}`}>Prize Pool: {event.prizePool}</span>}
                </div>
                <div className="flex flex-col gap-2">
                    <button
                        onClick={(e) => { e.stopPropagation(); onClick(event); }}
                        className={`w-full flex items-center justify-center py-2 px-3 rounded text-[10px] sm:text-xs tracking-wider uppercase transition-all bg-transparent border
                            ${isHeritage
                                ? 'border-amber-900/30 text-amber-300/60 hover:text-amber-200 hover:bg-amber-900/20 hover:border-amber-600/40'
                                : 'border-blue-900/30 text-blue-300/60 hover:text-blue-200 hover:bg-blue-900/20 hover:border-blue-600/40'}`}
                    >
                        Details
                    </button>

                    {/* Unstop Dedicated External Link */}
                    {event.unstopLink && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                window.open(event.unstopLink, '_blank');
                            }}
                            className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded text-[10px] sm:text-xs tracking-widest uppercase transition-all font-bold border
                                ${isHeritage ? 'border-amber-400/60 text-amber-300 bg-amber-900/20 hover:bg-amber-700/40 hover:text-amber-100 shadow-[0_0_15px_rgba(245,158,11,0.15)] shadow-amber-900/50' : 'border-blue-400/60 text-blue-300 bg-blue-900/20 hover:bg-blue-700/40 hover:text-blue-100 shadow-[0_0_15px_rgba(59,130,246,0.15)] shadow-blue-900/50'}`}
                        >
                            <div className="bg-white rounded-sm p-0.5 shrink-0 shadow-sm opacity-90 mr-1">
                                <img src="/unstop.png" alt="Unstop" className="h-3 object-contain" />
                            </div>
                            Register on Unstop
                        </button>
                    )}

                    {/* Already Registered / Add to Cart — only for portal-registered events when open OR user is tester */}
                    {!event.unstopLink && (registrationStatus === 'registration_open' || (isTester && registrationStatus !== 'registration_closed')) && event.isRegistrationOpen !== false && event.slug !== 'c2c-project-display' && (
                        registrationsLoading ? (
                            // Skeleton while checking registration status
                            <div className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded text-[10px] sm:text-xs tracking-widest uppercase border opacity-40 cursor-wait
                                ${isHeritage ? 'border-amber-900/30 text-amber-600' : 'border-blue-900/30 text-blue-600'}`}>
                                <svg className="animate-spin w-3 h-3" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>
                                Checking...
                            </div>
                        ) : isRegistered ? (
                            <div className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded text-[10px] sm:text-xs tracking-widest uppercase border font-bold opacity-80 cursor-default
                                ${isHeritage ? 'border-green-500/40 bg-green-900/20 text-green-400' : 'border-emerald-500/40 bg-emerald-900/20 text-emerald-400'}`}>
                                <Check size={11} /> Registered
                            </div>
                        ) : (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (!currentUser) {
                                        showToast('Please login to add events to your cart.', 'info');
                                        onClick({ ...event, forceOverlay: 'login' });
                                        return;
                                    }
                                    if (isInCart(event._id)) {
                                        removeFromCart(event._id);
                                    } else {
                                        addToCart(event);
                                    }
                                }}
                                className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded text-[10px] sm:text-xs tracking-widest uppercase transition-all border font-bold
                                    ${isInCart(event._id)
                                        ? (isHeritage ? 'border-amber-500 bg-amber-900/60 text-amber-100 shadow-[0_0_10px_rgba(245,158,11,0.3)]' : 'border-blue-500 bg-blue-900/60 text-blue-100 shadow-[0_0_10px_rgba(59,130,246,0.3)]')
                                        : (isHeritage ? 'border-amber-400/60 text-amber-300 bg-amber-900/20 hover:bg-amber-700/40 hover:border-amber-300 hover:text-amber-100 font-[800] tracking-widest cart-pulse-animation-sm shadow-[0_0_15px_rgba(245,158,11,0.15)] shadow-amber-900/50' : 'border-blue-400/60 text-blue-300 bg-blue-900/20 hover:bg-blue-700/40 hover:border-blue-300 hover:text-blue-100 font-[800] tracking-widest cart-pulse-animation-sm shadow-[0_0_15px_rgba(59,130,246,0.15)] shadow-blue-900/50')}`}
                                style={{ animationDelay: `${(index % 4) * 0.5}s` }}
                            >
                                {isInCart(event._id) ? <><Check size={11} /> In Cart</> : <><Plus size={11} /> Add to Cart</>}
                            </button>
                        )
                    )}

                    {!event.unstopLink && !(registrationStatus === 'registration_open' || (isTester && registrationStatus !== 'registration_closed')) && event.slug !== 'c2c-project-display' && (
                        <button
                            disabled={registrationStatus === 'registration_closed' || event.isRegistrationOpen === false}
                            onClick={(e) => {
                                e.stopPropagation();
                                const isClosed = registrationStatus === 'registration_closed' || event.isRegistrationOpen === false;
                                if (isClosed) {
                                    onClick(event); // Show details instead
                                    return;
                                }
                                if (registrationStatus === 'registration_starting_soon') {
                                    showToast('Registrations coming soon, though you can register on the portal to get updates!', 'info');
                                } else if (registrationStatus === 'registration_open' && event.isRegistrationOpen !== false) {
                                    if (!currentUser) {
                                        showToast('Please login to the portal to register for events.', 'info');
                                        onClick({ ...event, forceOverlay: 'login' }); // Special trigger to show login
                                        return;
                                    }
                                    const regUrl = isHackathonEvent(event) ? hackathonExternalUrl(event) : event.qfixUrl;
                                    if (regUrl) {
                                        window.open(regUrl, '_blank');
                                    } else {
                                        showToast('Registration link not found. Please contact coordinator.', 'error');
                                    }
                                } else {
                                    onClick(event);
                                }
                            }}
                            className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded text-[10px] sm:text-xs tracking-widest uppercase font-black transition-all border border-white/5 disabled:opacity-50 disabled:cursor-not-allowed
                            ${isHeritage
                                    ? 'bg-amber-700/80 hover:bg-amber-600 text-black shadow-sm'
                                    : 'bg-blue-700/80 hover:bg-blue-600 text-white shadow-sm'}`}
                        >
                            {event.isCapacityFull ? 'Capacity Full' : (registrationStatus === 'registration_closed' || event.isRegistrationOpen === false) ? 'Registration Closed' :
                                registrationStatus === 'registration_starting_soon' ? 'Starting Soon' : 'REGISTER'}
                        </button>
                    )}
                </div>
            </div>
        </div>

    );
};

// ─── Events page ──────────────────────────────────────────────────────────────
export default function Events({ onNavigate, addToCart, removeFromCart, isInCart, myRegistrations = [], registrationsLoading = false, showToast, registrationStatus, currentUser, isTester = false }) {
    const reveal = usePageReveal([350, 750, 1150]);
    const [flagship, setFlagship] = useState([]);
    const [others, setOthers] = useState([]);
    const [loading, setLoading] = useState(true);



    useEffect(() => {
        if (registrationStatus === 'registration_starting_soon' && !currentUser) {
            // Delay slightly to ensure it doesn't collide with other transitions
            const timer = setTimeout(() => {
                showToast('Register on the portal to get all the updates for Lakshya 2026!', 'info');
            }, 1500);
            return () => clearTimeout(timer);
        }
    }, [registrationStatus, currentUser, showToast]);

    useEffect(() => {
        eventsGetAll()
            .then(res => {
                const all = res.data.events || [];
                // Deduplicate by _id to prevent duplicate key warnings
                const unique = Array.from(new Map(all.map(item => [item._id, item])).values());

                setFlagship(unique.filter(e => e.category === 'flagship'));
                setOthers(unique.filter(e => e.category !== 'flagship'));
            })
            .catch(() => { })
            .finally(() => setLoading(false));
    }, []);

    const handleEventClick = useCallback((event) => {
        if (event.forceOverlay === 'login') {
            onNavigate('login');
            return;
        }
        onNavigate('event-details', {
            ...event,
            name: event.title,
            desc: event.description,
            icon: getIcon(event.iconKey),
        });
    }, [onNavigate]);

    return (<>
        <div className="relative w-full h-full flex items-start justify-center overflow-hidden isolate">
            <div
                className="absolute inset-0 pointer-events-none -z-10"
                style={{ transform: 'translate(-14%, 9%)' }}   // ← shift: left 14%, down 9%
            >
                <Meteors
                    count={45}
                    angle={215}
                    color="rgba(251, 191, 36, 0.95)"           // amber head  — shifts to blue at midpoint
                    tailColor="rgba(251, 191, 36, 0.75)"       // amber tail  — shifts to blue at midpoint
                    colorShift={true}                          // enables yellow→blue hue crossover
                    shiftHue={200}                             // 200° hue-rotate turns amber into cyan-blue
                    className="[mask-image:radial-gradient(900px_circle_at_center,white,transparent)] opacity-100"
                />
            </div>

            <div className="absolute inset-0 opacity-20 pointer-events-none -z-10" style={{
                background: `linear-gradient(105deg, transparent 48%, rgba(201,147,58,0.2) 49.5%, rgba(255,255,255,0.4) 50%, rgba(0,212,255,0.2) 50.5%, transparent 52%)`,
                transform: 'skewX(-8deg)'
            }} />

            {/* ── Background layer ── */}

            <div className="absolute inset-0 -z-20" style={{
                background: 'linear-gradient(135deg, rgba(26,14,0,0.3) 0%, rgba(13,8,0,0.2) 30%, rgba(0,5,16,0.2) 70%, rgba(0,16,32,0.3) 100%)'
            }} />

            {/* Ambient glows — CSS animation, no JS */}
            <div className="absolute top-1/3 left-1/6 w-96 h-96 bg-amber-600/12 rounded-full blur-[120px] animate-pulse-slow" />
            <div className="absolute bottom-1/3 right-1/6 w-96 h-96 bg-blue-500/12 rounded-full blur-[120px] animate-pulse-slow-delayed" />
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-amber-600/60 via-white/40 to-blue-500/60" />
            <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-amber-700/40 via-white/20 to-blue-600/40" />

            {/* ── Content ── */}
            <div className="relative z-10 w-full max-w-7xl px-4 md:px-10 pt-16 pb-32 md:py-12 overflow-y-auto max-h-screen scrollbar-custom">
                <div className={`text-center mb-10 md:mb-12 transition-all duration-1000 ${reveal >= 1 ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
                    <p className="font-oxanium text-amber-400 text-[10px] md:text-xs tracking-[0.4em] md:tracking-[0.5em] uppercase mb-3 drop-shadow-md">Heritage → Innovation</p>
                    <h2 className="font-oxanium text-3xl sm:text-5xl md:text-6xl font-bold mb-4 bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200 bg-clip-text text-transparent drop-shadow-lg">
                        Flagship Events
                    </h2>
                    <div className="h-px w-32 md:w-64 mx-auto bg-gradient-to-r from-amber-600/50 via-white/40 to-blue-500/50 mb-4" />
                    <p className="text-sm md:text-lg font-light font-playfair italic max-w-2xl mx-auto px-4" style={{ color: 'rgba(220,190,140,0.6)' }}>
                        The centrepiece experiences of Lakshya 2026 — engineered for excellence, designed for transformation.
                    </p>
                </div>

                {loading ? (
                    <div className="flex justify-center py-20">
                        <div className="w-8 h-8 border-2 border-amber-500/40 border-t-amber-400 rounded-full animate-spin" />
                    </div>
                ) : (
                    <>
                        <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-10 transition-all duration-1000 ${reveal >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0'}`}>
                            {flagship.map((event, i) => (
                                <EventCard key={event._id} event={event} index={i} onClick={handleEventClick}
                                    isFlagship={true} addToCart={addToCart} removeFromCart={removeFromCart}
                                    isInCart={isInCart} myRegistrations={myRegistrations} registrationsLoading={registrationsLoading} showToast={showToast}
                                    registrationStatus={registrationStatus} currentUser={currentUser} isTester={isTester} />
                            ))}
                        </div>

                        <div className={`transition-all duration-1000 ${reveal >= 3 ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
                            <div className="flex items-center gap-4 px-2 mb-6">
                                <div className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-800/30" />
                                <div className="flex items-center gap-3">
                                    <span className="font-cinzel text-amber-300/80 text-sm tracking-widest uppercase">Other Events</span>
                                    <span className="font-mono text-xs text-amber-700/50 border border-amber-900/30 px-2 py-0.5 rounded-full">{others.length}</span>
                                </div>
                                <div className="h-px flex-1 bg-gradient-to-l from-transparent to-blue-800/30" />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                {others.map((event, i) => (
                                    <EventCard key={event._id} event={event} index={i} onClick={handleEventClick}
                                        isFlagship={false} addToCart={addToCart} removeFromCart={removeFromCart}
                                        isInCart={isInCart} myRegistrations={myRegistrations} registrationsLoading={registrationsLoading} showToast={showToast}
                                        registrationStatus={registrationStatus} currentUser={currentUser} isTester={isTester} />
                                ))}
                            </div>
                            <br />
                            <br />
                            <br />

                        </div>
                    </>
                )}
            </div>

            {/* Desktop footer only, restored to absolute fixed position */}
            <div className="hidden md:flex absolute bottom-4 left-8 right-8 justify-between items-center text-amber-100/30 font-bold text-xs font-cinzel tracking-widest pointer-events-none">
                <span>CHAPTER II</span>
                <span>THE ARENA</span>
            </div>
        </div>
    </>
    );
}