import { useEffect, useRef, useState } from 'react';
import { initLakshya3Scene } from './Lakshya3Scene.js';

/**
 * Isolated Lakshya 3.0 landing experience.
 * Phase 02: Above dimension 3D foundation + restrained title placement in negative space.
 */
export default function Lakshya3Landing() {
  const containerRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let cleanup = () => {};
    let cancelled = false;

    initLakshya3Scene(el, {
      onProgress: (p) => {
        if (!cancelled) setProgress(Math.round(p * 100));
      },
      onReady: () => {
        if (!cancelled) setReady(true);
      },
      onContextLost: () => {
        if (!cancelled) setErrorMsg('Graphics context interrupted. Please reload the page.');
      },
      onError: (err) => {
        if (!cancelled) setErrorMsg(err?.message || 'Unable to initialize 3D scene.');
      },
    }).then((dispose) => {
      if (cancelled) {
        dispose?.();
      } else {
        cleanup = dispose;
      }
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#c8d4de] select-none">
      {/* 3D WebGL Canvas Container */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* Restrained editorial header in upper negative space */}
      <header
        className={`pointer-events-none fixed top-0 left-0 right-0 z-10 flex flex-col items-center pt-5 sm:pt-8 [@media(max-height:480px)]:pt-2.5 [@media(max-height:480px)]:items-end [@media(max-height:480px)]:pr-8 px-6 text-center [@media(max-height:480px)]:text-right transition-opacity duration-700 ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <p className="font-mono text-[10px] sm:text-xs [@media(max-height:480px)]:text-[9px] tracking-[0.38em] uppercase text-stone-800/80 mb-1.5 [@media(max-height:480px)]:mb-0.5">
          L.D. College of Engineering · Ahmedabad
        </p>
        <h1
          className="font-oxanium font-bold tracking-[0.14em] text-stone-900 drop-shadow-[0_2px_18px_rgba(255,255,255,0.5)]"
          style={{ fontSize: 'clamp(1.75rem, 4.6vw, 4.1rem)', lineHeight: 1.05 }}
        >
          LAKSHYA <span className="font-light text-stone-700">3.0</span>
        </h1>
        <p className="mt-1.5 [@media(max-height:480px)]:mt-0.5 font-mono text-[11px] sm:text-xs [@media(max-height:480px)]:text-[9px] tracking-[0.32em] uppercase text-stone-700/85">
          Coming Soon
        </p>
      </header>

      {/* Minimal loading state */}
      {!ready && !errorMsg && (
        <div className="fixed inset-0 z-20 flex flex-col items-center justify-center bg-[#0c1419] text-stone-200 px-6">
          <p className="font-oxanium text-lg sm:text-xl tracking-[0.28em] uppercase mb-4">
            LAKSHYA 3.0
          </p>
          <div className="w-48 h-px bg-stone-800 overflow-hidden">
            <div
              className="h-full bg-amber-200/80 transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-3 font-mono text-[10px] tracking-[0.25em] text-stone-400">
            LOADING ENVIRONMENT · {progress}%
          </p>
        </div>
      )}

      {/* WebGL / asset fallback */}
      {errorMsg && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#0c1419] text-stone-200 px-6 text-center">
          <h1 className="font-oxanium text-2xl tracking-[0.2em] uppercase mb-2">LAKSHYA 3.0</h1>
          <p className="text-sm text-stone-400 max-w-md">{errorMsg}</p>
        </div>
      )}
    </main>
  );
}

