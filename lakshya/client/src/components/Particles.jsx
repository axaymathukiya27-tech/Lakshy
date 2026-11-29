import { useEffect, useRef } from 'react';

export default function Particles({
    customOpacity = 'opacity-[0.85]',
    simple = false,
    color = { r: 251, g: 191, b: 36 }  // default: amber/yellow
}) {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const { r, g, b } = color;

        // Use a simple deterministic random function for stable positioning
        let seed = 1;
        const seededRandom = () => {
            const x = Math.sin(seed++) * 10000;
            return x - Math.floor(x);
        };

        const isMobile = window.innerWidth < 768;
        const PARTICLE_COUNT = isMobile ? 40 : 100; 
        const CONNECTION_DIST = isMobile ? 100 : 150; 
        const CONNECTION_DIST_SQ = CONNECTION_DIST * CONNECTION_DIST;
        const particles = [];

        for (let i = 0; i < PARTICLE_COUNT; i++) {
            particles.push({
                x: seededRandom() * canvas.width,
                y: seededRandom() * canvas.height,
                size: seededRandom() * (isMobile ? 1.8 : 2.8) + (isMobile ? 0.8 : 1.2), 
                speedX: (seededRandom() - 0.5) * (isMobile ? 0.25 : 0.35), 
                speedY: (seededRandom() - 0.5) * (isMobile ? 0.25 : 0.35),
                baseOpacity: seededRandom() * 0.6 + 0.3,
                opacity: seededRandom() * 0.6 + 0.3,
                pulseSpeed: seededRandom() * 0.03 + 0.008,
                pulseDir: seededRandom() > 0.5 ? 1 : -1
            });
        }

        let animationFrameId;

        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            for (let i = 0; i < particles.length; i++) {
                const particle = particles[i];
                particle.x += particle.speedX;
                particle.y += particle.speedY;

                particle.opacity += particle.pulseSpeed * particle.pulseDir;
                if (particle.opacity > 1) {
                    particle.opacity = 1;
                    particle.pulseDir = -1;
                } else if (particle.opacity < Math.max(0.1, particle.baseOpacity - 0.4)) {
                    particle.opacity = Math.max(0.1, particle.baseOpacity - 0.4);
                    particle.pulseDir = 1;
                }

                if (particle.x < 0) particle.x = canvas.width; // Wrap around for stability
                if (particle.x > canvas.width) particle.x = 0;
                if (particle.y < 0) particle.y = canvas.height;
                if (particle.y > canvas.height) particle.y = 0;

                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${particle.opacity})`;
                ctx.fill();

                if (!simple) {
                    for (let j = i + 1; j < particles.length; j++) {
                        const particle2 = particles[j];
                        const dx = particle.x - particle2.x;
                        const dy = particle.y - particle2.y;
                        const distSq = dx * dx + dy * dy;

                        if (distSq < CONNECTION_DIST_SQ) {
                            const dist = Math.sqrt(distSq);
                            ctx.beginPath();
                            ctx.moveTo(particle.x, particle.y);
                            ctx.lineTo(particle2.x, particle2.y);
                            // Increased line visibility
                            ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.4 * (1 - dist / CONNECTION_DIST)})`;
                            ctx.lineWidth = 1.2;
                            ctx.stroke();
                        }
                    }
                }
            }

            animationFrameId = requestAnimationFrame(animate);
        };

        animate();

        const handleResize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            // Redraw immediately to avoid flicker
            animate();
        };

        window.addEventListener('resize', handleResize);

        return () => {
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', handleResize);
        };
    }, [simple, color.r, color.g, color.b]); // Removed 'color' object from dependency array

    return (
        <canvas
            ref={canvasRef}
            className={`fixed inset-0 pointer-events-none z-0 mix-blend-screen ${customOpacity}`}
            style={{ willChange: 'transform' }}
        />
    );
}