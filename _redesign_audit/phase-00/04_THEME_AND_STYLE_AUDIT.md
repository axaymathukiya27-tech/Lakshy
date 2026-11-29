# 04 — Global Visual, Theme & Style Audit

## 1. Existing Theme Architecture (`lakshya/client`)

The current public website encodes a 3-era narrative (`heritage` → `transformation` → `modern`) in `src/App.jsx` (`SCENE_ERAS`) and `src/index.css`:

- **Heritage (Scenes 0–1: Hero, About):**
  - Tokens: `--heritage-gold: #C9933A`, `--heritage-amber: #D4A654`, `--heritage-sepia: #8B6914`, `--heritage-stone: #2A1F0E`, `--heritage-parchment: #F5E6C8`
  - Visuals: `.glass-heritage`, parchment textures, Sanskrit/ornamental glyphs (`ॐ`, `◈`), SVG mandalas (`IntroAnimation.jsx`, `public/mandala.svg`), `.font-heritage`
- **Transformation (Scenes 2–3: Events, Timeline):**
  - Tokens: `--trans-amber: #F59E0B`, `--trans-blue: #3B82F6`, `--trans-gradient: linear-gradient(135deg, #F59E0B, #3B82F6)`
  - Visuals: Split-screen heritage/modern cards (`Events.jsx` computes `dynamicEra` from card screen X/Y position), glitch/transition keyframes
- **Modern (Scenes 4–6: Sponsorship, Team, FAQs):**
  - Tokens: `--modern-neon: #00D4FF`, `--modern-blue: #1E40AF`, `--modern-glass: rgba(255, 255, 255, 0.05)`, `--modern-border: rgba(0, 212, 255, 0.2)`
  - Visuals: `.font-modern`, `.animate-scanline`, `.faq-item-modern`, cyan/blue neon accents

---

## 2. Typography & Fonts
- **Public (`lakshya/client/index.html` & `tailwind.config.js`):**
  - Google Fonts CDN: `Inter`, `Outfit`, `Oxanium`, `JetBrains Mono`
  - Local package: `@fontsource/oxanium` (`^5.2.8`)
  - **Defect:** `Navigation.jsx` uses `font-cinzel` class, which is not loaded in `index.html` or `tailwind.config.js` (falls back to system serif).
- **Admin (`lakshya-admin/client/index.html` & `src/index.css`):**
  - Google Fonts CDN: `Inter`, `Outfit`
  - Custom local font: `Sephora & Hayden.ttf` (used for certificates)

---

## 3. Global CSS, Scroll & Z-Index Findings
- **Scrollbars & Overflow (`lakshya/client/src/index.css`):**
  - `html, body, #root` sets `overflow-x: hidden; height: 100vh; height: -webkit-fill-available; scrollbar-width: none;`.
  - Root `App.jsx` wrapper uses `h-screen overflow-hidden` (`touchAction: 'pan-y'`), intercepting `wheel` and `touchmove` globally to switch scenes.
- **Z-Index Layers (`lakshya/client`):**
  - `z-0`: `SceneBackground`, `Particles`
  - `z-10`: Active Scene container
  - `z-20`: `ScanLine`
  - `z-50`: `Navigation` (both desktop right rail and mobile bottom pill) AND Overlay container (`fixed inset-0 z-50 bg-black`)
  - `z-[60]`: Overlay Suspense fallback
  - **Defect:** Because `Navigation` and Overlays share `z-50`, DOM order determines stacking; on mobile (`375×812`), `Navigation` overlaps Hero's `PARTICIPATE NOW` button.
- **Admin CSS (`lakshya-admin/client/src/index.css`):**
  - Uses `slate-950` + `indigo-600` dark theme, `.glass-card`, `.btn-primary`, `.input-field`, `.modal-overlay` (`z-index: 9998`), `.modal-panel` (`z-index: 9999`), and `body:has(.modal-overlay) { overflow: hidden; }`.

---

## 4. Animation & Interaction Coupling
- **GSAP:** Used in `IntroAnimation.jsx`, `PageTransitionLoader.jsx`, `Team.jsx` (complex door/seal timeline), `EventDetails.jsx`, `CheckoutPage.jsx`, `AlumniForm.jsx`, `CartSidebar.jsx`, `Toast.jsx`.
- **Framer Motion:** Used in `UPIMarketingBanner.jsx`, `AccommodationPage.jsx`, `CheckoutPage.jsx`, and `src/components/ui/*`.
- **Custom Cursor:** `CustomCursor.jsx` hides native cursor on `(pointer: fine)` devices and runs a continuous `requestAnimationFrame` lerp loop.
- **Accessibility Gap:** Zero `@media (prefers-reduced-motion: reduce)` rules in `index.css` or JS `matchMedia('(prefers-reduced-motion: reduce)')` checks across any animation or canvas loop.

