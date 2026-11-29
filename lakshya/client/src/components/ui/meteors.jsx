"use client"

// eslint-disable-next-line no-unused-vars
import React, { useEffect, useState } from "react"
import { cn } from "../../lib/utils"

/**
 * @typedef {Object} MeteorsProps
 * @property {string=}        className
 * @property {React.ReactNode=} children
 * @property {number=}        count        Number of meteors
 * @property {number=}        angle        Meteor angle in degrees
 * @property {string=}        color        Meteor head color (use an amber/warm tone — hue-rotate will shift it to blue at midpoint)
 * @property {string=}        tailColor    Tail gradient color
 * @property {boolean=}       colorShift   Enable yellow→blue hue shift at screen midpoint (default: true)
 * @property {number=}        shiftHue     Hue degrees to rotate at midpoint (default: 200 → amber becomes blue)
 */

/**
 * @typedef {Object} MeteorData
 * @property {number} id
 * @property {number} left
 * @property {number} delay
 * @property {number} duration
 */

export function Meteors({
  className,
  children,
  count = 20,
  angle = 215,
  color = "#64748b",
  tailColor = "#64748b",
  colorShift = true,
  shiftHue = 200,
}) {
  /** @type {[MeteorData[], React.Dispatch<React.SetStateAction<MeteorData[]>>]} */
  const [meteors, setMeteors] = useState([])

  useEffect(() => {
    // Adaptive count for mobile performance
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const finalCount = isMobile ? Math.min(count, 12) : count;

    setMeteors(
      Array.from({ length: finalCount }, (_, i) => ({
        id: i,
        left: i * (100 / finalCount),
        delay: (i * 0.37) % 5,                    // deterministic — no Math.random()
        duration: 3 + ((i * 1.618) % 7),          // golden-ratio spread, still deterministic
      })),
    )
  }, [count])

  return (
    <div className={cn("absolute inset-0 overflow-hidden", className)}>
      <style>{`
        @keyframes meteor-fall {
          0% {
            transform: rotate(${angle}deg) translateX(0);
            opacity: 0;
            ${colorShift ? `filter: hue-rotate(0deg);` : ""}
          }
          8% {
            opacity: 1;
            ${colorShift ? `filter: hue-rotate(0deg);` : ""}
          }
          /* ── Colour crossover at the screen midpoint (40-60% of travel) ── */
          42% {
            ${colorShift ? `filter: hue-rotate(0deg);` : ""}
          }
          58% {
            ${colorShift ? `filter: hue-rotate(${shiftHue}deg);` : ""}
          }
          92% {
            opacity: 1;
            ${colorShift ? `filter: hue-rotate(${shiftHue}deg);` : ""}
          }
          100% {
            transform: rotate(${angle}deg) translateX(-100vmax);
            opacity: 0;
            ${colorShift ? `filter: hue-rotate(${shiftHue}deg);` : ""}
          }
        }
      `}</style>

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse at 50% 0%, rgba(30, 40, 60, 0.3) 0%, transparent 50%),
            radial-gradient(ellipse at 100% 100%, rgba(20, 20, 40, 0.2) 0%, transparent 50%)
          `,
        }}
      />

      {meteors.map((meteor) => (
        <span
          key={meteor.id}
          className="absolute h-0.5 w-0.5 rounded-full pointer-events-none"
          style={{
            top: "-40px",
            left: `${meteor.left}%`,
            backgroundColor: color,
            boxShadow: `0 0 3px 1px ${color}`,    // small glow around head
            animation: `meteor-fall ${meteor.duration}s linear infinite`,
            animationDelay: `${meteor.delay}s`,
          }}
        >
          {/* Tail */}
          <span
            className="absolute top-1/2 -translate-y-1/2"
            style={{
              left: "100%",
              width: "80px",                        // longer tail for more visibility
              height: "1px",
              background: `linear-gradient(to right, ${tailColor}, transparent)`,
            }}
          />
        </span>
      ))}

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 0%, transparent 50%, rgba(10,10,15,0.8) 100%)",
        }}
      />

      {children && <div className="relative z-10 h-full w-full">{children}</div>}
    </div>
  )
}

export default Meteors