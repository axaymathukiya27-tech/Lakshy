import { useEffect, useRef, useCallback } from 'react';

function ScanLine() {
    return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-20">
            <div className="absolute left-0 right-0 h-px"
                style={{
                    background: 'linear-gradient(90deg, transparent, rgba(201,147,58,0.15) 20%, rgba(201,147,58,0.3) 50%, rgba(201,147,58,0.15) 80%, transparent)',
                    animation: 'scanLine 8s linear infinite',
                    willChange: 'transform',
                }} />
        </div>
    );
}

export default function SceneBackground() {
    const canvasRef = useRef(null);
    const blob1Ref = useRef(null);
    const blob2Ref = useRef(null);
    const mousePosRef = useRef({ x: 0, y: 0 });

    /* Floating particle canvas — pulsing amber dots */
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const resize = () => {
            canvas.width = canvas.offsetWidth;
            canvas.height = canvas.offsetHeight;
        };
        resize();
        window.addEventListener('resize', resize);

        const isMobile = window.innerWidth < 768;
        const particles = Array.from({ length: isMobile ? 30 : 70 }, () => ({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            vx: (Math.random() - 0.5) * 0.35,
            vy: (Math.random() - 0.5) * 0.35,
            baseOpacity: Math.random() * 0.3 + 0.04,
            size: Math.random() * 1.8 + 0.3,
            phase: Math.random() * Math.PI * 2,
        }));

        let animId;
        function draw() {
            if (!canvas || !ctx) return;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const t = performance.now() * 0.001;
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.x += p.vx;
                p.y += p.vy;
                if (p.x < 0) p.x = canvas.width;
                if (p.x > canvas.width) p.x = 0;
                if (p.y < 0) p.y = canvas.height;
                if (p.y > canvas.height) p.y = 0;
                const opacity = p.baseOpacity * (0.6 + 0.4 * Math.sin(t * 1.5 + p.phase));
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(201,147,58,${opacity})`;
                ctx.fill();
            }
            animId = requestAnimationFrame(draw);
        }
        draw();
        return () => {
            cancelAnimationFrame(animId);
            window.removeEventListener('resize', resize);
        };
    }, []);

    /* Mouse parallax — useRef to avoid re-renders */
    const handleMouseMove = useCallback((e) => {
        const mx = (e.clientX / window.innerWidth) - 0.5;
        const my = (e.clientY / window.innerHeight) - 0.5;
        mousePosRef.current = { x: mx, y: my };
        if (blob1Ref.current) {
            blob1Ref.current.style.transform = `translate3d(${mx * -40}px, ${my * -40}px, 0)`;
        }
        if (blob2Ref.current) {
            blob2Ref.current.style.transform = `translate3d(${mx * 40}px, ${my * 40}px, 0)`;
        }
    }, []);

    useEffect(() => {
        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, [handleMouseMove]);

    return (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" style={{ willChange: 'transform' }}>
            {/* Floating amber particle canvas */}
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" style={{ willChange: 'transform' }} />
            
            {/* Ambient Background Blobs */}
            <div ref={blob1Ref} className="absolute top-1/4 left-1/4 w-[600px] h-[600px] bg-blue-600/5 rounded-full blur-[140px] animate-pulse-slow" 
                 style={{ willChange: 'transform' }} />
            <div ref={blob2Ref} className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-amber-600/5 rounded-full blur-[140px] animate-pulse-slow-delayed" 
                 style={{ willChange: 'transform' }} />

            {/* Scan line sweep */}
            <ScanLine />

            {/* Final darkening gradient */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/60" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,black_100%)] opacity-40" />
        </div>
    );
}
