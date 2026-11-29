/**
 * Lakshya 2026 – Client-Side URL Router
 *
 * Zero-dependency, imperative URL routing built on the browser History API.
 * Works alongside the existing custom scene/overlay navigation in App.jsx.
 */

// ── Scene ID ↔ URL path map ───────────────────────────────────────────────────

const SCENE_PATHS = {
  0: '/',       // Hero  (special: only / shows intro)
  1: '/legacy',
  2: '/events',
  3: '/schedule',
  4: '/sponsors',
  5: '/team',
  6: '/faqs',
};

// Reverse map: path → scene id
const PATH_TO_SCENE = {
  '/':         0,
  '/home':     0,   // alias — skips intro
  '/legacy':   1,
  '/about':    1,   // alias
  '/events':   2,
  '/schedule': 3,
  '/timeline': 3,   // alias
  '/sponsors': 4,
  '/team':     5,
  '/faqs':     6,
  '/faq':      6,   // alias
};

// Overlays that map to a fixed path
const OVERLAY_PATHS = {
  'profile':         '/profile',
  'login':           '/login',
  'signup':          '/signup',
  'cart':            '/cart',
  'checkout':        '/checkout',
  'alumni':          '/alumni',
  'accommodation':   '/accommodation',
  'payment-success': '/payment/success',
};

// Reverse map: path → overlay name
const PATH_TO_OVERLAY = Object.fromEntries(
  Object.entries(OVERLAY_PATHS).map(([k, v]) => [v, k])
);

// ── Parse incoming URL ────────────────────────────────────────────────────────

/**
 * Parse `window.location.pathname` into routing intent.
 *
 * @param {string} pathname  e.g. '/events/robo-war', '/faqs', '/login'
 * @returns {{
 *   type: 'home' | 'scene' | 'overlay' | 'event-slug',
 *   sceneId: number,
 *   skipIntro: boolean,
 *   overlay: string | null,
 *   eventSlug: string | null,
 * }}
 */
export function parseUrl(pathname) {
  const path = pathname.replace(/\/$/, '') || '/';

  // ── /events/:slug  ────────────────────────────────────────────────────────
  const eventMatch = path.match(/^\/events\/([^/]+)$/);
  if (eventMatch) {
    return {
      type: 'event-slug',
      sceneId: 2,         // Events scene in background
      skipIntro: true,
      overlay: 'event-details',
      eventSlug: eventMatch[1],
    };
  }

  // ── /payment/success?orderId=xxx  ────────────────────────────────────────
  if (path === '/payment/success') {
    const params = new URLSearchParams(window.location.search);
    return {
      type: 'overlay',
      sceneId: 0,
      skipIntro: true,
      overlay: 'payment-success',
      orderId: params.get('orderId') || null,
      eventSlug: null,
    };
  }

  // ── Overlay paths  ────────────────────────────────────────────────────────
  if (PATH_TO_OVERLAY[path]) {
    return {
      type: 'overlay',
      sceneId: 0,
      skipIntro: true,
      overlay: PATH_TO_OVERLAY[path],
      eventSlug: null,
    };
  }

  // ── Root  ─────────────────────────────────────────────────────────────────
  if (path === '/') {
    return {
      type: 'home',
      sceneId: 0,
      skipIntro: false,   // Show intro animation for root
      overlay: null,
      eventSlug: null,
    };
  }

  // ── Scene paths (incl. aliases)  ──────────────────────────────────────────
  if (PATH_TO_SCENE[path] !== undefined) {
    return {
      type: 'scene',
      sceneId: PATH_TO_SCENE[path],
      skipIntro: true,
      overlay: null,
      eventSlug: null,
    };
  }

  // ── Unknown path → fall back to home with intro  ──────────────────────────
  return {
    type: 'home',
    sceneId: 0,
    skipIntro: false,
    overlay: null,
    eventSlug: null,
  };
}

// ── Generate URLs ─────────────────────────────────────────────────────────────

/**
 * Get the canonical URL for a scene by id.
 * @param {number} sceneId
 * @returns {string}
 */
export function getSceneUrl(sceneId) {
  return SCENE_PATHS[sceneId] ?? '/';
}

/**
 * Get the canonical URL for an overlay.
 * @param {string} overlayName  e.g. 'login', 'event-details'
 * @param {{ slug?: string } | null} data
 * @returns {string}
 */
export function getOverlayUrl(overlayName, data = null) {
  if (overlayName === 'event-details') {
    // Look for slug in various possible data shapes
    const slug =
      data?.slug ||
      data?.event?.slug ||
      null;
    if (!slug) {
      // Can't build a proper URL — leave current URL unchanged (return null)
      console.warn('[Router] event-details overlay opened without slug. Data keys:', data ? Object.keys(data) : null);
      return null;
    }
    return `/events/${slug}`;
  }
  if (overlayName === 'rulebook') {
    // Rulebook is a child of an event page — don't change the URL
    return null;
  }
  return OVERLAY_PATHS[overlayName] ?? null;
}
