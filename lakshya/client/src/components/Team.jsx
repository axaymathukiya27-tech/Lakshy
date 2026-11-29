import { useEffect, useState, useRef, useCallback } from 'react';
import {
    Shield, Cpu, Palette, Briefcase, Megaphone, Camera, X, Linkedin,
    Github, Instagram, Loader2, Aperture, Layers, Radio, Hash,
    Diamond, Share2, Compass, Boxes
} from 'lucide-react';
import gsap from 'gsap';
import './Team.css';
import { usePageReveal } from '../lib/usePageReveal';
import Particles from './Particles';

function avatarUrl(name) {
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=001020&color=00d4ff&size=256&font-size=0.38&bold=true&format=svg`;
}

function PortraitCorner() {
    return (
        <svg viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" width="14" height="14">
            <path d="M1 13 L1 1 L13 1" stroke="rgba(0,212,255,0.4)" strokeWidth="1" fill="none" />
        </svg>
    );
}

const TEAM_CATEGORIES = [
    { id: 'Core-Heads', title: 'Core Heads', subtitle: 'Core Leadership', icon: Shield },
    { id: 'Tech', title: 'Tech Team', subtitle: 'Development & Systems', icon: Cpu },
    { id: 'Sponsorship', title: 'Sponsorship Team', subtitle: 'Partnerships & Funding', icon: Briefcase },
    { id: 'Marketing', title: 'Marketing & Campaigning Team', subtitle: 'Outreach & Campaigns', icon: Radio },
    { id: 'Visual Media', title: 'Visual Media Team', subtitle: 'Photography & Videography', icon: Aperture },
    { id: 'Decoration', title: 'Decoration Team', subtitle: 'Venue & Aesthetics', icon: Diamond },
    { id: 'Production', title: 'Production & Logistics Team', subtitle: 'Operations & Execution', icon: Boxes },
    { id: 'Content', title: 'Content Team', subtitle: 'Writing & Storytelling', icon: Hash },
    { id: 'Graphics', title: 'Graphics Team', subtitle: 'Design & Visuals', icon: Layers },
    { id: 'PR&publicity', title: 'PR & Publicity Team', subtitle: 'Public Relations', icon: Share2 },
    { id: 'Social Media', title: 'Social Media & Content Team', subtitle: 'Digital Presence', icon: Megaphone },
    { id: 'Other', title: 'Support Team', subtitle: 'Specialized Support', icon: Compass },
];

// Deprecated SEAL_SYMBOLS in favor of direct icon rendering

export default function Team({ onNavigate }) {
    const reveal = usePageReveal([400, 850, 1300]);
    const [activeCategory, setActiveCategory] = useState(null);

    const [pendingCategory, setPendingCategory] = useState(null);
    const [organizers, setOrganizers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState(false);

    useEffect(() => {
        const fetchTeam = async () => {
            try {
                setLoading(true);
                const res = await fetch(`${import.meta.env.VITE_API_URL}/coreMembers`);
                const data = await res.json();
                if (data.success) {
                    setOrganizers(data.data);
                } else {
                    setFetchError(true);
                }
            } catch (err) {
                console.error('Failed to fetch team data:', err);
                setFetchError(true);
            } finally {
                setLoading(false);
            }
        };
        fetchTeam();
    }, []);

    const transitionLayerRef = useRef(null);
    const modalBackdropRef = useRef(null);
    const modalScrollRef = useRef(null);
    const isAnimating = useRef(false);
    const gsapCtxRef = useRef(null);


    const openModal = useCallback((category) => {
        if (isAnimating.current) return;
        isAnimating.current = true;
        setPendingCategory(category);

        const layer = transitionLayerRef.current;
        if (!layer) { isAnimating.current = false; return; }

        layer.classList.add('active');

        gsapCtxRef.current?.revert();

        gsapCtxRef.current = gsap.context(() => {
            const tl = gsap.timeline();

            const seal = layer.querySelector('.team-tseal');
            const sealBody = layer.querySelector('.team-tseal-body');
            const rings = layer.querySelectorAll('.team-energy-ring');
            const fragments = layer.querySelectorAll('.team-seal-fragment');
            const burst = layer.querySelector('.team-burst');
            const doorL = layer.querySelector('.team-stone-door--left');
            const doorR = layer.querySelector('.team-stone-door--right');
            const dusts = layer.querySelectorAll('.team-tdust');

            tl.to(layer, {
                backgroundColor: 'rgba(0,5,15,0.9)',
                duration: 0.35,
                ease: 'power2.out',
            }, 0);

            tl.to(seal, {
                opacity: 1,
                scale: 1,
                duration: 0.5,
                ease: 'back.out(1.7)',
                onStart() { gsap.set(seal, { xPercent: -50, yPercent: -50 }); },
            }, 0.1);

            tl.to(sealBody, {
                rotation: 360,
                duration: 1.4,
                ease: 'power1.inOut',
            }, 0.1);

            rings.forEach((ring, i) => {
                tl.to(ring, {
                    scale: 1,
                    opacity: 1,
                    borderColor: 'rgba(0,212,255,0.4)',
                    duration: 0.4,
                    ease: 'power2.out',
                }, 0.3 + i * 0.12);
                tl.to(ring, {
                    scale: 1.5,
                    opacity: 0,
                    borderColor: 'rgba(0,212,255,0)',
                    duration: 0.5,
                    ease: 'power2.in',
                }, 0.6 + i * 0.12);
            });

            const shatterTime = 0.9;

            tl.to(seal, {
                scale: 1.15,
                duration: 0.12,
                ease: 'power2.in',
            }, shatterTime);

            tl.to(seal, {
                opacity: 0,
                scale: 0.3,
                duration: 0.2,
                ease: 'power3.in',
            }, shatterTime + 0.12);

            fragments.forEach((frag, i) => {
                const angle = (i / fragments.length) * Math.PI * 2;
                const dist = 120 + Math.random() * 180;
                tl.to(frag, {
                    opacity: 1,
                    x: Math.cos(angle) * dist,
                    y: Math.sin(angle) * dist,
                    rotation: Math.random() * 360 - 180,
                    scale: 0.4 + Math.random() * 0.8,
                    duration: 0.5,
                    ease: 'power3.out',
                }, shatterTime + 0.1);
                tl.to(frag, {
                    opacity: 0,
                    duration: 0.3,
                    ease: 'power2.in',
                }, shatterTime + 0.4);
            });

            tl.to(burst, {
                opacity: 1,
                scale: 1,
                duration: 0.3,
                ease: 'power2.out',
                backgroundColor: 'rgba(0,212,255,0.2)',
            }, shatterTime + 0.08);
            tl.to(burst, {
                opacity: 0,
                scale: 1.5,
                duration: 0.5,
                ease: 'power2.in',
            }, shatterTime + 0.3);

            const doorsIn = shatterTime + 0.2;

            tl.to(doorL, {
                x: 0,
                duration: 0.45,
                ease: 'power3.out',
            }, doorsIn);
            tl.to(doorR, {
                x: 0,
                duration: 0.45,
                ease: 'power3.out',
            }, doorsIn);

            dusts.forEach((dust, i) => {
                const cx = window.innerWidth / 2;
                const cy = window.innerHeight / 2;
                gsap.set(dust, {
                    x: cx + (Math.random() - 0.5) * 40,
                    y: cy + (Math.random() - 0.5) * window.innerHeight,
                    backgroundColor: '#00d4ff',
                });
                tl.to(dust, {
                    opacity: 0.7,
                    x: `+=${(Math.random() - 0.5) * 100}`,
                    y: `+=${(Math.random() - 0.5) * 60}`,
                    duration: 0.8,
                    ease: 'power1.out',
                }, doorsIn + i * 0.04);
                tl.to(dust, {
                    opacity: 0,
                    duration: 0.4,
                }, doorsIn + 0.6 + i * 0.03);
            });

            const doorsOpen = doorsIn + 0.55;

            tl.to(doorL, {
                x: '-100%',
                duration: 0.6,
                ease: 'power2.inOut',
            }, doorsOpen);
            tl.to(doorR, {
                x: '100%',
                duration: 0.6,
                ease: 'power2.inOut',
            }, doorsOpen);

            tl.call(() => {
                setActiveCategory(category);
                setPendingCategory(null);
                layer.classList.remove('active');

                gsap.set(seal, { opacity: 0, scale: 0 });
                gsap.set(sealBody, { rotation: 0 });
                gsap.set(rings, { scale: 0, opacity: 0, borderColor: 'rgba(0,212,255,0)' });
                gsap.set(fragments, { opacity: 0, x: 0, y: 0, rotation: 0, scale: 1 });
                gsap.set(burst, { opacity: 0, scale: 0 });
                gsap.set(doorL, { x: '-100%' });
                gsap.set(doorR, { x: '100%' });
                gsap.set(dusts, { opacity: 0 });
                gsap.set(layer, { backgroundColor: 'rgba(0,0,0,0)' });
            }, [], doorsOpen + 0.35);

        }, layer);
    }, []);

    useEffect(() => {
        if (!activeCategory) return;

        const backdrop = modalBackdropRef.current;
        const scroll = modalScrollRef.current;
        if (!backdrop || !scroll) { isAnimating.current = false; return; }

        backdrop.classList.add('open');

        const ctx = gsap.context(() => {
            const tl = gsap.timeline({
                onComplete: () => { isAnimating.current = false; },
            });

            const inner = scroll.querySelector('.team-modal-inner');

            tl.to(backdrop, {
                backgroundColor: 'rgba(0,5,15,0.85)',
                duration: 0.3,
                ease: 'power2.out',
            }, 0);

            tl.to(inner, {
                opacity: 1,
                scale: 1,
                y: 0,
                duration: 0.55,
                ease: 'back.out(1.15)',
            }, 0.05);

            const tablets = scroll.querySelectorAll('.team-member-tablet');
            tl.to(tablets, {
                opacity: 1,
                y: 0,
                duration: 0.45,
                stagger: 0.08,
                ease: 'power3.out',
            }, 0.25);
        }, backdrop);

        return () => ctx.revert();
    }, [activeCategory]);

    const closeModal = useCallback(() => {
        if (isAnimating.current) return;
        isAnimating.current = true;

        const backdrop = modalBackdropRef.current;
        const scroll = modalScrollRef.current;
        const layer = transitionLayerRef.current;

        if (!backdrop || !scroll) {
            setActiveCategory(null);
            isAnimating.current = false;
            return;
        }

        const tl = gsap.timeline({
            onComplete: () => {
                backdrop.classList.remove('open');
                setActiveCategory(null);
                if (layer) {
                    const doorL = layer.querySelector('.team-stone-door--left');
                    const doorR = layer.querySelector('.team-stone-door--right');
                    gsap.set(layer, { backgroundColor: 'rgba(0,0,0,0)' });
                    if (doorL) gsap.set(doorL, { x: '-100%' });
                    if (doorR) gsap.set(doorR, { x: '100%' });
                    layer.classList.remove('active');
                }
                isAnimating.current = false;
            },
        });

        const tablets = scroll.querySelectorAll('.team-member-tablet');
        tl.to(tablets, {
            opacity: 0,
            y: -14,
            duration: 0.25,
            stagger: { amount: 0.1, from: 'end' },
            ease: 'power2.in',
        }, 0);

        const inner = scroll.querySelector('.team-modal-inner');
        tl.to(inner, {
            opacity: 0,
            scale: 0.88,
            y: 25,
            duration: 0.35,
            ease: 'power3.in',
        }, 0.1);

        if (layer) {
            layer.classList.add('active');
            const doorL = layer.querySelector('.team-stone-door--left');
            const doorR = layer.querySelector('.team-stone-door--right');
            const dusts = layer.querySelectorAll('.team-tdust');

            if (doorL && doorR) {
                tl.fromTo(doorL, { x: '-100%' }, {
                    x: 0,
                    duration: 0.4,
                    ease: 'power3.in',
                }, 0.15);
                tl.fromTo(doorR, { x: '100%' }, {
                    x: 0,
                    duration: 0.4,
                    ease: 'power3.in',
                }, 0.15);

                dusts.forEach((dust, i) => {
                    const cx = window.innerWidth / 2;
                    const cy = window.innerHeight / 2;
                    gsap.set(dust, {
                        x: cx + (Math.random() - 0.5) * 40,
                        y: cy + (Math.random() - 0.5) * window.innerHeight,
                        backgroundColor: '#00d4ff',
                    });
                    tl.to(dust, { opacity: 0.5, duration: 0.4 }, 0.2 + i * 0.03);
                    tl.to(dust, { opacity: 0, duration: 0.3 }, 0.5 + i * 0.02);
                });

                tl.to(doorL, {
                    x: '-100%',
                    duration: 0.45,
                    ease: 'power2.inOut',
                }, 0.6);
                tl.to(doorR, {
                    x: '100%',
                    duration: 0.45,
                    ease: 'power2.inOut',
                }, 0.6);
            }
        }

        tl.to(backdrop, {
            backgroundColor: 'rgba(0,0,0,0)',
            duration: 0.3,
            ease: 'power2.in',
        }, 0.4);
    }, []);

    useEffect(() => {
        return () => { gsapCtxRef.current?.revert(); };
    }, []);

    return (
        <div className="relative w-full h-full flex items-start justify-center overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-[#000510]/40 via-black/20 to-[#001830]/10" />
            <div className="absolute inset-0 saturate-[1.5] contrast-[1.2] opacity-80 z-0 pointer-events-none">
                <Particles customOpacity="opacity-90" color={{ r: 99, g: 179, b: 237 }} />
            </div>

            <div className="absolute top-1/4 right-1/3 w-96 h-96 bg-blue-600/10 rounded-full blur-[120px] animate-pulse-slow" />
            <div className="absolute bottom-1/3 left-1/4 w-96 h-96 bg-cyan-700/10 rounded-full blur-[120px] animate-pulse-slow-delayed" />

            <div className="relative z-10 w-full max-w-7xl px-4 md:px-8 pt-20 pb-32 md:pt-12 overflow-y-auto overflow-x-hidden max-h-screen scrollbar-custom">
                <div className={`text-center mb-12 md:mb-16 transition-all duration-1000 ${reveal >= 1 ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
                    <div className="inline-block relative mb-6">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-500/20 to-transparent blur-xl" />
                        <h2 className="relative text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight">
                            <span className="bg-gradient-to-br from-blue-200 via-cyan-400 to-blue-500 bg-clip-text text-transparent font-sans uppercase tracking-[0.05em] sm:tracking-[0.1em]">
                                The Network
                            </span>
                        </h2>
                    </div>
                    <p className="text-sm md:text-xl text-blue-100/70 font-light max-w-3xl mx-auto leading-relaxed px-4">
                        The architects of the digital mesh. Each node contributing
                        to the global synchronization.
                    </p>
                </div>

                <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12 transition-all duration-1000 ${reveal >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0'}`}>
                    {loading && (
                        <div className="col-span-full flex flex-col items-center justify-center py-20 text-blue-400/50">
                            <Loader2 size={32} className="animate-spin mb-3" />
                            <p className="text-xs tracking-widest uppercase font-light">Loading Network...</p>
                        </div>
                    )}
                    {fetchError && !loading && (
                        <div className="col-span-full text-center py-20">
                            <p className="text-blue-400/40 text-sm font-light tracking-widest uppercase">Unable to load team data. Please try again later.</p>
                        </div>
                    )}
                    {!loading && !fetchError && (() => {
                        const grouped = organizers.reduce((acc, member) => {
                            const team = member.team || 'Other';
                            if (!acc[team]) acc[team] = [];
                            acc[team].push(member);
                            return acc;
                        }, {});

                        const activeCategories = Object.keys(grouped).map(teamId => {
                            const predefined = TEAM_CATEGORIES.find(c => c.id === teamId || c.title === teamId);
                            if (predefined) {
                                return { ...predefined, id: teamId, members: grouped[teamId] };
                            }
                            return {
                                id: teamId,
                                title: teamId,
                                subtitle: 'Team Sector',
                                icon: Shield,
                                members: grouped[teamId]
                            };
                        });

                        return activeCategories.map(category => {
                            const Icon = category.icon;
                            const members = category.members;
                            if (members.length === 0) return null;

                            return (
                                <div
                                    key={category.id}
                                    className="team-category-panel"
                                    onClick={() => openModal({ ...category, members })}
                                >
                                    <div className="absolute inset-0 bg-gradient-to-br from-blue-900/10 to-stone-900/30 rounded" />

                                    <div className="relative p-7">
                                        <div className="flex items-center gap-5 mb-4">
                                            <div className="team-seal">
                                                <Icon size={26} className="text-blue-400/80" />
                                                <span className="team-count-badge">{members.length}</span>
                                            </div>
                                            <div>
                                                <h3 className="text-xl font-semibold text-blue-100 font-sans tracking-wide">
                                                    {category.title}
                                                </h3>
                                                <p className="text-xs text-blue-500/50 tracking-[0.25em] uppercase font-light">
                                                    {category.subtitle}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="h-px bg-gradient-to-r from-transparent via-blue-700/20 to-transparent mb-4" />
                                        <p className="text-sm text-blue-100/50 font-light leading-relaxed">
                                            {members.length} active {members.length === 1 ? 'node' : 'nodes'} &middot; Access protocols
                                        </p>
                                    </div>

                                    <div className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-700 pointer-events-none overflow-hidden rounded">
                                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-500/5 to-transparent animate-shine" />
                                    </div>
                                </div>
                            );
                        });
                    })()}
                </div>

                <div className={`text-center transition-all duration-1000 delay-500 ${reveal >= 3 ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
                    <button
                        onClick={() => onNavigate(0)}
                        className="group relative px-10 py-4 text-base font-medium text-blue-100 border border-blue-700/40 hover:border-blue-500/60 rounded-sm overflow-hidden transition-all duration-300 hover:scale-105"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-900/20 to-stone-900/20 group-hover:from-blue-800/30 group-hover:to-stone-800/30 transition-all duration-300" />
                        <span className="relative z-10 tracking-wider uppercase">Return to Home</span>
                    </button>
                </div>
                <br />
                <br />
            </div>

            {/* Desktop footer only */}
            <div className="hidden md:flex absolute bottom-4 left-8 right-8 justify-between items-center text-blue-400/40 font-bold text-xs font-cinzel tracking-[0.3em] pointer-events-none">
                <span>CHAPTER V</span>
                <span>THE PERSPECTIVE</span>
            </div>

            <div ref={transitionLayerRef} className="team-transition-layer" style={{ backgroundColor: 'rgba(0,0,0,0)' }}>
                <div className="team-tseal">
                    <div className="team-tseal-body flex items-center justify-center p-3">
                        {pendingCategory ? (
                            <pendingCategory.icon size={44} className="text-blue-400 drop-shadow-[0_0_15px_rgba(0,212,255,0.6)]" />
                        ) : (
                            <Shield size={44} className="text-blue-400 drop-shadow-[0_0_15px_rgba(0,212,255,0.6)]" />
                        )}
                    </div>
                </div>

                <div className="team-energy-ring team-energy-ring--1" />
                <div className="team-energy-ring team-energy-ring--2" />
                <div className="team-energy-ring team-energy-ring--3" />

                {Array.from({ length: 12 }).map((_, i) => (
                    <div key={`frag-${i}`} className="team-seal-fragment" style={{
                        width: `${8 + Math.random() * 10}px`,
                        height: `${8 + Math.random() * 10}px`,
                        borderRadius: `${Math.random() * 4}px`,
                        backgroundColor: '#00d4ff',
                    }} />
                ))}

                <div className="team-burst" />

                <div className="team-stone-door team-stone-door--left">
                    <div className="team-stone-door-surface" />
                    <div className="team-stone-door-edge" />
                </div>

                <div className="team-stone-door team-stone-door--right">
                    <div className="team-stone-door-surface" />
                    <div className="team-stone-door-edge" />
                </div>

                {Array.from({ length: 10 }).map((_, i) => (
                    <div key={`dust-${i}`} className="team-tdust" style={{
                        width: `${2 + Math.random() * 3}px`,
                        height: `${2 + Math.random() * 3}px`,
                    }} />
                ))}
            </div>

            <div
                ref={modalBackdropRef}
                className="team-modal-backdrop"
                onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
                onWheel={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onTouchMove={(e) => e.stopPropagation()}
                onTouchEnd={(e) => e.stopPropagation()}
            >
                {activeCategory && (
                    <div ref={modalScrollRef} className="team-modal-scroll overflow-y-auto">
                        <div className="team-modal-inner">
                            <div className="team-modal-surface" />
                            <div className="team-modal-content">
                                <div className="team-modal-header">
                                    <button className="team-modal-close" onClick={closeModal}>
                                        <X size={16} />
                                    </button>
                                    <h3 className="team-modal-title">{activeCategory.title}</h3>
                                    <div className="team-modal-divider" />
                                    <p className="text-sm text-blue-100/40 font-light tracking-[0.3em] uppercase">
                                        {activeCategory.subtitle} &middot; {activeCategory.members.length} Active Nodes
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-8">
                                    {activeCategory.members.map((member, i) => (
                                        <div key={i} className="team-member-tablet">
                                            <div className="team-tablet-stone" />
                                            <div className="team-tablet-wear" />
                                            <div className="team-tablet-glow" />
                                            <div className="team-tablet-shine" />

                                            <div className="team-portrait-frame">
                                                <img
                                                    src={member.image || member.profileImage || avatarUrl(member.fullName || member.name || 'User')}
                                                    alt={member.fullName || member.name}
                                                    className="team-portrait-img"
                                                    onError={e => { e.target.src = avatarUrl(member.fullName || member.name || 'User'); }}
                                                />
                                                <div className="team-portrait-corner team-portrait-corner--tl"><PortraitCorner /></div>
                                                <div className="team-portrait-corner team-portrait-corner--tr"><PortraitCorner /></div>
                                                <div className="team-portrait-corner team-portrait-corner--bl"><PortraitCorner /></div>
                                                <div className="team-portrait-corner team-portrait-corner--br"><PortraitCorner /></div>
                                            </div>

                                            <div className="team-tablet-text">
                                                <p className="team-member-name">{member.fullName || member.name}</p>
                                                <p className="team-member-role">{member.otherTeamName || member.team}</p>
                                                <div className="team-member-divider" />
                                                {(member.description || member.desc) && (
                                                    <p className="team-member-desc">{member.description || member.desc}</p>
                                                )}
                                                {/* Social links */}
                                                {(member.linkedinUrl || member.linkedin || member.githubUrl || member.github || member.instagramUrl || member.instagram) && (
                                                    <div className="team-social-links">
                                                        {(member.linkedinUrl || member.linkedin) && (
                                                            <a
                                                                href={member.linkedinUrl || member.linkedin}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="team-social-link linkedin"
                                                                onClick={e => e.stopPropagation()}
                                                                title="LinkedIn"
                                                            >
                                                                <Linkedin size={18} />
                                                            </a>
                                                        )}
                                                        {(member.githubUrl || member.github) && (
                                                            <a
                                                                href={member.githubUrl || member.github}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="team-social-link github"
                                                                onClick={e => e.stopPropagation()}
                                                                title="GitHub"
                                                            >
                                                                <Github size={18} />
                                                            </a>
                                                        )}
                                                        {(member.instagramUrl || member.instagram) && (
                                                            <a
                                                                href={member.instagramUrl || member.instagram}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="team-social-link instagram"
                                                                onClick={e => e.stopPropagation()}
                                                                title="Instagram"
                                                            >
                                                                <Instagram size={18} />
                                                            </a>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="team-tablet-base" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
