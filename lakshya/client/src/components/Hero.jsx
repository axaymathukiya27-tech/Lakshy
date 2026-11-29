import { useEffect, useState, useRef, useCallback } from 'react';
import SlotMachineText from './SlotMachineText';
import Particles from './Particles.jsx';
import UPIMarketingBanner from './UPIMarketingBanner';

/* ─── Count-up hook ─────────────────────────────────────────── */
function useCountUp(target, duration = 2000, startDelay = 500) {
    const [count, setCount] = useState(0);
    const [started, setStarted] = useState(false);
    useEffect(() => {
        const t = setTimeout(() => setStarted(true), startDelay);
        return () => clearTimeout(t);
    }, [startDelay]);
    useEffect(() => {
        if (!started || typeof target !== 'number') {
            if (typeof target !== 'number') setCount(target);
            return;
        }
        const start = performance.now();
        let raf;
        function tick(now) {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.floor(eased * target));
            if (progress < 1) raf = requestAnimationFrame(tick);
        }
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [started, target, duration]);
    return count;
}

/* ─── Countdown hook ────────────────────────────────────────── */
function useCountdown(targetDate) {
    const [timeLeft, setTimeLeft] = useState({ d: 0, h: 0, m: 0, s: 0 });
    useEffect(() => {
        function calc() {
            const diff = new Date(targetDate) - Date.now();
            if (diff <= 0) return setTimeLeft({ d: 0, h: 0, m: 0, s: 0 });
            setTimeLeft({
                d: Math.floor(diff / 86400000),
                h: Math.floor((diff % 86400000) / 3600000),
                m: Math.floor((diff % 3600000) / 60000),
                s: Math.floor((diff % 60000) / 1000),
            });
        }
        calc();
        const id = setInterval(calc, 1000);
        return () => clearInterval(id);
    }, [targetDate]);
    return timeLeft;
}

/* ─── Stat card ─────────────────────────────────────────────── */
function StatCard({ stat, delay }) {
    const count = useCountUp(stat.value, 2200, 900 + delay);
    const [visible, setVisible] = useState(false);
    const [hovered, setHovered] = useState(false);
    useEffect(() => {
        const t = setTimeout(() => setVisible(true), 700 + delay);
        return () => clearTimeout(t);
    }, [delay]);

    return (
        <div
            className={`text-center transition-all duration-700 cursor-default select-none
                ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
        >
            <div className="relative inline-block px-4 py-2">
                <div className={`absolute inset-0 rounded border transition-all duration-500
                    ${hovered ? 'border-amber-500/60 shadow-[0_0_20px_rgba(201,147,58,0.25)]' : 'border-transparent'}`} />
                <div className={`absolute inset-0 bg-amber-500/10 rounded blur-xl transition-opacity duration-500
                    ${hovered ? 'opacity-100' : 'opacity-0'}`} />
                <div className="relative">
                    <span className={`font-cinzel text-3xl md:text-4xl font-bold text-transparent bg-clip-text
                        bg-gradient-to-b transition-all duration-300
                        ${hovered ? 'from-amber-100 to-amber-400' : 'from-amber-200 to-amber-500'}`}>
                        {count}{stat.suffix}
                    </span>
                </div>
                <p className={`text-xs tracking-[0.25em] uppercase mt-1 font-light transition-colors duration-300
                    ${hovered ? 'text-amber-400/80' : 'text-amber-100/50'}`}>{stat.label}</p>
            </div>
        </div>
    );
}

/* ─── Countdown unit ────────────────────────────────────────── */
function CountdownUnit({ value, label }) {
    const display = String(value).padStart(2, '0');
    const [flip, setFlip] = useState(false);
    const prev = useRef(value);
    useEffect(() => {
        if (prev.current !== value) {
            setFlip(true);
            const t = setTimeout(() => setFlip(false), 300);
            prev.current = value;
            return () => clearTimeout(t);
        }
    }, [value]);
    return (
        <div className="flex flex-col items-center">
            <div className="relative">
                <div className="absolute inset-0 bg-amber-500/10 blur-md rounded" />
                <div className="relative border border-amber-700/40 bg-stone-950/70 px-3 py-1.5 min-w-[3.2rem] text-center rounded-sm overflow-hidden">
                    <span className={`font-oxanium text-xl md:text-2xl font-bold text-amber-300 tabular-nums tracking-wider block
                        transition-all duration-300 ${flip ? 'opacity-0 -translate-y-2' : 'opacity-100 translate-y-0'}`}>
                        {display}
                    </span>
                </div>
            </div>
            <span className="text-amber-100/35 text-[9px] tracking-[0.25em] uppercase mt-1.5">{label}</span>
        </div>
    );
}

/* ─── SVG corner accents ────────────────────────────────────── */
function CornerAccents({ visible }) {
    const lineClass = "stroke-amber-600/40 stroke-[1.5] fill-none";
    const dotClass = "fill-amber-500/50";
    const dash = 80;
    const offset = visible ? 0 : dash;
    const transition = (delay) => ({ transition: `stroke-dashoffset 1.4s cubic-bezier(0.4,0,0.2,1) ${delay}s` });

    return (
        <>
            <svg className="absolute top-3 left-3 w-12 h-12 pointer-events-none" viewBox="0 0 48 48">
                <path d="M 48 2 L 2 2 L 2 48" className={lineClass} strokeDasharray={dash} strokeDashoffset={offset} style={transition(0.5)} />
                <circle cx="2" cy="2" r="2.5" className={dotClass} />
            </svg>
            <svg className="absolute top-3 right-3 w-12 h-12 pointer-events-none" viewBox="0 0 48 48">
                <path d="M 0 2 L 46 2 L 46 48" className={lineClass} strokeDasharray={dash} strokeDashoffset={offset} style={transition(0.7)} />
                <circle cx="46" cy="2" r="2.5" className={dotClass} />
            </svg>
            <svg className="absolute bottom-3 left-3 w-12 h-12 pointer-events-none" viewBox="0 0 48 48">
                <path d="M 48 46 L 2 46 L 2 0" className={lineClass} strokeDasharray={dash} strokeDashoffset={offset} style={transition(0.9)} />
                <circle cx="2" cy="46" r="2.5" className={dotClass} />
            </svg>
            <svg className="absolute bottom-3 right-3 w-12 h-12 pointer-events-none" viewBox="0 0 48 48">
                <path d="M 0 46 L 46 46 L 46 0" className={lineClass} strokeDasharray={dash} strokeDashoffset={offset} style={transition(1.1)} />
                <circle cx="46" cy="46" r="2.5" className={dotClass} />
            </svg>
        </>
    );
}

/* ─── Scroll indicator ──────────────────────────────────────── */
function ScrollIndicator({ visible }) {
    return (
        <div className={`absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5
            transition-all duration-1000 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
            <span className="text-amber-100/25 text-[9px] tracking-[0.45em] uppercase">Scroll</span>
            <div className="flex flex-col items-center gap-px">
                {[0, 1, 2].map(i => (
                    <svg key={i} className="w-3.5 h-2 text-amber-600/40"
                        style={{ animation: `scrollBounce 1.8s ease-in-out ${i * 0.25}s infinite` }}
                        viewBox="0 0 14 8" fill="none">
                        <path d="M1 1.5L7 6.5L13 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                ))}
            </div>
        </div>
    );
}

/* ─── Horizontal scan line ──────────────────────────────────── */
// eslint-disable-next-line no-unused-vars
function ScanLine() {
    return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-20">
            <div className="absolute left-0 right-0 h-px"
                style={{
                    background: 'linear-gradient(90deg, transparent, rgba(201,147,58,0.15) 20%, rgba(201,147,58,0.3) 50%, rgba(201,147,58,0.15) 80%, transparent)',
                    animation: 'scanLine 8s linear infinite',
                }} />
        </div>
    );
}

/* ─── Ripple button ─────────────────────────────────────────── */
function RippleButton({ onClick, className, style, children }) {
    const [ripples, setRipples] = useState([]);
    const handleClick = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const id = Date.now();
        setRipples(r => [...r, { id, x, y }]);
        setTimeout(() => setRipples(r => r.filter(rp => rp.id !== id)), 800);
        onClick?.();
    };
    return (
        <button onClick={handleClick} className={`relative overflow-hidden ${className}`} style={style}>
            {ripples.map(rp => (
                <span key={rp.id} className="absolute rounded-full bg-white/25 pointer-events-none"
                    style={{
                        left: rp.x - 40, top: rp.y - 40,
                        width: 80, height: 80,
                        animation: 'ripple 0.8s ease-out forwards',
                    }} />
            ))}
            {children}
        </button>
    );
}

/* ─── Constants ─────────────────────────────────────────────── */
const STATS = [
    { value: 10000, suffix: '+', label: 'Visitors' },
    { value: 35, suffix: '+', label: 'Events' },
    { value: 100, suffix: '+', label: 'Colleges' },
];

// Set this to your actual event date
const EVENT_DATE = '2026-04-18T09:00:00';

/* ─── Main Hero ─────────────────────────────────────────────── */
export default function Hero({ onNavigate, isIntroFinished, currentUser }) {
    const [phase, setPhase] = useState(0);
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const [isMobile, setIsMobile] = useState(false);
    const countdown = useCountdown(EVENT_DATE);

    /* Mobile detection */
    useEffect(() => {
        const query = window.matchMedia('(max-width: 1024px)');
        const update = (e) => setIsMobile(e.matches);
        setIsMobile(query.matches);
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);

    /* Staggered phase-in with smoother timing */
    useEffect(() => {
        if (!isIntroFinished) return;
        const timers = [
            setTimeout(() => setPhase(1), 400),
            setTimeout(() => setPhase(2), 1000),
            setTimeout(() => setPhase(3), 1600),
            setTimeout(() => setPhase(4), 2200),
            setTimeout(() => setPhase(5), 3000),
            setTimeout(() => setPhase(6), 4200), // Trigger for 2.0
        ];
        return () => timers.forEach(clearTimeout);
    }, [isIntroFinished]);

    /* Mouse parallax */
    const handleMouseMove = useCallback((e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setMousePos({
            x: (e.clientX - rect.left) / rect.width - 0.5,
            y: (e.clientY - rect.top) / rect.height - 0.5,
        });
    }, []);

    const px = (f) => `${mousePos.x * f}px`;
    const py = (f) => `${mousePos.y * f}px`;

    return (
        <>
            <UPIMarketingBanner />
            <style>{`
                @keyframes scanLine {
                    0%   { transform: translateY(-20px); opacity: 0; }
                    5%   { opacity: 1; }
                    95%  { opacity: 1; }
                    100% { transform: translateY(100vh); opacity: 0; }
                }
                @keyframes ripple {
                    0%   { transform: scale(0); opacity: 1; }
                    100% { transform: scale(10); opacity: 0; }
                }
                @keyframes scrollBounce {
                    0%, 100% { opacity: 0.3; transform: translateY(-4px); }
                    50%       { opacity: 0.8;  transform: translateY(4px);  }
                }
                @keyframes dotPulse {
                    0%, 100% { opacity: 0.4; transform: scale(1);   }
                    50%       { opacity: 1;   transform: scale(1.4); }
                }
                @keyframes floatTitle {
                    0%, 100% { transform: translateY(0px) rotate(0deg);  }
                    33%       { transform: translateY(-8px) rotate(0.5deg); }
                    66%       { transform: translateY(4px) rotate(-0.5deg); }
                }
                @keyframes glowPulse {
                    0%, 100% { opacity: 0.5; }
                    50%       { opacity: 1;   }
                }
                @keyframes textZoomFade {
                    0% { opacity: 0; transform: scale(0.3) translateY(20px); filter: blur(10px); }
                    60% { opacity: 1; transform: scale(1.1) translateY(-5px); filter: blur(0px); }
                    100% { opacity: 1; transform: scale(1) translateY(0); filter: blur(0); }
                }
            `}</style>

            <div className={`relative w-full h-full overflow-x-hidden hide-scrollbar ${isMobile ? 'overflow-y-auto' : 'overflow-hidden'}`} onMouseMove={handleMouseMove}>
                <div className={`relative w-full ${isMobile ? 'min-h-full pt-16 pb-24' : 'h-full'} flex flex-col items-center justify-center px-4`}>
                    <div className="absolute inset-0 bg-gradient-to-br from-stone-950/40 via-black/20 to-amber-950/15 parchment-texture pointer-events-none" />
                    <div className="absolute inset-0 saturate-[1.75] contrast-[1.25] pointer-events-none">
                        <Particles customOpacity="opacity-100" simple={true} />
                    </div>
                    {/* Dark overlay */}
                    <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/50 pointer-events-none" />

                    {/* Parallax glow orbs */}

                    {/* Corner bracket accents */}
                    <CornerAccents visible={phase >= 1} />

                    {/* ── Content stack ── */}
                    <div className="relative z-10 flex flex-col items-center justify-center text-center px-6 py-16 md:px-8 md:py-20 max-w-6xl w-full h-full">

                        {/* College badge */}
                        <div className={`transition-all duration-1000 mb-5 ${phase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'}`}>
                            <div className="inline-flex items-center gap-2.5 border border-amber-700/35 px-4 py-1.5 rounded-full bg-amber-950/25 backdrop-blur-sm">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block"
                                    style={{ animation: 'dotPulse 2s ease-in-out infinite' }} />
                                <p className="font-oxanium text-amber-400/90 text-[10px] md:text-xs tracking-[0.4em] uppercase font-medium">
                                    L.D. College of Engineering · Ahmedabad · Est. 1948
                                </p>
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block"
                                    style={{ animation: 'dotPulse 2s ease-in-out 1s infinite' }} />
                            </div>
                        </div>

                        {/* LAKSHYA — parallax */}
                        <div className={`transition-all duration-1000 mb-1 ${phase >= 1 ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-16 scale-95'}`}>
                            <div className="relative inline-block">
                                <div className="absolute -inset-8 bg-gradient-to-r from-amber-600/20 via-yellow-400/30 to-amber-600/20 blur-[100px] pointer-events-none"
                                    style={{ animation: 'glowPulse 4s ease-in-out infinite' }} />
                                <div className="relative flex flex-row items-end justify-center">
                                    <SlotMachineText
                                        text="LAKSHYA"
                                        trigger={isIntroFinished}
                                        className="relative font-oxanium font-bold md:tracking-[0.12em] text-amber-200 z-10"
                                        style={{
                                            fontSize: 'clamp(2.2rem, 12vw, 8.5rem)',
                                            lineHeight: 1,
                                            textShadow: '0 0 40px rgba(251,191,36,0.4), 0 0 80px rgba(251,191,36,0.2)',
                                            transform: `translate(${px(12)}, ${py(12)})`,
                                            transition: 'transform 0.4s cubic-bezier(0.2, 0, 0.2, 1)',
                                        }}
                                    />

                                    {/* 2.0 text: Keep side-by-side even on mobile but scaled better */}
                                    <div className="relative md:absolute md:left-full md:bottom-0 flex items-end justify-center ml-1 md:ml-1 z-20">
                                        {/* Wrapper for parallax effect so animation doesn't overwrite it */}
                                        <div
                                            style={{
                                                transform: `translate(${px(12)}, ${py(12)})`,
                                                transition: 'transform 0.4s cubic-bezier(0.2, 0, 0.2, 1)',
                                            }}
                                        >
                                            {/* Animation wrapper using Hero phase state rather than CSS delays */}
                                            <div
                                                className={`transition-all duration-[1200ms] ease-out ${phase >= 6 ? 'opacity-100 scale-100 translate-y-0 blur-none' : 'opacity-0 scale-[0.3] translate-y-5 blur-[8px]'}`}
                                            >
                                                <span
                                                    className="block font-oxanium font-bold bg-gradient-to-b from-amber-300 via-orange-500 to-red-600 bg-clip-text text-transparent pr-1 md:pr-4 md:tracking-[0.05em]"
                                                    style={{
                                                        fontSize: 'clamp(1.5rem, 4.5vw, 5rem)',
                                                        lineHeight: 1,
                                                        filter: 'drop-shadow(0 0 15px rgba(239,68,68,0.5)) drop-shadow(0 0 30px rgba(239,68,68,0.3))',
                                                    }}
                                                >
                                                    2.0
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                            </div>
                        </div>

                        {/* 18, 19TH APRIL */}
                        <div className={`transition-all duration-1000 delay-200 w-full max-w-lg px-4 ${phase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
                            <div className="relative flex items-center gap-4 justify-center my-4">
                                <div className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-600/50" />
                                <h2 className="font-oxanium text-lg sm:text-2xl md:text-3xl font-semibold text-amber-50/90 tracking-[0.15em] sm:tracking-[0.3em] uppercase drop-shadow-lg whitespace-nowrap flex items-center justify-center gap-3">
                                    <span>18</span>
                                    <span className="text-amber-500/60 font-light">&</span>
                                    <span>19</span>
                                    <span className="text-amber-100 bg-amber-500/20 px-3 py-1 border border-amber-500/30 rounded-sm text-xs sm:text-sm tracking-[0.4em] ml-1">APRIL</span>
                                </h2>
                                <div className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-600/50" />
                            </div>
                        </div>

                        {/* Tagline */}
                        <div className={`transition-all duration-1000 delay-300 ${phase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
                            <p className="font-oxanium text-sm md:text-lg text-amber-100/55 mb-6 font-light leading-relaxed max-w-lg mx-auto italic tracking-wide">
                                "The Legacy of Innovation"
                            </p>
                        </div>

                        {/* Live countdown */}
                        <div className={`transition-all duration-1000 delay-350 mb-7 ${phase >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
                            <p className="text-amber-100/25 text-[9px] tracking-[0.4em] uppercase mb-3 font-light font-oxanium">
                                Event begins in
                            </p>
                            <div className="flex items-end gap-2 md:gap-3 justify-center">
                                <CountdownUnit value={countdown.d} label="Days" />
                                <span className="text-amber-600/50 text-xl font-light mb-5">:</span>
                                <CountdownUnit value={countdown.h} label="Hours" />
                                <span className="text-amber-600/50 text-xl font-light mb-5">:</span>
                                <CountdownUnit value={countdown.m} label="Mins" />
                                <span className="text-amber-600/50 text-xl font-light mb-5">:</span>
                                <CountdownUnit value={countdown.s} label="Secs" />
                            </div>
                        </div>

                        {/* live stats */}
                        <div className={`flex flex-wrap items-center justify-center gap-6 md:gap-16 mt-4 transition-all duration-1000 delay-500
                            ${phase >= 4 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
                            {STATS.map((s, i) => <StatCard key={i} stat={s} delay={i * 150} />)}
                        </div>

                        {/* CTAs */}
                        <div className={`flex flex-col sm:flex-row items-center gap-4 mt-8 md:mt-10 transition-all duration-1000 delay-700
                            ${phase >= 5 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
                            {!currentUser && (
                                <button
                                    onClick={() => onNavigate('login')}
                                    className={`w-full sm:w-auto group relative px-8 py-3 ${!currentUser ? 'bg-amber-500/10 border border-amber-500/50 text-amber-500' : 'bg-amber-500 text-black'} font-cinzel font-bold tracking-widest uppercase overflow-hidden transition-all duration-300 hover:scale-105 active:scale-95 text-xs sm:text-sm`}
                                >
                                    <div className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500" />
                                    Participate Now
                                </button>
                            )}
                            <button
                                onClick={() => onNavigate(2)}
                                className={`w-full sm:w-auto group relative px-8 py-3 ${!currentUser ? 'bg-amber-500/10 border border-amber-500/50 text-amber-500' : 'bg-amber-500 text-black'} font-cinzel font-bold tracking-widest uppercase overflow-hidden transition-all duration-300 hover:scale-105 active:scale-95 text-xs sm:text-sm`}
                            >
                                <div className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500" />
                                Explore Events
                            </button>
                            {currentUser ? (
                                <button
                                    onClick={() => onNavigate(1)}
                                    className="w-full sm:w-auto group px-8 py-3 border border-amber-500/50 text-amber-500 font-cinzel font-bold tracking-widest uppercase hover:bg-amber-500/10 transition-all duration-300 active:scale-95 text-xs sm:text-sm"
                                >
                                    Our Legacy
                                </button>
                            ) : null}
                            <button
                                onClick={() => onNavigate('alumni')}
                                className={`w-full sm:w-auto group relative px-8 py-3 ${!currentUser ? 'bg-amber-500/10 border border-amber-500/50 text-amber-500' : 'bg-amber-500 text-black'} font-cinzel font-bold tracking-widest uppercase overflow-hidden transition-all duration-300 hover:scale-105 active:scale-95 text-xs sm:text-sm`}
                            >
                                <div className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500" />
                                Call for Alumni
                            </button>
                        </div>
                    </div>

                    {/* Top coordinate bar */}
                    <div className="absolute top-5 left-6 right-6 hidden md:flex justify-between items-center text-amber-100/18 text-[10px] font-light tracking-[0.2em] font-mono">
                        <span>23° 1' 59.2694'' N ·72° 32' 46.0457'' E</span>
                        <span className="font-cinzel text-amber-100/22 tracking-[0.35em]">LAKSHYA · 18 & 19 APRIL</span>
                        <span>LDCE · AHMEDABAD</span>
                    </div>

                    {/* Scroll indicator - only on mobile */}
                    {isMobile && <ScrollIndicator visible={phase >= 5} />}
                </div>
            </div>
        </>
    );
}