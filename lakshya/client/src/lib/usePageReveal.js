import { useState, useEffect } from 'react';

/**
 * usePageReveal — Unified page entry animation hook
 *
 * Returns `reveal` (0-N) that increments after staggered delays.
 * The first delay accounts for the page-transition overlay completing,
 * so content fades in cleanly after the scene switch animation.
 *
 * @param {number[]} delays – ms delays for each reveal stage (default: 4 stages)
 * @returns {number} current reveal stage
 */
export function usePageReveal(delays = [350, 700, 1050, 1400]) {
    const [reveal, setReveal] = useState(0);

    useEffect(() => {
        const timers = delays.map((delay, i) =>
            setTimeout(() => setReveal(i + 1), delay)
        );
        return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return reveal;
}
