import { useEffect, useRef } from 'react';
import './CustomCursor.css';

const ERA_CURSOR_COLORS = {
    heritage: {
        outer: 'rgba(201,147,58,0.55)',
        inner: 'rgba(212,166,84,1)',
        glow: 'rgba(201,147,58,0.5)',
    },
    transformation: {
        outer: 'rgba(245,158,11,0.55)',
        inner: 'rgba(59,130,246,1)',
        glow: 'rgba(128,100,100,0.5)',
    },
    modern: {
        outer: 'rgba(59,130,246,0.5)',
        inner: 'rgba(6,182,212,1)',
        glow: 'rgba(0,212,255,0.5)',
    },
};

/**
 * Returns true only if the *primary* pointer is a fine pointer (mouse/trackpad).
 * On hybrid touchscreen laptops, `pointer: fine` still matches because the
 * trackpad is the primary pointer — so the custom cursor activates correctly.
 * Pure touch-only phones/tablets return false because their primary pointer is coarse.
 */
const hasFinePointer = () =>
    typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

export default function CustomCursor({ era = 'heritage' }) {
    const outerRef = useRef(null);
    const innerRef = useRef(null);

    useEffect(() => {
        const mq = window.matchMedia('(pointer: fine)');

        const activate = (isActive) => {
            if (isActive) {
                document.body.classList.add('custom-cursor-active');
                if (outerRef.current) outerRef.current.style.display = '';
                if (innerRef.current) innerRef.current.style.display = '';
            } else {
                document.body.classList.remove('custom-cursor-active');
                if (outerRef.current) outerRef.current.style.display = 'none';
                if (innerRef.current) innerRef.current.style.display = 'none';
            }
        };

        // Set initial state
        activate(mq.matches);

        // React to pointer type changes at runtime (e.g. Bluetooth mouse connected/disconnected)
        const onChange = (e) => activate(e.matches);
        mq.addEventListener('change', onChange);

        return () => {
            mq.removeEventListener('change', onChange);
            // Clean up body class when component unmounts
            document.body.classList.remove('custom-cursor-active');
        };
    }, []);

    useEffect(() => {
        if (!hasFinePointer()) return;

        let mouseX = 0, mouseY = 0;
        let currentX = 0, currentY = 0;
        let rafId;

        const onMouseMove = (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;

            if (innerRef.current) {
                innerRef.current.style.left = `${mouseX}px`;
                innerRef.current.style.top = `${mouseY}px`;
            }
        };

        function animate() {
            currentX += (mouseX - currentX) * 0.12;
            currentY += (mouseY - currentY) * 0.12;

            if (outerRef.current) {
                outerRef.current.style.left = `${currentX}px`;
                outerRef.current.style.top = `${currentY}px`;
            }

            rafId = requestAnimationFrame(animate);
        }

        const onMouseEnterEl = (e) => {
            const el = e.target;
            if (el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'INPUT' || el.tagName === 'SELECT') {
                outerRef.current?.classList.add('cursor-hover');
                innerRef.current?.classList.add('cursor-inner-hover');
            }
        };

        const onMouseLeaveEl = (e) => {
            const el = e.target;
            if (el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'INPUT' || el.tagName === 'SELECT') {
                outerRef.current?.classList.remove('cursor-hover');
                innerRef.current?.classList.remove('cursor-inner-hover');
            }
        };

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseover', onMouseEnterEl, true);
        document.addEventListener('mouseout', onMouseLeaveEl, true);
        rafId = requestAnimationFrame(animate);

        return () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseover', onMouseEnterEl, true);
            document.removeEventListener('mouseout', onMouseLeaveEl, true);
            cancelAnimationFrame(rafId);
        };
    }, []);

    const colors = ERA_CURSOR_COLORS[era] || ERA_CURSOR_COLORS.modern;

    // Start hidden; the activation effect above will show them if appropriate
    return (
        <>
            <div
                ref={outerRef}
                className="cursor-outer"
                style={{
                    borderColor: colors.outer,
                    boxShadow: `0 0 20px ${colors.glow}`,
                    display: 'none',
                }}
            >
                <svg className="cursor-tech-ring" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="48" stroke={colors.outer} strokeWidth="1.5" fill="none" strokeDasharray="10 20" />
                </svg>
                <svg className="cursor-tech-ring-inner" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" stroke={colors.outer} strokeWidth="1" fill="none" strokeDasharray="5 5" />
                </svg>
            </div>
            <div
                ref={innerRef}
                className="cursor-inner"
                style={{ backgroundColor: colors.inner, display: 'none' }}
            >
                <div className="cursor-inner-dot" style={{ backgroundColor: colors.inner }} />
            </div>
        </>
    );
}
