import { useRef, useLayoutEffect, useCallback } from 'react';
import gsap from 'gsap';
import './IntroAnimation.css';

function randomBetween(min, max) {
    return Math.random() * (max - min) + min;
}

const ORNAMENTAL_CHARS = ['ॐ', '॰', '।', '॥', '᳐', '᳓', '᳕', '᳖', '᳗', '᳘', '᳙', '᳚', '⊕', '◈', '◉'];
const IS_MOBILE = typeof window !== 'undefined' && window.innerWidth < 768;
const PARTICLE_COUNT = IS_MOBILE ? 10 : 50;

function buildMandalaPaths() {
    const paths = [];
    const cx = 300, cy = 300;
    const rings = [60, 110, 160, 210];

    for (let i = 0; i < 12; i++) {
        const angle = (Math.PI / 6) * i;
        const x = cx + Math.cos(angle) * 250;
        const y = cy + Math.sin(angle) * 250;
        paths.push(`M ${cx} ${cy} L ${x} ${y}`);
    }

    for (let r = 0; r < rings.length - 1; r++) {
        for (let i = 0; i < 12; i++) {
            const a1 = (Math.PI / 6) * i;
            const a2 = (Math.PI / 6) * (i + 1);
            const r1 = rings[r], r2 = rings[r + 1];
            paths.push(
                `M ${cx + Math.cos(a1) * r1} ${cy + Math.sin(a1) * r1}` +
                ` Q ${cx + Math.cos((a1 + a2) / 2) * (r1 + r2) / 2} ${cy + Math.sin((a1 + a2) / 2) * (r1 + r2) / 2}` +
                ` ${cx + Math.cos(a2) * r2} ${cy + Math.sin(a2) * r2}`
            );
        }
    }

    const circles = rings.map(r => ({ cx, cy, r }));
    const outerCircle = { cx, cy, r: 250 };
    return { paths, circles: [...circles, outerCircle] };
}

export default function IntroAnimation({ onComplete }) {
    const overlayRef = useRef(null);
    const tlRef = useRef(null);
    const hasExited = useRef(false);
    const geometry = useRef(buildMandalaPaths());

    const handleEnter = useCallback(() => {
        if (hasExited.current) return;
        hasExited.current = true;

        const overlay = overlayRef.current;
        if (!overlay) { onComplete(); return; }

        const exitTl = gsap.timeline({ 
            onComplete: () => onComplete(),
            defaults: { force3D: true }
        });

        exitTl
            .to(overlay.querySelector('.intro-exit-flash'), {
                opacity: 1, duration: 0.4, ease: 'power2.in',
            })
            .to(overlay.querySelector('.intro-title'), {
                scale: 1.5, opacity: 0, duration: 0.5, ease: 'power3.in',
            }, '<')
            .to(overlay.querySelector('.intro-subtitle'), {
                opacity: 0, y: -20, duration: 0.3, ease: 'power2.in',
            }, '<')
            .to(overlay.querySelector('.intro-tagline'), {
                opacity: 0, y: 15, duration: 0.3, ease: 'power2.in',
            }, '<0.05')
            .to(overlay.querySelector('.intro-enter-wrap'), {
                opacity: 0, y: 30, duration: 0.3, ease: 'power2.in',
            }, '<0.05')
            .to(overlay.querySelector('.intro-mandala-outer'), {
                scale: 2, opacity: 0, duration: 0.6, ease: 'power3.in',
            }, '<')
            .to(overlay.querySelector('.intro-mandala-inner'), {
                scale: 0, opacity: 0, duration: 0.5, ease: 'power3.in',
            }, '<')
            .to(overlay.querySelectorAll('.intro-particle'), {
                opacity: 0, scale: 0, duration: 0.3, stagger: { amount: 0.2 }, ease: 'power2.in',
            }, '<')
            .to(overlay.querySelectorAll('.intro-glyph'), {
                opacity: 0, duration: 0.2,
            }, '<')
            .to(overlay.querySelectorAll('.intro-rule-line'), {
                scaleX: 0, opacity: 0, duration: 0.3, ease: 'power2.in',
            }, '<')
            .to(overlay, {
                opacity: 0, duration: 0.6, ease: 'power2.inOut',
            }, '-=0.2');
    }, [onComplete]);

    useLayoutEffect(() => {
        const overlay = overlayRef.current;
        if (!overlay) return;

        let ctx;

        const startAnimations = () => {
            ctx = gsap.context(() => {
                const tl = gsap.timeline({ 
                    delay: 0.1,
                    defaults: { force3D: true }
                });
                tlRef.current = tl;

            tl.to(overlay.querySelector('.intro-bg-glow-1'), {
                scale: 1, opacity: 1, duration: 1.5, ease: 'power2.out',
            }, 0);
            tl.to(overlay.querySelector('.intro-bg-glow-2'), {
                scale: 1, opacity: 1, duration: 1.8, ease: 'power2.out',
            }, 0.2);

            const particles = overlay.querySelectorAll('.intro-particle');
            tl.to(particles, {
                opacity: (i) => (i % 3 === 0 ? 0.8 : 0.4),
                x: () => randomBetween(-80, 80),
                y: () => randomBetween(-80, 80),
                duration: 1.2,
                stagger: { amount: 0.8, from: 'edges' },
                ease: 'power2.out',
            }, 0.2);

            tl.to(particles, {
                y: '+=25', x: '+=12',
                duration: 4, stagger: { amount: 1.5, from: 'random' },
                ease: 'sine.inOut', repeat: -1, yoyo: true,
            }, 1.2);

            tl.to(overlay.querySelector('.intro-mandala-outer'), {
                opacity: 1, duration: 0.4, ease: 'power1.inOut',
            }, 0.7);
            tl.to(overlay.querySelector('.intro-mandala-inner'), {
                opacity: 1, duration: 0.4, ease: 'power1.inOut',
            }, 0.85);

            const geoLines = overlay.querySelectorAll('.intro-geometry-line');
            geoLines.forEach((line) => {
                const length = line.getTotalLength?.() ?? 400;
                gsap.set(line, { strokeDasharray: length, strokeDashoffset: length });
            });
            tl.to(geoLines, {
                strokeDashoffset: 0, duration: 1.5,
                stagger: { amount: 0.7 }, ease: 'power1.inOut',
            }, 0.9);

            const geoCircles = overlay.querySelectorAll('.intro-geometry-circle');
            geoCircles.forEach((c) => {
                const length = c.getTotalLength?.() ?? 600;
                gsap.set(c, { strokeDasharray: length, strokeDashoffset: length });
            });
            tl.to(geoCircles, {
                strokeDashoffset: 0, duration: 1.6,
                stagger: 0.15, ease: 'power1.inOut',
            }, 1.0);

            tl.to(overlay.querySelector('.intro-mandala-outer'), {
                rotation: 360, duration: IS_MOBILE ? 120 : 80, ease: 'none', repeat: -1,
                transformOrigin: '50% 50%',
            }, 0.7);
            tl.to(overlay.querySelector('.intro-mandala-inner'), {
                rotation: -360, duration: IS_MOBILE ? 80 : 50, ease: 'none', repeat: -1,
                transformOrigin: '50% 50%',
            }, 0.85);

            const glyphs = overlay.querySelectorAll('.intro-glyph');
            tl.to(glyphs, {
                opacity: (i) => 0.06 + (i % 4) * 0.03,
                duration: 1.0,
                stagger: { amount: 0.7, from: 'random' },
                ease: 'power1.inOut',
            }, 1.2);
            tl.to(glyphs, {
                y: '+=35', duration: 7,
                stagger: { amount: 2.5, from: 'random' },
                ease: 'sine.inOut', repeat: -1, yoyo: true,
            }, 1.8);

            tl.to(overlay.querySelector('.intro-flare'), {
                scale: 1.3, opacity: 1, duration: 0.5, ease: 'power2.out',
            }, 2.0);
            tl.to(overlay.querySelector('.intro-flare'), {
                scale: 2, opacity: 0, duration: 0.6, ease: 'power2.inOut',
            }, 2.4);

            tl.to(overlay.querySelector('.intro-title'), {
                scale: 1, opacity: 1, duration: 1.0,
                ease: 'elastic.out(1.2, 0.5)',
            }, 2.2);

            tl.to(overlay.querySelector('.intro-title'), {
                backgroundPosition: '200% 200%',
                duration: 4, ease: 'sine.inOut', repeat: -1, yoyo: true,
            }, 3.0);

            tl.to(overlay.querySelectorAll('.intro-rule-line'), {
                scaleX: 1, opacity: 1,
                duration: 0.5, stagger: 0.1, ease: 'power2.out',
            }, 2.6);

            tl.to(overlay.querySelector('.intro-subtitle'), {
                opacity: 1, y: 0, letterSpacing: '0.6em',
                duration: 0.6, ease: 'power2.out',
            }, 2.8);

            tl.to(overlay.querySelector('.intro-tagline'), {
                opacity: 1, y: 0,
                duration: 0.5, ease: 'power2.out',
            }, 3.0);

            const enterWrap = overlay.querySelector('.intro-enter-wrap');
            tl.to(enterWrap, {
                opacity: 1, y: 0,
                duration: 0.5, ease: 'power2.out',
                onComplete: () => { if (enterWrap) enterWrap.style.pointerEvents = 'auto'; },
            }, 3.3);

            tl.to(overlay.querySelector('.intro-enter-btn'), {
                boxShadow: '0 0 50px rgba(201,147,58,0.2), inset 0 0 30px rgba(201,147,58,0.05)',
                duration: 2.5, ease: 'sine.inOut', repeat: -1, yoyo: true,
            }, 3.8);

            }, overlay);
        };

        // Start only after the page (fonts, images, scripts) is fully loaded
        if (document.readyState === 'complete') {
            startAnimations();
        } else {
            window.addEventListener('load', startAnimations, { once: true });
        }

        return () => {
            window.removeEventListener('load', startAnimations);
            if (ctx) ctx.revert();
        };
    }, []);

    const { paths, circles } = geometry.current;

    const particlesJsx = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
        const side = i % 4;
        let x, y;
        switch (side) {
            case 0: x = randomBetween(0, 100); y = -5; break;
            case 1: x = 105; y = randomBetween(0, 100); break;
            case 2: x = randomBetween(0, 100); y = 105; break;
            default: x = -5; y = randomBetween(0, 100); break;
        }
        return (
            <div
                key={`p-${i}`}
                className={`intro-particle${i % 4 === 0 ? ' large' : ''}`}
                style={{ left: `${x}%`, top: `${y}%` }}
            />
        );
    });

    const glyphsJsx = Array.from({ length: 16 }, (_, i) => (
        <span
            key={`g-${i}`}
            className="intro-glyph"
            style={{
                left: `${5 + (i * 6.2) % 90}%`,
                top: `${5 + (i * 9) % 90}%`,
                fontSize: `${1.2 + (i % 4) * 0.4}rem`,
            }}
        >
            {ORNAMENTAL_CHARS[i % ORNAMENTAL_CHARS.length]}
        </span>
    ));

    return (
        <div ref={overlayRef} className="intro-overlay">
            <div className="intro-bg-glow-1" />
            <div className="intro-bg-glow-2" />

            {particlesJsx}

            {glyphsJsx}

            <div className="intro-mandala-outer">
                <svg viewBox="0 0 600 600">
                    {paths.map((d, i) => (
                        <path key={`gl-${i}`} className="intro-geometry-line" d={d} />
                    ))}
                    {circles.map((c, i) => (
                        <circle key={`gc-${i}`} className="intro-geometry-circle" cx={c.cx} cy={c.cy} r={c.r} />
                    ))}
                </svg>
            </div>

            <div className="intro-mandala-inner">
                <svg viewBox="0 0 600 600">
                    {[0, 1, 2, 3, 4, 5].map(i => {
                        const angle = (Math.PI / 3) * i;
                        const cx = 300, cy = 300, r = 80;
                        return (
                            <circle
                                key={`inner-${i}`}
                                className="intro-inner-circle"
                                cx={cx + Math.cos(angle) * r}
                                cy={cy + Math.sin(angle) * r}
                                r="30"
                            />
                        );
                    })}
                    <circle className="intro-inner-circle" cx="300" cy="300" r="30" />
                </svg>
            </div>

            <div className="intro-flare" />

            <div className="intro-title-wrap">
                <div className="intro-rule-line intro-rule-top" />
                <div className="intro-rule-line intro-rule-top-2" />
                <h1 className="intro-title" style={{ fontFamily: 'Oxanium, monospace' }}>LAKSHYA</h1>
                <p className="intro-subtitle" style={{ fontFamily: 'Oxanium, monospace' }}>2026</p>
                <p className="intro-tagline">The Legacy of Innovation</p>
                <div className="intro-rule-line intro-rule-bottom" />
                <div className="intro-rule-line intro-rule-bottom-2" />
            </div>

            <div className="intro-enter-wrap" style={{ transform: 'translateX(-50%) translateY(20px)' }}>
                <button className="intro-enter-btn" onClick={handleEnter}>
                    Enter the Legacy
                </button>
            </div>

            <div className="intro-exit-flash" />
        </div>
    );
}

