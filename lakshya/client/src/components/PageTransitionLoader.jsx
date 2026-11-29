import { useRef, useCallback, useImperativeHandle, forwardRef } from 'react';
import gsap from 'gsap';
import './PageTransitionLoader.css';

const DUST_COUNT = 16;
const PIXEL_COUNT = 32;

function HeritageCorner() {
    return (
        <svg viewBox="0 0 40 40" fill="none">
            <path d="M2 38 C2 20 8 8 38 2" stroke="rgba(201,147,58,0.35)" strokeWidth="1" />
            <path d="M6 38 C6 24 12 12 38 6" stroke="rgba(201,147,58,0.18)" strokeWidth="0.5" />
            <circle cx="4" cy="36" r="2" fill="rgba(201,147,58,0.2)" />
        </svg>
    );
}

// eslint-disable-next-line no-unused-vars
function CircuitCorner() {
    return (
        <svg viewBox="0 0 40 40" fill="none">
            <path d="M2 38 L2 20 L20 20" stroke="rgba(0,212,255,0.4)" strokeWidth="0.8" />
            <path d="M2 38 L2 32 L8 32 L8 26 L14 26" stroke="rgba(59,130,246,0.3)" strokeWidth="0.5" />
            <rect x="0" y="36" width="4" height="4" fill="rgba(0,212,255,0.25)" />
        </svg>
    );
}

const PageTransitionLoader = forwardRef(function PageTransitionLoader(_props, ref) {
    const overlayRef = useRef(null);
    const isAnimating = useRef(false);

    const triggerTransition = useCallback((onMidpoint, era = 'heritage') => {
        if (isAnimating.current) return;
        isAnimating.current = true;

        const overlay = overlayRef.current;
        if (!overlay) return;

        overlay.dataset.era = era;

        const tl = gsap.timeline({
            onComplete: () => {
                overlay.classList.remove('ptl-active');
                isAnimating.current = false;
            },
        });

        overlay.classList.add('ptl-active');

        if (era === 'heritage') {
            runHeritageTransition(overlay, tl, onMidpoint);
        } else if (era === 'transformation') {
            runTransformationTransition(overlay, tl, onMidpoint);
        } else {
            runModernTransition(overlay, tl, onMidpoint);
        }
    }, []);

    useImperativeHandle(ref, () => ({ triggerTransition }), [triggerTransition]);

    const dustJsx = Array.from({ length: DUST_COUNT }, (_, i) => (
        <div key={`d-${i}`} className="ptl-dust"
            style={{ left: `${8 + (i * 6) % 84}%`, top: `${15 + (i * 13) % 70}%` }} />
    ));

    const pixelsJsx = Array.from({ length: PIXEL_COUNT }, (_, i) => (
        <div key={`px-${i}`} className="ptl-pixel"
            style={{
                left: `${(i % 8) * 12.5 + 1}%`,
                top: `${Math.floor(i / 8) * 25 + 5}%`,
            }} />
    ));

    const scanlineJsx = Array.from({ length: 6 }, (_, i) => (
        <div key={`sl-${i}`} className="ptl-scanline" />
    ));

    return (
        <div ref={overlayRef} className="ptl-overlay">

            {/* ================= HERITAGE ================= */}
            <div className="ptl-layer ptl-layer--heritage">

                <div className="ptl-half ptl-half--top">
                    <div className="ptl-surface ptl-surface--heritage" />
                    <div className="ptl-seam ptl-seam--top" />
                    <div className="ptl-corner ptl-corner--tl"><HeritageCorner /></div>
                    <div className="ptl-corner ptl-corner--tr"><HeritageCorner /></div>
                </div>

                <div className="ptl-half ptl-half--bottom">
                    <div className="ptl-surface ptl-surface--heritage" />
                    <div className="ptl-seam ptl-seam--bottom" />
                    <div className="ptl-corner ptl-corner--bl"><HeritageCorner /></div>
                    <div className="ptl-corner ptl-corner--br"><HeritageCorner /></div>
                </div>

                <div className="ptl-golden-burst" />
                {dustJsx}

                {/* ✅ CENTER REDESIGN */}
                <div className="ptl-center-stack">
                    <div className="ptl-heritage-brand">
                        <div className="ptl-heritage-top-text">LDCE</div>
                        <div className="ptl-heritage-line" />
                        <div className="ptl-heritage-bottom-text">LEGACY</div>
                    </div>
                </div>
            </div>

            {/* ================= TRANSFORMATION ================= */}
            <div className="ptl-layer ptl-layer--transformation">

                <div className="ptl-trans-left">
                    <div className="ptl-surface ptl-surface--heritage" />
                </div>

                <div className="ptl-trans-right">
                    <div className="ptl-surface ptl-surface--modern" />
                    <div className="ptl-trans-circuit-overlay" />
                </div>

                <div className="ptl-trans-seam" />

                {/* ✅ CENTER FIX */}
                <div className="ptl-center-stack">
                    <div className="ptl-seal ptl-seal--transformation">
                        <div className="ptl-seal-inner ptl-seal-inner--transformation">
                            ⚡
                        </div>
                    </div>

                    <div className="ptl-title">
                        <span className="ptl-title-text ptl-title-text--transformation">
                            TRANSFORMING
                        </span>
                    </div>
                </div>
            </div>

            {/* ================= MODERN ================= */}
            <div className="ptl-layer ptl-layer--modern">

                <div className="ptl-modern-wipe" />
                <div className="ptl-modern-bg" />
                <div className="ptl-modern-grid" />

                {scanlineJsx}
                {pixelsJsx}

                {/* ✅ CENTER FIX */}
                <div className="ptl-center-stack">
                    <div className="ptl-seal ptl-seal--modern">
                        <div className="ptl-seal-inner ptl-seal-inner--modern">
                            <span className="ptl-seal-symbol ptl-seal-symbol--modern">◈</span>
                        </div>
                    </div>

                    <div className="ptl-title">
                        <span className="ptl-title-text ptl-title-text--modern">
                            LAKSHYA
                        </span>
                    </div>
                </div>
            </div>

        </div>
    );
});


function runHeritageTransition(overlay, tl, onMidpoint) {
    const layer = overlay.querySelector('.ptl-layer--heritage');
    const topHalf = layer.querySelector('.ptl-half--top');
    const botHalf = layer.querySelector('.ptl-half--bottom');
    const seamT = layer.querySelector('.ptl-seam--top');
    const seamB = layer.querySelector('.ptl-seam--bottom');
    const corners = layer.querySelectorAll('.ptl-corner');
    const dust = layer.querySelectorAll('.ptl-dust');
    const burst = layer.querySelector('.ptl-golden-burst');
    const brand = layer.querySelector('.ptl-heritage-brand');
    const topText = layer.querySelector('.ptl-heritage-top-text');
    const line = layer.querySelector('.ptl-heritage-line');
    const botText = layer.querySelector('.ptl-heritage-bottom-text');

    gsap.set(layer, { opacity: 1, display: 'block' });
    gsap.set([topHalf, botHalf], { scaleY: 0 });
    gsap.set(brand, { opacity: 0 });
    gsap.set(topText, { y: -20, opacity: 0 });
    gsap.set(line, { scaleX: 0, opacity: 0 });
    gsap.set(botText, { y: 20, opacity: 0 });
    gsap.set(corners, { opacity: 0 });
    gsap.set([seamT, seamB], { opacity: 0 });
    gsap.set(burst, { scale: 0, opacity: 0 });

    // Phase 1: panels slide in
    tl.to(topHalf, { scaleY: 1, duration: 0.8, ease: 'expo.inOut' }, 0);
    tl.to(botHalf, { scaleY: 1, duration: 0.8, ease: 'expo.inOut' }, 0);

    // Phase 2: seams and corners appear
    tl.to([seamT, seamB], { opacity: 1, duration: 0.3 }, 0.65);
    tl.to(corners, { opacity: 1, duration: 0.35, stagger: 0.08, ease: 'power2.out' }, 0.55);

    // Phase 3: golden radial burst from center
    tl.to(burst, {
        scale: 1,
        opacity: 0.7,
        duration: 0.55,
        ease: 'power3.out',
    }, 0.7);
    tl.to(burst, {
        scale: 2.5,
        opacity: 0,
        duration: 0.75,
        ease: 'power2.in',
    }, 1.15);

    // Phase 4: dust particles swirl outward
    tl.to(dust, {
        opacity: () => gsap.utils.random(0.3, 0.7),
        x: () => gsap.utils.random(-250, 250),
        y: () => gsap.utils.random(-150, 150),
        duration: 1.0,
        stagger: { amount: 0.45, from: 'random' },
        ease: 'power3.out',
    }, 0.6);

    // Phase 5: brand elements slide in
    const mid = 0.85;
    tl.to(brand, { opacity: 1, duration: 0.4 }, mid);
    tl.to(line, { scaleX: 1, opacity: 0.6, duration: 0.8, ease: 'expo.out' }, mid);
    tl.to(topText, { y: 0, opacity: 1, duration: 0.65, ease: 'back.out(1.2)' }, mid + 0.2);
    tl.to(botText, { y: 0, opacity: 1, duration: 0.65, ease: 'back.out(1.2)' }, mid + 0.2);

    tl.call(() => onMidpoint(), [], mid + 0.35);

    // Phase 6: exit
    const open = mid + 1.1;
    tl.to(brand, { opacity: 0, scale: 0.95, duration: 0.4, ease: 'power2.in' }, open);
    tl.to([seamT, seamB], { opacity: 0, duration: 0.3 }, open);
    tl.to(corners, { opacity: 0, duration: 0.3 }, open);
    tl.to(dust, { opacity: 0, duration: 0.4, stagger: { amount: 0.25, from: 'random' } }, open);

    // Panels retract
    tl.to(topHalf, { scaleY: 0, duration: 0.75, ease: 'expo.inOut' }, open + 0.25);
    tl.to(botHalf, { scaleY: 0, duration: 0.75, ease: 'expo.inOut' }, open + 0.25);
    tl.set(layer, { display: 'none' }, open + 1.1);
}

function runTransformationTransition(overlay, tl, onMidpoint) {
    const layer = overlay.querySelector('.ptl-layer--transformation');
    const leftPanel = layer.querySelector('.ptl-trans-left');
    const rightPanel = layer.querySelector('.ptl-trans-right');
    const seam = layer.querySelector('.ptl-trans-seam');
    const seal = layer.querySelector('.ptl-seal--transformation');
    const title = layer.querySelector('.ptl-title');
    const corners = layer.querySelectorAll('.ptl-corner');

    gsap.set(layer, { opacity: 1, display: 'block' });
    gsap.set(leftPanel, { x: '-100%' });
    gsap.set(rightPanel, { x: '100%' });
    gsap.set(seam, { opacity: 0, scaleY: 1 });
    gsap.set(seal, { scale: 0, opacity: 0 });
    gsap.set(title, { opacity: 0 });
    gsap.set(corners, { opacity: 0 });

    tl.to(leftPanel, { x: '0%', duration: 0.8, ease: 'expo.inOut' }, 0);
    tl.to(rightPanel, { x: '0%', duration: 0.8, ease: 'expo.inOut' }, 0);
    tl.to(corners, { opacity: 1, duration: 0.35, stagger: 0.08, ease: 'power2.out' }, 0.4);

    tl.to(seam, { opacity: 1, duration: 0.2, ease: 'power4.out' }, 0.7);
    tl.to(seam, { opacity: 0, duration: 0.5, ease: 'power2.in' }, 0.9);

    tl.to(seal, { scale: 1.1, opacity: 1, duration: 0.45, ease: 'back.out(2)' }, 0.75);
    tl.to(seal, { rotation: 180, duration: 0.7, ease: 'power2.inOut' }, 0.75);
    tl.to(title, { opacity: 1, duration: 0.4, ease: 'power2.out' }, 0.85);
    tl.call(() => onMidpoint(), [], 0.9);

    const open = 1.3;
    tl.to(seal, { scale: 0.5, opacity: 0, duration: 0.3, ease: 'power3.in' }, open);
    tl.to(title, { opacity: 0, duration: 0.25 }, open);
    tl.to(corners, { opacity: 0, duration: 0.25 }, open);
    tl.to(leftPanel, { x: '-100%', duration: 0.75, ease: 'expo.inOut' }, open + 0.15);
    tl.to(rightPanel, { x: '100%', duration: 0.75, ease: 'expo.inOut' }, open + 0.15);
    tl.set(layer, { display: 'none' }, open + 0.95);
}

function runModernTransition(overlay, tl, onMidpoint) {
    const layer = overlay.querySelector('.ptl-layer--modern');
    const wipe = layer.querySelector('.ptl-modern-wipe');
    const bg = layer.querySelector('.ptl-modern-bg');
    const grid = layer.querySelector('.ptl-modern-grid');
    const seal = layer.querySelector('.ptl-seal--modern');
    const title = layer.querySelector('.ptl-title');
    const scanlines = layer.querySelectorAll('.ptl-scanline');
    const pixels = layer.querySelectorAll('.ptl-pixel');

    gsap.set(layer, { opacity: 1, display: 'block' });
    gsap.set(wipe, { scaleY: 0, transformOrigin: 'top center' });
    gsap.set(bg, { opacity: 0 });
    gsap.set(grid, { opacity: 0 });
    gsap.set(seal, { scale: 0, opacity: 0 });
    gsap.set(title, { opacity: 0, y: 10 });
    gsap.set(scanlines, { opacity: 0 });
    gsap.set(pixels, { opacity: 0, scale: 0 });

    tl.to(wipe, { scaleY: 1, duration: 0.65, ease: 'expo.inOut' }, 0);
    tl.to(bg, { opacity: 1, duration: 0.35 }, 0.25);
    tl.to(grid, { opacity: 1, duration: 0.45 }, 0.35);

    tl.to(scanlines, { opacity: () => gsap.utils.random(0.4, 0.8), duration: 0.08, stagger: 0.04, yoyo: true, repeat: 4 }, 0.45);

    tl.to(pixels, { opacity: () => gsap.utils.random(0.3, 0.7), scale: 1, duration: 0.3, stagger: { amount: 0.45, from: 'random' }, ease: 'power2.out' }, 0.35);

    tl.to(seal, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(1.8)' }, 0.7);
    tl.to(title, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0.75);

    tl.to(seal, { x: 4, duration: 0.05, ease: 'none', yoyo: true, repeat: 7 }, 0.8);

    tl.call(() => onMidpoint(), [], 0.85);

    const open = 1.25;
    tl.to(seal, { scale: 0.6, opacity: 0, duration: 0.25, ease: 'power2.in' }, open);
    tl.to(title, { opacity: 0, y: -15, duration: 0.2 }, open);
    tl.to(pixels, { opacity: 0, scale: 0, duration: 0.4, stagger: { amount: 0.3, from: 'random' } }, open + 0.1);
    tl.to(grid, { opacity: 0, duration: 0.3 }, open + 0.15);

    tl.to(wipe, { scaleY: 0, transformOrigin: 'bottom center', duration: 0.7, ease: 'expo.inOut' }, open + 0.2);
    tl.to(bg, { opacity: 0, duration: 0.4 }, open + 0.3);
    tl.set(layer, { display: 'none' }, open + 1.0);
}

export default PageTransitionLoader;

