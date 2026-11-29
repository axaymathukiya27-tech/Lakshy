import { useState, useEffect } from 'react';
import './SlotMachineText.css';

const CHAR_POOLS = {
    'L': ['ल', 'ல', 'ল', 'ല', '𑀮', 'L'],
    'A': ['अ', 'அ', 'অ', 'അ', '𑀅', 'A'],
    'K': ['क', 'க', 'ক', 'ക', '𑀓', 'K'],
    'S': ['स', 'ஸ', 'শ', 'സ', '𑀲', 'S'],
    'H': ['ह', 'ஹ', 'হ', 'ஹ', '𑀳', 'H'],
    'Y': ['य', 'ய', 'য', 'യ', '𑀬', 'Y']
};

const ALL_CHARS = "LAKSHYAलஅகஸய𑀮𑀅𑀓𑀲𑀳𑀬अஇஉவగచటతపభమబర";

export default function SlotMachineText({ text, trigger, className, style }) {
    const letters = text.split('');
    const [displayLetters, setDisplayLetters] = useState(letters.map(() => ' '));
    const [finalized, setFinalized] = useState(letters.map(() => false));
    const [isFlipping, setIsFlipping] = useState(letters.map(() => false));
    const [kCorrected, setKCorrected] = useState(false);

    useEffect(() => {
        if (!trigger) return;
        
        const stagger = 400; 
        const interval = 60; 
        const startTime = Date.now();

        const timer = setInterval(() => {
            const elapsed = Date.now() - startTime;
            
            setDisplayLetters(prevDisplay => {
                const newDisplay = [...prevDisplay];
                let allDone = true;

                letters.forEach((target, i) => {
                    const settleStartTime = 2000 + (i * stagger);
                    
                    if (elapsed >= settleStartTime) {
                        newDisplay[i] = target;
                        if (!finalized[i]) {
                            setFinalized(prev => {
                                const next = [...prev];
                                next[i] = true;
                                return next;
                            });
                            setIsFlipping(prev => {
                                if (!prev[i]) return prev;
                                const next = [...prev];
                                next[i] = false;
                                return next;
                            });
                        }
                    } else {
                        const pool = CHAR_POOLS[target] || ALL_CHARS.split('');
                        newDisplay[i] = pool[Math.floor(Math.random() * pool.length)];
                        allDone = false;
                        
                        setIsFlipping(prev => {
                            if (prev[i]) return prev;
                            const next = [...prev];
                            next[i] = true;
                            return next;
                        });
                    }
                });

                // Special logic for K correction: trigger 800ms after the last letter settles
                const lastSettleTime = 2000 + ((letters.length - 1) * stagger);
                if (elapsed >= lastSettleTime + 800) {
                    setKCorrected(true);
                }

                if (allDone && elapsed >= lastSettleTime + 1000) {
                    clearInterval(timer);
                }
                return newDisplay;
            });
        }, interval);

        return () => clearInterval(timer);
    }, [trigger, text, letters.length]);

    const gradientStyle = {
        background: 'linear-gradient(to bottom, #fde68a, #fbbf24, #d97706)',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        color: 'transparent',
        WebkitTextFillColor: 'transparent',
    };

    return (
        <h1 className={className} style={{ 
            ...style, 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'end',
            flexWrap: 'nowrap',
            margin: 0,
            padding: 0,
            perspective: '1000px' // Add perspective for 3D effect
        }}>
            {displayLetters.map((char, i) => {
                const isK = i === 2; // Index of 'K' in LAKSHYA
                const showMirrored = isK && finalized[i] && !kCorrected;
                
                return (
                    <span 
                        key={i} 
                        className={`inline-flex items-center justify-center 
                            ${finalized[i] ? 'animate-slot-snap' : ''}
                            ${(isFlipping[i] && !finalized[i]) ? 'animate-vibrate font-mono' : ''}
                            ${isK && kCorrected ? 'animate-glow-pop' : ''}`}
                        style={{ 
                            width: '0.85em',
                            textAlign: 'center',
                            transformStyle: 'preserve-3d',
                            transform: showMirrored 
                                ? 'rotateY(180deg)' 
                                : 'rotateX(0deg) rotateY(0deg)',
                            transitionDuration: '600ms',
                            transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
                            ...gradientStyle
                        }}
                    >
                        {char === ' ' ? '\u00A0' : char}
                    </span>
                );
            })}
        </h1>
    );
}
