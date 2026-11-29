import { useEffect, useRef } from 'react';
import {
    ArrowLeft, Calendar, MapPin, Award, Users, Phone,
    BookOpen, Zap, Plus, Check, X, ScrollText, Download,
    AlertCircle, ShieldCheck,
    Cpu, Leaf, BarChart2, Bot, Building, Rocket, Brain, Code2, Star, Shield, Globe, Compass, Beaker
} from 'lucide-react';
import gsap from 'gsap';
import { getToken } from '../api';
import PricingDisplay from './PricingDisplay';
import { getDriveViewUrl } from '../lib/utils';
import { hackathonExternalUrl, isHackathonEvent } from '../lib/eventPolicies';

const ICON_MAP = {
    Cpu, Zap, Leaf, BarChart2, Bot, Building,
    Rocket, Brain, Code2, Star, Shield, Globe, Compass,
    Award, Beaker,
};
const resolveIcon = (event) => event.icon || ICON_MAP[event.iconKey] || Star;

export default function EventDetails({ event, onBack, cart, addToCart, removeFromCart, isInCart, onCart, onNavigate, myRegistrations = [], showToast, registrationStatus, currentUser, isTester = false }) {
    const contentRef = useRef(null);
    const headerRef = useRef(null);
    const isRegistered = myRegistrations.some(reg => {
        const eid = reg.eventId?._id || reg.eventId || reg.event?._id || reg.event;
        return String(eid) === String(event._id);
    });

    useEffect(() => {
        // Debug logging for production data inspection
        if (event) {
            console.log('[DEBUG] Event Details Data:', {
                id: event._id,
                slug: event.slug,
                rulebookDownloadUrl: event.rulebookDownloadUrl,
                rulebookUrl: event.rulebookUrl,
                // Check common variations just in case
                ruleBookUrl: event.ruleBookUrl,
                rulesUrl: event.rulesUrl,
                rulebook_url: event.rulebook_url
            });
        }

        if (headerRef.current) {
            gsap.fromTo(headerRef.current,
                { y: -30, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out', delay: 0.1 }
            );
        }
        if (contentRef.current) {
            gsap.fromTo(contentRef.current,
                { y: 40, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.7, ease: 'power2.out', delay: 0.3 }
            );
        }
        return () => { };
    }, []);

    const handleRegister = () => {
        const isHackathon = isHackathonEvent(event);
        // Global registration status gate
        if (registrationStatus === 'registration_starting_soon' && !isHackathon && !isTester) {
            if (currentUser) {
                showToast('You are already logged in to the portal! You will get an update as soon as the registration starts.', 'info');
            } else {
                showToast('Registrations coming soon! Register on the portal to get all the updates for Lakshya 2026.', 'info');
            }
            return;
        }
        if (registrationStatus === 'registration_closed' && !isTester) {
            showToast('Registrations are closed.', 'info');
            return;
        }

        if (registrationStatus === 'registration_open' || (isHackathon && registrationStatus !== 'registration_closed' && event.isRegistrationOpen !== false)) {
            if (!currentUser) {
                showToast('Please login to the portal to register for events.', 'info');
                onNavigate('login');
                return;
            }
            const regUrl = isHackathon ? hackathonExternalUrl(event) : event.qfixUrl;

            if (regUrl) {
                window.open(regUrl, '_blank');
            } else {
                showToast('Use "Add to Cart" to register for this event.', 'info');
            }
            return;
        }

        if (!event.isRegistrationOpen) return;
        if (isRegistered) {
            showToast('You are already registered in this event.', 'error');
            return;
        }

        showToast('Registration form is opening soon!', 'info');
    };

    const Icon = resolveIcon(event);
    const isHeritage = event.category === 'flagship';

    const gradFrom = isHeritage ? 'from-amber-300' : 'from-blue-300';
    const gradVia = isHeritage ? 'via-yellow-100' : 'via-cyan-200';
    const gradTo = isHeritage ? 'to-amber-200' : 'to-blue-400';
    const borderColor = isHeritage ? 'border-amber-700/40' : 'border-blue-700/40';
    const textMuted = isHeritage ? 'text-amber-100/60' : 'text-blue-100/60';
    const badgeBg = isHeritage ? 'bg-amber-900/30 text-amber-300' : 'bg-blue-900/30 text-blue-300';
    const cardBg = isHeritage ? 'bg-amber-950/30 border-amber-800/20' : 'bg-blue-950/30 border-blue-800/20';
    const glowColor = isHeritage ? 'rgba(201,147,58,0.08)' : 'rgba(0,120,255,0.08)';
    const btnStyle = isHeritage
        ? 'linear-gradient(135deg, #C9933A, #D4A654)'
        : 'linear-gradient(135deg, #3B82F6, #06B6D4)';
    const handleViewRulebook = () => {
        if (!onNavigate) return;
        onNavigate('rulebook', event);
    };

    return (
        <div className="relative w-full h-full flex flex-col overflow-hidden">
            <div className="absolute inset-0" style={{
                background: isHeritage
                    ? 'linear-gradient(135deg, rgba(26,14,0,0.35) 0%, rgba(42,21,0,0.2) 50%, rgba(13,8,0,0.4) 100%)'
                    : 'linear-gradient(135deg, rgba(0,5,16,0.4) 0%, rgba(0,16,40,0.25) 50%, rgba(0,8,20,0.45) 100%)'
            }} />

            <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full blur-[140px] pointer-events-none opacity-60"
                style={{ background: `radial-gradient(circle, ${glowColor}, transparent)` }} />
            <div className="absolute bottom-0 right-1/4 w-96 h-96 rounded-full blur-[100px] pointer-events-none opacity-40"
                style={{ background: `radial-gradient(circle, ${glowColor}, transparent)` }} />

            <div ref={headerRef} className="relative z-20 flex items-center justify-between px-4 sm:px-6 py-4 pl-6 sm:pl-24 border-b border-white/5">
                <button
                    onClick={onBack}
                    className={`group flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded text-[10px] sm:text-sm font-cinzel tracking-wider uppercase transition-all duration-300 border ${borderColor} hover:bg-white/5 ${isHeritage ? 'text-amber-300/80 hover:text-amber-100' : 'text-blue-300/80 hover:text-blue-100'}`}
                >
                    <ArrowLeft size={14} className="sm:w-4 sm:h-4 transition-transform duration-300 group-hover:-translate-x-1" />
                    <span>Back</span>
                </button>

                <span className={`font-mono text-[10px] sm:text-xs tracking-widest uppercase ${isHeritage ? 'text-amber-700/50' : 'text-blue-700/50'}`}>
                    Event Details
                </span>
            </div>

            <div ref={contentRef} className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden scrollbar-custom px-4 sm:px-6 py-6 sm:py-8 pb-32 pb-safe max-w-4xl mx-auto w-full">
                <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5 mb-8">
                    <div className={`shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-xl flex items-center justify-center border ${borderColor} ${isHeritage ? 'bg-amber-900/20' : 'bg-blue-900/20'}`}>
                        {event.logoUrl ? (
                            <img src={event.logoUrl} alt={event.name} className="w-10 h-10 sm:w-12 sm:h-12 object-contain" />
                        ) : (
                            <Icon size={24} className={`sm:w-[30px] sm:h-[30px] ${isHeritage ? 'text-amber-400' : 'text-blue-400'}`} />
                        )}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className={`inline-block text-[10px] font-mono uppercase tracking-widest px-2.5 py-0.5 rounded-full mb-2 sm:mb-3 ${badgeBg}`}>
                            {event.category === 'flagship' ? 'Flagship Event' : 'Event'}
                        </div>
                        <h1 className={`font-cinzel text-2xl sm:text-3xl md:text-4xl font-bold bg-gradient-to-r ${gradFrom} ${gradVia} ${gradTo} bg-clip-text text-transparent mb-2`}>
                            {event.name}
                        </h1>
                        <p className={`text-xs sm:text-sm tracking-widest uppercase font-light ${isHeritage ? 'text-amber-600/60' : 'text-blue-500/60'}`}>
                            {event.tagline}
                        </p>
                        {(isHackathonEvent(event) || event.unstopLink) && (
                            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 mt-6 mb-2 animate-float-up">
                                <div className="flex items-center gap-3 bg-white/5 backdrop-blur-md border border-white/10 pl-2 pr-4 py-1.5 rounded-2xl transition-all hover:bg-white/10 hover:border-white/20 group/brand shadow-lg">
                                    <div className="w-10 h-10 flex items-center justify-center bg-white rounded-xl shadow-[0_0_15px_rgba(255,255,255,0.1)] transition-transform group-hover/brand:scale-110 p-1.5">
                                        <img src="/unstop.png" alt="Unstop" className="w-full h-full object-contain" />
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-[8px] font-mono text-white/40 uppercase tracking-widest leading-none mb-1">Registration Partner</span>
                                        <span className="text-xs font-black text-white tracking-widest">UNSTOP</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {event.websiteUrl && (
                            <div className="flex flex-wrap items-center gap-3 mt-6 animate-float-up" style={{ animationDelay: '0.2s' }}>
                                <a
                                    href={event.websiteUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`flex items-center gap-4 bg-amber-400 text-black border-2 border-amber-300 pl-3 pr-6 py-3 rounded-2xl transition-all hover:bg-amber-300 hover:scale-[1.03] group/web shadow-[0_10px_30px_rgba(245,158,11,0.25)] hover:shadow-[0_15px_40px_rgba(245,158,11,0.4)]`}
                                >
                                    <div className="w-11 h-11 flex items-center justify-center bg-black/10 rounded-xl shadow-inner transition-transform group-hover/web:rotate-12">
                                        <Globe size={22} className="text-black" />
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-mono text-black/60 uppercase font-black tracking-widest leading-none mb-1">Official Event Hub</span>
                                        <span className="text-sm font-black tracking-widest">VISIT WEBSITE</span>
                                    </div>
                                </a>
                                <span className="text-[10px] font-mono text-amber-500/40 block mt-2 ml-4">https://tarkshaastra.lakshyaldce.in/</span>
                            </div>
                        )}
                    </div>
                </div>

                <div className={`h-px bg-gradient-to-r ${isHeritage ? 'from-transparent via-amber-700/40 to-transparent' : 'from-transparent via-blue-700/40 to-transparent'} mb-8`} />

                <div className={`rounded-xl border p-6 mb-6 ${cardBg}`}>
                    <div className="flex items-center gap-2 mb-4">
                        <BookOpen size={16} className={isHeritage ? 'text-amber-400' : 'text-blue-400'} />
                        <span className={`text-xs font-cinzel uppercase tracking-widest ${isHeritage ? 'text-amber-500/70' : 'text-blue-500/70'}`}>About This Event</span>
                    </div>
                    <p className={`leading-relaxed font-light ${isHeritage ? 'text-amber-100/80' : 'text-blue-100/80'}`}>
                        {event.desc}
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div className={`rounded-xl border p-5 flex items-start gap-4 ${cardBg}`}>
                        <Calendar size={20} className={isHeritage ? 'text-amber-400' : 'text-blue-400'} />
                        <div>
                            <p className={`text-xs uppercase tracking-widest font-mono mb-1 ${isHeritage ? 'text-amber-600/50' : 'text-blue-600/50'}`}>Date</p>
                            <p className={`font-medium ${isHeritage ? 'text-amber-100' : 'text-blue-100'}`}>{event.date}</p>
                        </div>
                    </div>
                    <div className={`rounded-xl border p-5 flex items-start gap-4 ${cardBg}`}>
                        <MapPin size={20} className={isHeritage ? 'text-amber-400' : 'text-blue-400'} />
                        <div>
                            <p className={`text-xs uppercase tracking-widest font-mono mb-1 ${isHeritage ? 'text-amber-600/50' : 'text-blue-600/50'}`}>Venue</p>
                            <p className={`font-medium ${isHeritage ? 'text-amber-100' : 'text-blue-100'}`}>{event.venue}</p>
                        </div>
                    </div>
                    <div className={`rounded-xl border p-5 flex items-start gap-4 ${cardBg}`}>
                        <Users size={20} className={isHeritage ? 'text-amber-400' : 'text-blue-400'} />
                        <div>
                            <p className={`text-xs uppercase tracking-widest font-mono mb-1 ${isHeritage ? 'text-amber-600/50' : 'text-blue-600/50'}`}>Organizer</p>
                            <p className={`font-medium ${isHeritage ? 'text-amber-100' : 'text-blue-100'}`}>{event.organizer}</p>
                        </div>
                    </div>
                    {event.prizePool && event.prizePool !== '—' && (
                        <div className={`rounded-xl border p-5 flex items-start gap-4 ${cardBg}`}>
                            <Award size={20} className={isHeritage ? 'text-amber-400' : 'text-blue-400'} />
                            <div>
                                <p className={`text-xs uppercase tracking-widest font-mono mb-1 ${isHeritage ? 'text-amber-600/50' : 'text-blue-600/50'}`}>Prize Pool</p>
                                <p className={`font-medium ${isHeritage ? 'text-amber-200' : 'text-blue-200'}`}>{event.prizePool}</p>
                            </div>
                        </div>
                    )}
                    <div className={`rounded-xl border p-5 flex items-start gap-4 ${cardBg}`}>
                        <Award size={20} className={isHeritage ? 'text-amber-400' : 'text-blue-400'} />
                        <div>
                            <p className={`text-xs uppercase tracking-widest font-mono mb-1 ${isHeritage ? 'text-amber-600/50' : 'text-blue-600/50'}`}>Category</p>
                            <p className={`font-medium capitalize ${isHeritage ? 'text-amber-100' : 'text-blue-100'}`}>
                                {event.category === 'flagship' ? 'Flagship Event' : 'General Event'}
                            </p>
                        </div>
                    </div>
                    <div className={`rounded-xl border p-5 flex items-start gap-4 ${cardBg}`}>
                        <Zap size={20} className={isHeritage ? 'text-amber-400' : 'text-blue-400'} />
                        <div>
                            <p className={`text-xs uppercase tracking-widest font-mono mb-1 ${isHeritage ? 'text-amber-600/50' : 'text-blue-600/50'}`}>Fee</p>
                            <PricingDisplay event={event} />
                        </div>
                    </div>
                    {isHeritage ? (
                        <button
                            type="button"
                            onClick={handleViewRulebook}
                            className={`rounded-xl border p-5 flex items-start gap-4 text-left transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/[0.03] ${cardBg}`}
                        >
                            <ScrollText size={20} className="text-amber-400" />
                            <div>
                                <p className="text-xs uppercase tracking-widest font-mono mb-1 text-amber-600/50">Rulebook</p>
                                <p className="font-medium text-amber-100">View event rules and judging flow</p>
                            </div>
                        </button>
                    ) : (
                        <a
                            href={getDriveViewUrl(event.rulebookDownloadUrl || event.rulebookUrl || event.ruleBookUrl || event.rulesUrl || '#')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`rounded-xl border p-5 flex items-start gap-4 text-left transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/[0.03] ${cardBg} ${(!event.rulebookDownloadUrl && !event.rulebookUrl && !event.ruleBookUrl && !event.rulesUrl) ? 'opacity-40 pointer-events-none cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                            <Download size={20} className="text-blue-400" />
                            <div>
                                <p className="text-xs uppercase tracking-widest font-mono mb-1 text-blue-600/50">Rulebook</p>
                                <p className="font-medium text-blue-100">Download event rulebook</p>
                            </div>
                        </a>
                    )}
                    {event.websiteUrl && (
                        <a
                            href={event.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`rounded-xl border p-5 flex items-start gap-4 text-left transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/[0.03] ${cardBg}`}
                        >
                            <Globe size={20} className={isHeritage ? 'text-amber-400' : 'text-blue-400'} />
                            <div>
                                <p className={`text-xs uppercase tracking-widest font-mono mb-1 ${isHeritage ? 'text-amber-600/50' : 'text-blue-600/50'}`}>Website</p>
                                <p className={`font-medium ${isHeritage ? 'text-amber-100' : 'text-blue-100'}`}>Visit for more information & updates</p>
                            </div>
                        </a>
                    )}
                    {event.coordinator?.name && (
                        <div className={`rounded-xl border p-5 flex items-start gap-4 ${cardBg}`}>
                            <Phone size={20} className={isHeritage ? 'text-amber-400' : 'text-blue-400'} />
                            <div>
                                <p className={`text-xs uppercase tracking-widest font-mono mb-1 ${isHeritage ? 'text-amber-600/50' : 'text-blue-600/50'}`}>Coordinator</p>
                                <p className={`font-medium ${isHeritage ? 'text-amber-100' : 'text-blue-100'}`}>{event.coordinator.name}</p>
                                {event.coordinator.phone && (
                                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                                        <a href={`tel:${event.coordinator.phone}`} className={`text-xs font-mono flex items-center gap-1 hover:opacity-80 transition-opacity ${isHeritage ? 'text-amber-400/70' : 'text-blue-400/70'}`}>
                                            {event.coordinator.phone}
                                        </a>

                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div className={`rounded-xl border p-6 ${cardBg}`}>
                    <div className="flex items-center gap-2 mb-4">
                        <Zap size={16} className={isHeritage ? 'text-amber-400' : 'text-blue-400'} />
                        <span className={`text-xs font-cinzel uppercase tracking-widest ${isHeritage ? 'text-amber-500/70' : 'text-blue-500/70'}`}>Participate</span>
                        {(() => {
                            const pc = event.participationConfig;
                            const mode = pc?.mode || (event.eventType === 'team' ? 'team' : 'individual');
                            const min = pc?.minMembers || event.teamSizeMin;
                            const max = pc?.maxMembers || event.teamSizeMax;
                            const exact = pc?.exactMembers || null;

                            if (mode === 'team') return (
                                <span className={`ml-auto text-xs font-mono ${textMuted}`}>
                                    {exact ? `Members: Exactly ${exact}` : `Team: ${min}–${max} members`}
                                </span>
                            );
                            if (mode === 'both') return (
                                <span className={`ml-auto text-xs font-mono ${textMuted}`}>
                                    {exact ? `Individual or Team of ${exact}` : `Individual or Team (${min}–${max})`}
                                </span>
                            );
                            return (
                                <span className={`ml-auto text-xs font-mono ${textMuted}`}>
                                    Solo Event
                                </span>
                            );
                        })()}
                    </div>

                    <div className={`mb-4 rounded-lg border px-4 py-3 text-xs leading-relaxed ${isHeritage ? 'border-amber-800/30 bg-amber-950/20 text-amber-100/75' : 'border-blue-800/30 bg-blue-950/20 text-blue-100/75'}`}>
                        {event.slug === 'c2c-project-display'
                            ? 'This event is specifically for showcasing innovative projects from L.D. College of Engineering. No registrations are required to attend or view the presentations.'
                            : isRegistered
                            ? 'You are already registered for this event.'
                            : event.unstopLink
                                ? (
                                    <div className="relative overflow-hidden rounded-xl border border-blue-500/30 bg-gradient-to-br from-blue-950/20 to-black/40 p-5 mt-2 mb-4 group transition-all hover:bg-blue-950/30">
                                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.1)_0%,transparent_60%)]" />
                                        <div className="relative z-10">
                                            <div className="flex items-center gap-2 mb-3">
                                                <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                                                <h4 className="font-cinzel text-xs font-bold uppercase tracking-[0.2em] text-blue-100">External Registration</h4>
                                            </div>
                                            <p className="text-xs text-blue-100/70 leading-relaxed mb-4 font-light">
                                                Registration for this event is managed through our partner platform, <strong>Unstop</strong>. Please use the button below to complete your registration.
                                            </p>
                                            <div className="flex items-center gap-2 text-[10px] font-mono text-blue-300/60 bg-white/5 border border-white/5 px-3 py-1.5 rounded-lg">
                                                <ShieldCheck size={12} className="shrink-0" />
                                                <span>OFFICIAL PARTNER: UNSTOP</span>
                                            </div>
                                        </div>
                                    </div>
                                )
                                : isHackathonEvent(event)
                                    ? (event.isRegistrationOpen === false)
                                        ? (
                                            <div className="flex flex-col gap-2">
                                                <p className="text-amber-400 font-bold uppercase tracking-widest text-[10px]">Selections are managed externally.</p>
                                                <p>Selected teams can complete payment from their dashboard.</p>
                                            </div>
                                        )
                                        : (registrationStatus === 'registration_open')
                                            ? (
                                                <div className="relative overflow-hidden rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-950/20 to-black/40 p-5 mt-2 mb-4 group transition-all hover:bg-amber-950/30">
                                                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(217,119,6,0.1)_0%,transparent_60%)]" />
                                                    <div className="relative z-10">
                                                        <div className="flex items-center gap-2 mb-3">
                                                            <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                                                            <h4 className="font-cinzel text-xs font-bold uppercase tracking-[0.2em] text-amber-100">Special Hackathon registration</h4>
                                                        </div>
                                                        <p className="text-xs text-amber-100/70 leading-relaxed mb-4 font-light">
                                                            Join the flagship 24-hour innovation challenge. You can register directly on this portal by adding to cart, or use our official partner channel below.
                                                        </p>
                                                        <div className="flex flex-col gap-2.5">
                                                            <div className="flex items-center gap-2 text-[10px] font-mono text-red-400/80 bg-red-950/20 border border-red-900/30 px-3 py-1.5 rounded-lg">
                                                                <AlertCircle size={12} className="shrink-0" />
                                                                <span>STRICT NO-REFUND POLICY APPLIES</span>
                                                            </div>
                                                            <div className="flex items-center gap-2 text-[10px] font-mono text-amber-300/60 bg-white/5 border border-white/5 px-3 py-1.5 rounded-lg">
                                                                <ShieldCheck size={12} className="shrink-0" />
                                                                <span>OFFICIAL PARTNER: UNSTOP</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )
                                            : (registrationStatus === 'registration_closed')
                                                ? 'Registration for this event is currently closed.'
                                                : 'Registration coming soon, though you can register on the portal to get updates when registration opens.'
                                    : event.isCapacityFull
                                        ? 'Registration for this event is closed as the capacity is full.'
                                        : (registrationStatus === 'registration_closed' || event.isRegistrationOpen === false)
                                            ? 'Registration for this event is currently closed.'
                                            : registrationStatus === 'registration_starting_soon'
                                                ? 'Registration coming soon, though you can register on the portal to get updates when registration opens.'
                                                : 'Registration is now open! Please proceed with the registration form.'}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        {!event.unstopLink && event.slug !== 'c2c-project-display' && (!(registrationStatus === 'registration_open' || (isTester && registrationStatus !== 'registration_closed')) || isRegistered || (isHackathonEvent(event) && event.isRegistrationOpen === false)) && (
                            <button
                                onClick={handleRegister}
                                className={`sm:col-span-12 group relative flex items-center justify-center gap-3 px-8 py-4 rounded-xl font-cinzel text-xs font-bold tracking-[0.3em] uppercase transition-all duration-500 overflow-hidden border ${borderColor} ${isHeritage ? 'text-amber-100 hover:text-white' : 'text-blue-100 hover:text-white'} ${(isRegistered || (isHackathonEvent(event) && event.isRegistrationOpen === false)) ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(255,255,255,0.05)] active:scale-[0.98]'}`}
                                disabled={isRegistered || (isHackathonEvent(event) && event.isRegistrationOpen === false)}
                            >
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 animate-shine" />
                                <span className="relative z-10 flex items-center justify-center gap-2">
                                    {isRegistered ? <><Check size={18} /> Registered</> : event.isCapacityFull ? 'Capacity Full' : (registrationStatus === 'registration_closed' || event.isRegistrationOpen === false) ? 'Registration Closed' : 'Coming Soon'}
                                </span>
                            </button>
                        )}

                        {event.unstopLink && event.slug !== 'c2c-project-display' && (
                            <button
                                type="button"
                                onClick={() => window.open(event.unstopLink, '_blank', 'noopener,noreferrer')}
                                className={`sm:col-span-12 flex items-center justify-center gap-3 py-4 px-6 font-cinzel text-sm tracking-widest uppercase font-bold rounded-lg border transition-all hover:bg-white/5 ${isHeritage ? 'border-amber-700/50 text-amber-200 bg-amber-900/20 hover:bg-amber-800/40' : 'border-blue-700/50 text-blue-200 bg-blue-900/20 hover:bg-blue-800/40'}`}
                            >
                                <div className="bg-white rounded-md p-1 shrink-0 shadow-sm">
                                    <img src="/unstop.png" alt="Unstop" className="h-5 w-5 object-contain" />
                                </div>
                                Register on Unstop
                            </button>
                        )}

                        {!event.unstopLink && event.slug !== 'c2c-project-display' && (registrationStatus === 'registration_open' || (isTester && registrationStatus !== 'registration_closed')) && event.isRegistrationOpen !== false && !isRegistered && (
                            <>
                                <button
                                    onClick={(e) => {
                                        e.preventDefault();
                                        if (isInCart && isInCart(event._id)) {
                                            removeFromCart && removeFromCart(event._id);
                                        } else {
                                            addToCart && addToCart(event);
                                        }
                                    }}
                                    className={`group relative sm:col-span-12 py-4 px-6 font-cinzel text-sm tracking-widest uppercase font-bold overflow-hidden transition-all duration-300 rounded-lg border flex items-center justify-center gap-2 cart-pulse-animation
                                        ${(isInCart && isInCart(event._id))
                                            ? (isHeritage ? 'border-amber-500 bg-amber-900/60 text-amber-100 shadow-[0_0_10px_rgba(245,158,11,0.3)]' : 'border-blue-500 bg-blue-900/60 text-blue-100 shadow-[0_0_10px_rgba(59,130,246,0.3)]')
                                            : (isHeritage ? 'border-amber-400/60 text-amber-300 bg-amber-900/20 hover:bg-amber-700/40 hover:border-amber-300 hover:text-amber-100 font-[800] cart-pulse-animation shadow-[0_0_15px_rgba(245,158,11,0.15)] shadow-amber-900/50' : 'border-blue-400/60 text-blue-300 bg-blue-900/20 hover:bg-blue-700/40 hover:border-blue-300 hover:text-blue-100 font-[800] cart-pulse-animation shadow-[0_0_15px_rgba(59,130,246,0.15)] shadow-blue-900/50')}`}
                                >
                                    {(isInCart && isInCart(event._id))
                                        ? <><Check size={18} /> In Cart</>
                                        : <><Plus size={18} /> Add to Cart</>}
                                </button>
                                {isHackathonEvent(event) && hackathonExternalUrl(event) && (
                                    <button
                                        type="button"
                                        onClick={() => window.open(hackathonExternalUrl(event), '_blank', 'noopener,noreferrer')}
                                        className={`sm:col-span-12 flex items-center justify-center gap-3 py-3 px-6 font-cinzel text-xs tracking-widest uppercase font-bold rounded-lg border transition-all hover:bg-white/5 ${isHeritage ? 'border-amber-700/50 text-amber-200/90' : 'border-blue-700/50 text-blue-200/90'}`}
                                    >
                                        <div className="bg-white rounded-md p-1 shrink-0 shadow-sm">
                                            <img src="/unstop.png" alt="Unstop" className="h-5 w-5 object-contain" />
                                        </div>
                                        Register on Unstop (partner)
                                    </button>
                                )}
                            </>
                        )}

                        {isHeritage ? (
                            <>
                                <button
                                    onClick={handleViewRulebook}
                                    className="sm:col-span-3 flex items-center justify-center gap-2 py-3 px-4 rounded-lg border font-cinzel text-xs tracking-[0.18em] uppercase transition-all hover:bg-white/5 border-amber-700/40 text-amber-300/80 hover:text-amber-100"
                                >
                                    <ScrollText size={16} />
                                    View Rulebook
                                </button>
                                <a
                                    href={getDriveViewUrl(event.rulebookDownloadUrl || event.rulebookUrl || event.ruleBookUrl || event.rulesUrl || '#')}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`sm:col-span-2 flex items-center justify-center gap-2 py-3 px-4 rounded-lg border font-cinzel text-xs tracking-[0.18em] uppercase transition-all hover:bg-white/5 border-amber-700/40 text-amber-300/80 hover:text-amber-100 ${(!event.rulebookDownloadUrl && !event.rulebookUrl && !event.ruleBookUrl && !event.rulesUrl) ? 'opacity-40 pointer-events-none cursor-not-allowed' : 'cursor-pointer'}`}
                                >
                                    <Download size={16} />
                                    Download
                                </a>
                            </>
                        ) : (
                            <a
                                href={getDriveViewUrl(event.rulebookDownloadUrl || event.rulebookUrl || event.ruleBookUrl || event.rulesUrl || '#')}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`sm:col-span-5 flex items-center justify-center gap-2 py-3 px-4 rounded-lg border font-cinzel text-xs tracking-[0.18em] uppercase transition-all hover:bg-white/5 border-blue-700/40 text-blue-300/80 hover:text-blue-100 ${(!event.rulebookDownloadUrl && !event.rulebookUrl && !event.ruleBookUrl && !event.rulesUrl) ? 'opacity-40 pointer-events-none cursor-not-allowed' : 'cursor-pointer'}`}
                            >
                                <Download size={16} />
                                Download Rulebook
                            </a>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
