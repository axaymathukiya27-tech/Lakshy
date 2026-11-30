import { useState, useEffect, useRef, useCallback, Suspense, lazy } from 'react';
import { parseUrl, getSceneUrl, getOverlayUrl } from './lib/router.js';
import IntroAnimation from './components/IntroAnimation.jsx';
import PageTransitionLoader from './components/PageTransitionLoader.jsx';
import Navigation from './components/Navigation.jsx';
import CustomCursor from './components/CustomCursor.jsx';
import Rulebook from './components/Rulebook.jsx';
import SceneBackground from './components/SceneBackground.jsx';

// Lazy load scene components
const Lakshya3Landing = lazy(() => import('./lakshya3/Lakshya3Landing.jsx'));
const Hero = lazy(() => import('./components/Hero.jsx'));
const About = lazy(() => import('./components/About.jsx'));
const Timeline = lazy(() => import('./components/Timeline.jsx'));
const Events = lazy(() => import('./components/Events.jsx'));
const FAQs = lazy(() => import('./components/FAQs.jsx'));
const Team = lazy(() => import('./components/Team.jsx'));
const Sponsorship = lazy(() => import('./components/Sponsorship.jsx'));

// Lazy load overlay pages
const EventDetails = lazy(() => import('./components/EventDetails.jsx'));
const ProfilePage = lazy(() => import('./components/ProfilePage.jsx'));
const LoginPage = lazy(() => import('./components/LoginPage.jsx'));
const SignUpPage = lazy(() => import('./components/SignUpPage.jsx'));
const CartSidebar = lazy(() => import('./components/CartSidebar.jsx'));
const CheckoutPage = lazy(() => import('./components/CheckoutPage.jsx'));
const HackathonCheckoutPage = lazy(() => import('./components/HackathonCheckoutPage.jsx'));
const AlumniPage = lazy(() => import('./components/AlumniPage.jsx'));
const AccommodationPage = lazy(() => import('./components/AccommodationPage.jsx'));
const PaymentSuccessPage = lazy(() => import('./components/PaymentSuccessPage.jsx'));

import { ToastContainer } from './components/Toast.jsx';

import { getToken, removeToken, authMe, profileGetEvents, getPortalStatus, eventsGetBySlug } from './api.js';
import { isHackathonEvent } from './lib/eventPolicies.js';

const SCENE_ERAS = {
  0: 'heritage',
  1: 'heritage',
  2: 'transformation',
  3: 'transformation',
  4: 'modern',
  5: 'modern',
  6: 'modern',
};

// Computed once at module load time from the initial URL — never changes.
const bootRoute = parseUrl(window.location.pathname);

function App() {

  const [showIntro, setShowIntro] = useState(bootRoute.skipIntro ? false : true);
  const [activeScene, setActiveScene] = useState(bootRoute.sceneId);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const touchStartY = useRef(null);
  const containerRef = useRef(null);

  // ── Auth state ─────────────────────────────────────────────────
  const [currentUser, setCurrentUser] = useState(null);
  const [myRegistrations, setMyRegistrations] = useState([]); // Array of registration objects
  const [registrationsLoading, setRegistrationsLoading] = useState(!!getToken()); // true while fetching
  const [registrationStatus, setRegistrationStatus] = useState('registration_open'); // Global portal status
  const [isTester, setIsTester] = useState(false);

  const refreshRegistrations = useCallback(() => {
    const token = getToken();
    if (!token) {
      setMyRegistrations([]);
      setRegistrationsLoading(false);
      return Promise.resolve([]);
    }
    setRegistrationsLoading(true);
    return profileGetEvents()
      .then((evRes) => {
        setMyRegistrations(evRes.data.events);
        setRegistrationsLoading(false);
        return evRes.data.events;
      })
      .catch(() => {
        setMyRegistrations([]);
        setRegistrationsLoading(false);
        return [];
      });
  }, []);

  const refreshPortalStatus = useCallback(() => {
    getPortalStatus()
      .then((res) => {
        console.log('[DEBUG] App: Registration Status:', res.data.registrationStatus, 'isTester:', res.data.isTester);
        setRegistrationStatus(res.data.registrationStatus);
        setIsTester(!!res.data.isTester);
      })
      .catch(() => {
        setRegistrationStatus('registration_open');
        setIsTester(false);
      });
  }, []);

  // Refresh status when user session changes
  useEffect(() => {
    // The Lakshya 3.0 landing ('/' and unknown paths) never reads registrationStatus/isTester,
    // and nothing on it can open a legacy overlay, so skip the request there. Every other route
    // keeps the existing behaviour (server-side enforcement is unaffected either way).
    if (bootRoute.type === 'home') return;
    refreshPortalStatus();
  }, [currentUser, refreshPortalStatus]);


  // On mount: restore session + handle deep-link URL
  useEffect(() => {
    // Restore auth session
    const token = getToken();
    if (token) {
      authMe()
        .then((authRes) => {
          console.log('[DEBUG] App: CurrentUser:', authRes.data.user);
          setCurrentUser(authRes.data.user);
          return refreshRegistrations();
        })
        .catch(() => {
          setCurrentUser(null);
          setMyRegistrations([]);
          setRegistrationsLoading(false);
          setCart([]);
          setCartFormData({});
          setCartAcceptedTnC({});
          setCartAcceptedNoRefund(false);
          localStorage.removeItem('lakshya_cart');
          localStorage.removeItem('lakshya_cart_form_data');
          localStorage.removeItem('lakshya_cart_tnc');
          localStorage.removeItem('lakshya_cart_no_refund');
          localStorage.removeItem('lakshya_pending_rzp_orderMongoId');
        });
    } else {
      setRegistrationsLoading(false);
    }

    // ── Deep-link / direct URL handling ───────────────────────────
    // bootRoute was computed before first render; act on it now.
    if (bootRoute.type === 'event-slug' && bootRoute.eventSlug) {
      // Fetch the event data then open the event-details overlay
      eventsGetBySlug(bootRoute.eventSlug)
        .then((res) => {
          const event = res.data?.event ?? null;
          if (!event) return;
          setOverlay('event-details');
          setOverlayData({
            ...event,
            name: event.title,
            desc: event.description,
          });
        })
        .catch((err) => {
          console.warn('[Router] Could not fetch event for slug:', bootRoute.eventSlug, err);
        });
    } else if (bootRoute.overlay === 'payment-success') {
      // Direct access to /payment/success?orderId=xxx
      setOverlay('payment-success');
      setOverlayData({ orderId: bootRoute.orderId || null });
    } else if (bootRoute.type === 'overlay' && bootRoute.overlay) {
      // Simple overlays (login, signup, profile, cart, checkout, alumni)
      // Don't open profile/checkout without a token — redirect to login instead
      const protectedOverlays = ['profile', 'checkout'];
      if (protectedOverlays.includes(bootRoute.overlay) && !getToken()) {
        setOverlay('login');
        window.history.replaceState(null, '', '/login');
      } else {
        setOverlay(bootRoute.overlay);
      }
    }
    // For 'home' and 'scene' types, state was already set at useState init-time.
    // ── Listen for custom events from payment flow ────────────────
    const handleCartCleared = () => {
      setCart([]);
      setCartFormData({});
      setCartAcceptedTnC({});
      setCartAcceptedNoRefund(false);
      localStorage.removeItem('lakshya_cart');
      localStorage.removeItem('lakshya_cart_form_data');
      localStorage.removeItem('lakshya_cart_tnc');
      localStorage.removeItem('lakshya_cart_no_refund');
      localStorage.removeItem('lakshya_pending_rzp_orderMongoId');
    };
    const handlePaymentSuccess = () => refreshRegistrations();

    window.addEventListener('lakshya:cart-cleared', handleCartCleared);
    window.addEventListener('lakshya:payment-success', handlePaymentSuccess);

    return () => {
      window.removeEventListener('lakshya:cart-cleared', handleCartCleared);
      window.removeEventListener('lakshya:payment-success', handlePaymentSuccess);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Overlay state ──────────────────────────────────────────────
  // null | 'event-details' | 'profile' | 'login' | 'signup' | 'cart' | 'checkout' | 'payment-success'
  const [overlay, setOverlay] = useState(null);
  const [overlayData, setOverlayData] = useState(null);
  const [selectedRulebookEvent, setSelectedRulebookEvent] = useState(null);

  // Keep a ref so URL-sync effects can read latest overlay without stale closures
  const overlayRef = useRef(null);
  const overlayDataRef = useRef(null);
  // Sync refs after every render
  overlayRef.current = overlay;
  overlayDataRef.current = overlayData;

  // ── Toast state ─────────────────────────────────────────────────
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Listen for cart-scrubbed events dispatched by the automatic scrubber
  useEffect(() => {
    const handler = (e) => {
      const { removed } = e.detail || {};
      if (removed > 0) {
        showToast(
          `${removed} already-registered event${removed > 1 ? 's were' : ' was'} securely removed from your cart.`,
          'info'
        );
      }
    };
    window.addEventListener('lakshya:cart-scrubbed', handler);
    return () => window.removeEventListener('lakshya:cart-scrubbed', handler);
  }, [showToast]);

  // Global Cart Scrubber: ensures cart is instantly wiped of recorded registrations 
  // on every refresh of myRegistrations, preventing double-checkout edge cases.
  useEffect(() => {
    if (myRegistrations && myRegistrations.length > 0 && cart.length > 0) {
        setCart((prevCart) => {
            const scrubbed = prevCart.filter(
                (item) => !myRegistrations.some((reg) => {
                  const eid = reg.eventId?._id || reg.eventId || reg.event?._id || reg.event;
                  const isHackathon = isHackathonEvent(reg.event);
                  // Only scrub if NOT a pending hackathon registration
                  if (isHackathon && reg.status === 'pending') return false;
                  return String(eid) === String(item.eventId);
                })
            );
            if (scrubbed.length < prevCart.length) {
                setTimeout(() => {
                    window.dispatchEvent(new CustomEvent('lakshya:cart-scrubbed', {
                        detail: { removed: prevCart.length - scrubbed.length }
                    }));
                }, 100);
                return scrubbed;
            }
            return prevCart;
        });
    }
  }, [myRegistrations]); // Runs securely anytime registered list updates

  // ── Cart state ──────────────────────────────────────────────────
  // Note: state init is placed above but wrapped logically.
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('lakshya_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Sync cart to local storage whenever it changes
  useEffect(() => {
    localStorage.setItem('lakshya_cart', JSON.stringify(cart));
  }, [cart]);

  // ── Cart State Persistence (Form Data & Policies) ──────────────
  const [cartFormData, setCartFormData] = useState(() => {
    try {
      const saved = localStorage.getItem('lakshya_cart_form_data');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [cartAcceptedTnC, setCartAcceptedTnC] = useState(() => {
    try {
      const saved = localStorage.getItem('lakshya_cart_tnc');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [cartAcceptedNoRefund, setCartAcceptedNoRefund] = useState(() => {
    return localStorage.getItem('lakshya_cart_no_refund') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('lakshya_cart_form_data', JSON.stringify(cartFormData));
  }, [cartFormData]);

  useEffect(() => {
    localStorage.setItem('lakshya_cart_tnc', JSON.stringify(cartAcceptedTnC));
  }, [cartAcceptedTnC]);

  useEffect(() => {
    localStorage.setItem('lakshya_cart_no_refund', cartAcceptedNoRefund ? 'true' : 'false');
  }, [cartAcceptedNoRefund]);

  const isRegistrationOpen = registrationStatus === 'registration_open';

  const addToCart = useCallback((event) => {
    // Block while we're still fetching registrations (prevents race condition)
    if (registrationsLoading) {
      showToast('Loading your registration data, please wait...', 'info');
      return;
    }
    // Already registered — should never reach here if UI is correct, but safety net
    const existingReg = myRegistrations.find(reg => {
      const eid = reg.eventId?._id || reg.eventId || reg.event?._id || reg.event;
      return String(eid) === String(event._id);
    });

    if (existingReg) {
      const isHackathon = isHackathonEvent(event);
      // Allow adding to cart ONLY if it's a pending hackathon
      const canReRegister = isHackathon && existingReg.status === 'pending';
      if (!canReRegister) {
        showToast('You are already registered for this event.', 'info');
        return;
      }
    }
    // Global registration status gate — testers bypass coming soon
    if (registrationStatus === 'registration_starting_soon' && !isTester) {
      showToast('Registrations start soon. Please check back later.', 'info');
      return;
    }
    if (registrationStatus === 'registration_closed') {
      showToast('Registrations are closed.', 'info');
      return;
    }

    setCart((prev) => {
      // Prevent duplicates
      if (prev.find((item) => item.eventId === event._id)) {
        showToast('This event is already in your cart', 'info');
        return prev;
      }
      showToast('Event successfully added to your cart', 'success');

      // Initialize form data and T&C status for the new item
      const eid = event._id;
      
      // If there's an existing pending registration, pre-fill from it
      const preFillData = existingReg?.registrationData || {};
      const preFillTeamName = existingReg?.teamId?.teamName || '';
      // For members, we don't usually have them in registrationData directly in this schema
      // but let's see if we can infer them or just leave them empty for the user to add.
      
      setCartFormData(prevData => ({
        ...prevData,
        [eid]: { 
          teamName: preFillTeamName, 
          data: preFillData, 
          members: [] // Members are usually verified via OTP in this portal
        }
      }));
      setCartAcceptedTnC(prevTnC => ({
        ...prevTnC,
        [eid]: false
      }));

      return [...prev, { 
        eventId: event._id, 
        event, 
        registrationData: preFillData, 
        teamName: preFillTeamName 
      }];
    });
  }, [showToast, registrationStatus, isTester, registrationsLoading, myRegistrations]);

  const removeFromCart = useCallback((eventId) => {
    setCart(prev => prev.filter(item => item.eventId !== eventId));
    setCartFormData(prev => {
      const next = { ...prev };
      delete next[eventId];
      return next;
    });
    setCartAcceptedTnC(prev => {
      const next = { ...prev };
      delete next[eventId];
      return next;
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setCartFormData({});
    setCartAcceptedTnC({});
    setCartAcceptedNoRefund(false);
    localStorage.removeItem('lakshya_cart');
    localStorage.removeItem('lakshya_cart_form_data');
    localStorage.removeItem('lakshya_cart_tnc');
    localStorage.removeItem('lakshya_cart_no_refund');
  }, []);

  const isInCart = useCallback((eventId) => {
    return cart.some((item) => item.eventId === eventId);
  }, [cart]);

  const loaderRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => setHasEntered(true), 500);
    return () => clearTimeout(timer);
  }, []);

  // ── Sync URL when the active scene changes (user is scrolling) ────────────
  const isFirstSceneSync = useRef(true);
  useEffect(() => {
    if (isFirstSceneSync.current) {
      isFirstSceneSync.current = false;
      // On initial boot, ensure the URL matches the state if it was a scene-type route
      if (bootRoute.type === 'scene') {
        window.history.replaceState({ sceneId: activeScene }, '', getSceneUrl(activeScene));
      }
    }
    // Note: We no longer perform replaceState on every activeScene change because
    // navigateToScene now handles pushState for us during transitions.
  }, [activeScene, bootRoute.type]);

  const scenes = [
    { id: 0, component: Hero, name: 'Home' },
    { id: 1, component: About, name: 'Legacy' },
    { id: 2, component: Events, name: 'Events' },
    { id: 3, component: Timeline, name: 'Schedule' },
    { id: 4, component: Sponsorship, name: 'Sponsors' },
    { id: 5, component: Team, name: 'Team' },
    { id: 6, component: FAQs, name: 'FAQs' },
  ];

  // ── Helper: open an overlay AND push its URL ──────────────────────────────
  const openOverlay = useCallback((name, data = null) => {
    setOverlay(name);
    setOverlayData(data);
    const url = getOverlayUrl(name, data);
    if (url) window.history.pushState({ overlay: name }, '', url);
  }, []);

  // Navigate handles both numeric scene IDs AND overlay page names
  const navigateToScene = useCallback(
    (sceneIdOrPage, data, skipHistory = false) => {
      if (sceneIdOrPage === 'event-details') {
        openOverlay('event-details', data);
        return;
      }
      if (sceneIdOrPage === 'profile') {
        if (!getToken()) {
          openOverlay('login', null);
          return;
        }
        openOverlay('profile', null);
        return;
      }
      if (sceneIdOrPage === 'login') {
        openOverlay('login', null);
        return;
      }
      if (sceneIdOrPage === 'signup') {
        openOverlay('signup', null);
        return;
      }
      if (sceneIdOrPage === 'cart') {
        // Block non-testers when registration isn't open
        if (!isRegistrationOpen && (!isTester || registrationStatus === 'registration_closed')) {
          const msg = registrationStatus === 'registration_starting_soon'
            ? 'Registrations start soon. Cart will be available then.'
            : 'Registrations are closed. Cart is no longer available.';
          showToast(msg, 'info');
          return;
        }
        openOverlay('cart', null);
        return;
      }
      if (sceneIdOrPage === 'checkout') {
        // Block non-testers when registration isn't open
        if (!isRegistrationOpen && (!isTester || registrationStatus === 'registration_closed')) {
          const msg = registrationStatus === 'registration_starting_soon'
            ? 'Registrations start soon. Checkout will be available when registrations open.'
            : 'Registrations are closed. Checkout is no longer available.';
          showToast(msg, 'info');
          return;
        }
        if (!getToken()) {
          openOverlay('login', null);
          return;
        }
        openOverlay('checkout', null);
        return;
      }
      if (sceneIdOrPage === 'hackathon-checkout') {
        if (!getToken()) {
          openOverlay('login', null);
          return;
        }
        openOverlay('hackathon-checkout', data);
        return;
      }
      if (sceneIdOrPage === 'rulebook') {
        setOverlay('rulebook');
        setOverlayData(null);
        setSelectedRulebookEvent(data || null);
        window.history.pushState({ overlay: 'rulebook' }, '', window.location.pathname);
        return;
      }
      if (sceneIdOrPage === 'alumni') {
        openOverlay('alumni', null);
        return;
      }
      if (sceneIdOrPage === 'accommodation') {
        openOverlay('accommodation', null);
        return;
      }

      const sceneId = sceneIdOrPage;
      if (sceneId === activeScene || isTransitioning) return;
      if (sceneId < 0 || sceneId >= scenes.length) return;

      setIsTransitioning(true);

      // Push history if not triggered by popstate
      if (!skipHistory) {
        window.history.pushState({ sceneId }, '', getSceneUrl(sceneId));
      }

      if (loaderRef.current) {
        loaderRef.current.triggerTransition(() => {
          setActiveScene(sceneId);
        }, SCENE_ERAS[sceneId]);
        setTimeout(() => setIsTransitioning(false), 2200);
      } else {
        setTimeout(() => {
          setActiveScene(sceneId);
          setTimeout(() => setIsTransitioning(false), 500);
        }, 800);
      }
    },
    [activeScene, isTransitioning, scenes.length, openOverlay, isRegistrationOpen, isTester, registrationStatus, showToast],
  );

  const closeOverlay = useCallback(() => {
    setOverlay(null);
    setOverlayData(null);
    setSelectedRulebookEvent(null);
    // Restore the scene URL when closing an overlay
    window.history.replaceState({ sceneId: activeScene }, '', getSceneUrl(activeScene));
  }, [activeScene]);
  // ── Back-button: intercept popstate to close overlay OR go back a scene ──
  useEffect(() => {
    const handlePopState = (e) => {
      // Parse the new URL we've landed on
      const route = parseUrl(window.location.pathname);


      // 1. Handle Overlay restoration
      // Special case: event-details needs data fetching
      if (route.type === 'event-slug' && route.eventSlug) {
        eventsGetBySlug(route.eventSlug)
          .then((res) => {
            const event = res.data?.event;
            if (!event) return;
            setOverlay('event-details');
            setOverlayData({ ...event, name: event.title, desc: event.description });
          })
          .catch(() => setOverlay(null));
      } else {
        // Normal overlay or closing overlays
        setOverlay(route.overlay);
        setOverlayData(null);
        setSelectedRulebookEvent(null);
      }

      // 2. Handle Scene restoration
      // Use navigateToScene with skipHistory=true to avoid redundant pushStates
      if (route.sceneId !== activeScene) {
        navigateToScene(route.sceneId, null, true);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeScene, navigateToScene, overlay]);

  const handleLoginSuccess = useCallback((user) => {
    setCurrentUser(user);
    // Fetch registrations FIRST (scrubbing is now handled automatically by the useEffect watching myRegistrations)
    refreshRegistrations();
    // Close the login overlay and open profile
    openOverlay('profile', null);
  }, [openOverlay, refreshRegistrations]);

  const handleSignUpSuccess = useCallback((user) => {
    setCurrentUser(user);
    // Refresh registrations (new user will have none, but keep pattern consistent)
    refreshRegistrations();
    // Close the signup overlay and open profile
    openOverlay('profile', null);
  }, [openOverlay, refreshRegistrations]);

  const handleLogout = () => {
    removeToken();
    setCurrentUser(null);
    setMyRegistrations([]);
    setRegistrationsLoading(false);
    setIsTester(false); // Immediately revoke tester access on logout
    setCart([]);
    localStorage.removeItem('lakshya_cart');
    setOverlay(null);
    setOverlayData(null);
    // Restore current scene URL on logout
    window.history.replaceState({ sceneId: activeScene }, '', getSceneUrl(activeScene));
  };

  // ── Scroll / Swipe Navigation ─────────────────────────────────
  const lastTransitionTime = useRef(0);
  const wheelAccumulator = useRef(0);
  const decayTimer = useRef(null);
  const TRANSITION_COOLDOWN = 3200;
  const SCROLL_THRESHOLD = 800; // Significantly higher threshold for more scroll effort

  useEffect(() => {
    if (showIntro || isTransitioning || overlay) return;

    // Reset accumulator every time the handler re-attaches
    wheelAccumulator.current = 0;

    const handleWheel = (e) => {
      const now = Date.now();

      // During cooldown: silently consume all scroll events
      if (now - lastTransitionTime.current < TRANSITION_COOLDOWN) {
        wheelAccumulator.current = 0;
        return;
      }

      // Ignore if modal is open
      if (e.target.closest('.event-modal-backdrop') || e.target.closest('.team-modal-backdrop')) return;

      // Check if user is inside a scrollable container
      const scrollableContainer = e.target.closest('.overflow-y-auto') || e.target.closest('.scrollbar-custom') || e.target.closest('.scrollbar-neon');

      if (scrollableContainer) {
        const { scrollTop, scrollHeight, clientHeight } = scrollableContainer;

        // If the container's content actually fits (no real scrolling needed), ignore it
        const isActuallyScrollable = scrollHeight > clientHeight + 5;

        if (isActuallyScrollable) {
          const margin = 5;
          const isAtTop = scrollTop <= margin;
          const isAtBottom = Math.ceil(scrollTop + clientHeight) >= scrollHeight - margin;

          // NOT at boundary: let container scroll, reset accumulator to prevent stale buildup
          if (e.deltaY < 0 && !isAtTop) { wheelAccumulator.current = 0; return; }
          if (e.deltaY > 0 && !isAtBottom) { wheelAccumulator.current = 0; return; }

          // AT boundary: fall through to accumulate toward page transition
        }
      }

      // Accumulate delta (either no scrollable container, or at boundary)
      wheelAccumulator.current += e.deltaY;

      // Auto-decay: if user stops scrolling for 800ms, reset accumulator
      clearTimeout(decayTimer.current);
      decayTimer.current = setTimeout(() => {
        wheelAccumulator.current = 0;
      }, 800);

      // Fire IMMEDIATELY when threshold is exceeded
      if (Math.abs(wheelAccumulator.current) >= SCROLL_THRESHOLD) {
        const direction = wheelAccumulator.current > 0 ? 1 : -1;
        wheelAccumulator.current = 0;
        clearTimeout(decayTimer.current);
        lastTransitionTime.current = now;

        const nextScene = activeScene + direction;
        if (nextScene >= 0 && nextScene < scenes.length) {
          navigateToScene(nextScene);
        }
      }
    };

    const handleTouchStart = (e) => {
      touchStartY.current = e.touches[0].clientY;
    };

    const handleTouchMove = (e) => {
      if (touchStartY.current === null || isTransitioning) return;

      const touchY = e.touches[0].clientY;
      const deltaY = touchStartY.current - touchY;

      const scrollableContainer = e.target.closest('.overflow-y-auto') || e.target.closest('.scrollbar-custom') || e.target.closest('.scrollbar-neon');

      if (scrollableContainer) {
        const { scrollTop, scrollHeight, clientHeight } = scrollableContainer;
        const isActuallyScrollable = scrollHeight > clientHeight + 5;

        if (isActuallyScrollable) {
          const margin = 10;
          const isAtTop = scrollTop <= margin;
          const isAtBottom = Math.ceil(scrollTop + clientHeight) >= scrollHeight - margin;

          if (deltaY < 0 && !isAtTop) return;
          if (deltaY > 0 && !isAtBottom) return;
        }
      }

      if (e.cancelable) e.preventDefault();
    };

    const handleTouchEnd = (e) => {
      if (touchStartY.current === null || isTransitioning) return;

      const touchY = e.changedTouches[0].clientY;
      const deltaY = touchStartY.current - touchY;
      touchStartY.current = null;

      if (Math.abs(deltaY) > 120) {
        const scrollableContainer = e.target.closest('.overflow-y-auto') || e.target.closest('.scrollbar-custom') || e.target.closest('.scrollbar-neon');
        if (scrollableContainer) {
          const { scrollTop, scrollHeight, clientHeight } = scrollableContainer;
          const isActuallyScrollable = scrollHeight > clientHeight + 5;

          if (isActuallyScrollable) {
            const margin = 10;
            const isAtTop = scrollTop <= margin;
            const isAtBottom = Math.ceil(scrollTop + clientHeight) >= scrollHeight - margin;

            if (deltaY > 0 && !isAtBottom) return;
            if (deltaY < 0 && !isAtTop) return;
          }
        }

        const direction = deltaY > 0 ? 1 : -1;
        const nextScene = activeScene + direction;
        if (nextScene >= 0 && nextScene < scenes.length) {
          navigateToScene(nextScene);
        }
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      clearTimeout(decayTimer.current);
    };
  }, [showIntro, isTransitioning, activeScene, navigateToScene, overlay, scenes.length]);

  const CurrentScene = scenes[activeScene].component;
  const currentEra = SCENE_ERAS[activeScene];

  // Isolated Lakshya 3.0 landing experience for root '/'
  if (bootRoute.type === 'home' && !overlay) {
    return (
      <Suspense fallback={<div className="w-screen h-screen bg-[#0c1419]" />}>
        <Lakshya3Landing />
      </Suspense>
    );
  }

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden" style={{ touchAction: 'pan-y' }}>



      {/* Intro Overlay (Top Layer) */}
      {showIntro && (
        <IntroAnimation onComplete={() => setShowIntro(false)} />
      )}

      {/* Main Site Content (Pre-rendered in background for zero-lag transition) */}
      <div
        className={`fixed inset-0 transition-opacity duration-1000 ${(!showIntro && hasEntered) ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      >
        <SceneBackground />

        <div
          ref={containerRef}
          className={`relative z-10 w-full h-full`}
        >
          <div
            className={`relative z-10 w-full h-full`}
          >
            <Suspense fallback={<div className="text-amber-500 font-oxanium text-xs animate-pulse">Synchronizing...</div>}>
              <CurrentScene
                onNavigate={navigateToScene}
                currentUser={currentUser}
                cart={cart}
                addToCart={addToCart}
                removeFromCart={removeFromCart}
                isInCart={isInCart}
                myRegistrations={myRegistrations}
                registrationsLoading={registrationsLoading}
                showToast={showToast}
                registrationStatus={registrationStatus}
                isTester={isTester}
                isIntroFinished={!showIntro}
              />
            </Suspense>
          </div>

          <Navigation
            scenes={scenes}
            activeScene={activeScene}
            onNavigate={navigateToScene}
            isTransitioning={isTransitioning}
            currentEra={currentEra}
            currentUser={currentUser}
            cartCount={cart.length}
            onProfile={() => navigateToScene('profile')}
            onLogin={() => navigateToScene('login')}
            onCart={() => navigateToScene('cart')}
            onAccommodation={() => navigateToScene('accommodation')}
            registrationStatus={registrationStatus}
            isTester={isTester}
          />

          <PageTransitionLoader ref={loaderRef} />

          {/* ── Overlay Pages ── */}
          {overlay && (
            <div
              className="fixed inset-0 z-50 bg-black overflow-y-auto scrollbar-custom"
              style={{ animation: 'fadeInOverlay 0.35s ease' }}
            >
              <Suspense fallback={
                <div className="fixed inset-0 flex items-center justify-center bg-black/80 z-[60]">
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-10 h-10 border-2 border-amber-500/20 border-t-amber-500 rounded-full animate-spin" />
                    <p className="text-amber-500 font-oxanium text-xs tracking-widest uppercase">Initializing Interface...</p>
                  </div>
                </div>
              }>
                {overlay === 'event-details' && (
                  <EventDetails
                    event={overlayData}
                    onBack={closeOverlay}
                    onNavigate={navigateToScene}
                    cart={cart}
                    addToCart={addToCart}
                    removeFromCart={removeFromCart}
                    isInCart={isInCart}
                    onCart={() => navigateToScene('cart')}
                    myRegistrations={myRegistrations}
                    registrationsLoading={registrationsLoading}
                    showToast={showToast}
                    registrationStatus={registrationStatus}
                    isTester={isTester}
                    currentUser={currentUser}
                  />
                )}
                {overlay === 'accommodation' && (
                  <AccommodationPage onBack={closeOverlay} />
                )}
                {overlay === 'profile' && (
                  <ProfilePage
                    onBack={closeOverlay}
                    onNavigate={navigateToScene}
                    onLogout={handleLogout}
                    setGlobalUser={setCurrentUser}
                    addToCart={addToCart}
                  />
                )}
                {overlay === 'login' && (
                  <LoginPage
                    onBack={closeOverlay}
                    onLoginSuccess={handleLoginSuccess}
                    onGoToSignUp={() => openOverlay('signup', null)}
                    registrationStatus={registrationStatus}
                  />
                )}
                {overlay === 'signup' && (
                  <SignUpPage
                    onBack={closeOverlay}
                    onSignUpSuccess={handleSignUpSuccess}
                    onGoToLogin={() => openOverlay('login', null)}
                    registrationStatus={registrationStatus}
                  />
                )}
                {overlay === 'cart' && (
                  <CartSidebar
                    cart={cart}
                    onClose={closeOverlay}
                    removeFromCart={removeFromCart}
                    onCheckout={() => navigateToScene('checkout')}
                  />
                )}
                {overlay === 'checkout' && (
                  <CheckoutPage
                    cart={cart}
                    clearCart={clearCart}
                    removeFromCart={removeFromCart}
                    formData={cartFormData}
                    setFormData={setCartFormData}
                    acceptedTnC={cartAcceptedTnC}
                    setAcceptedTnC={setCartAcceptedTnC}
                    acceptedNoRefund={cartAcceptedNoRefund}
                    setAcceptedNoRefund={setCartAcceptedNoRefund}
                    onBack={() => openOverlay('cart', null)}
                    onNavigate={navigateToScene}
                    currentUser={currentUser}
                    setCurrentUser={setCurrentUser}
                    onProfile={() => navigateToScene('profile')}
                    showToast={showToast}
                    refreshRegistrations={refreshRegistrations}
                  />
                )}
                {overlay === 'hackathon-checkout' && (
                  <HackathonCheckoutPage
                    registration={overlayData}
                    onBack={() => openOverlay('profile', null)}
                    onNavigate={navigateToScene}
                    currentUser={currentUser}
                    showToast={showToast}
                    refreshRegistrations={refreshRegistrations}
                  />
                )}
                {overlay === 'rulebook' && (
                  <Rulebook
                    selectedEvent={selectedRulebookEvent}
                    onBack={closeOverlay}
                  />
                )}
                {overlay === 'alumni' && (
                  <AlumniPage onBack={closeOverlay} showToast={showToast} />
                )}
                {overlay === 'payment-success' && (
                  <PaymentSuccessPage
                    orderId={overlayData?.orderId || new URLSearchParams(window.location.search).get('orderId')}
                    onBack={closeOverlay}
                    onNavigate={navigateToScene}
                    currentUser={currentUser}
                  />
                )}
              </Suspense>
            </div>
          )}
        </div>
      </div>

      <CustomCursor era={currentEra} />
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </div>
  );
}

export default App;
