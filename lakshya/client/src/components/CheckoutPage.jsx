/* eslint-disable no-unused-vars */
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft, User, Mail, Building, Phone, BookOpen, CheckCircle,
    X, Zap, Users, ShoppingCart, Calendar, MapPin, Info, Clock,
    MessageCircle, AlertCircle, ShieldCheck, Loader2, Trash2, CreditCard, Sparkles
} from 'lucide-react';
import {
    eventsGetFields, eventsGetSpots, checkoutPreparePayment, checkoutValidateCart,
    registrationMemberVerifyInitiate, registrationMemberVerifyConfirm,
    paymentGetStatus, paymentRazorpayVerify, paymentRazorpayCancel, paymentRazorpayFail, profileUpdate
} from '../api';
import { calculatePrice } from '../lib/pricingCalculator';
import { requiresNoRefundAck } from '../lib/eventPolicies';
import gsap from 'gsap';
import PaymentMethodsModal from './PaymentMethodsModal';


// ── Early Bird Countdown ─────────────────────────────────────────
function EarlyBirdCountdown({ pricingConfig }) {
    const [timeLeft, setTimeLeft] = useState('');
    const eb = pricingConfig?.earlyBird;
    const hasDeadline = eb?.enabled && eb?.deadline;

    useEffect(() => {
        if (!hasDeadline) return;
        const update = () => {
            const diff = new Date(eb.deadline) - new Date();
            if (diff <= 0) { setTimeLeft('expired'); return; }
            const d = Math.floor(diff / 86400000);
            const h = Math.floor((diff % 86400000) / 3600000);
            const m = Math.floor((diff % 3600000) / 60000);
            const s = Math.floor((diff % 60000) / 1000);
            setTimeLeft(`${d}d ${h}h ${m}m ${s}s`);
        };
        update();
        const id = setInterval(update, 1000);
        return () => clearInterval(id);
    }, [hasDeadline, eb?.deadline]);

    if (!eb?.enabled) return null;
    if (!hasDeadline) return null; // null deadline = always active, no countdown needed
    if (timeLeft === 'expired') return (
        <p className="text-[10px] text-amber-200/30 font-mono mt-1 mb-1">Early bird pricing has ended.</p>
    );
    return (
        <div className="mt-1 mb-1 flex items-center gap-2 text-[11px] text-green-400/70 font-mono">
            <Info size={11} className="shrink-0 text-green-500/60" />
            Early Bird ends in <span className="font-bold text-green-300">{timeLeft}</span>
        </div>
    );
}

// ── Dynamic Field Renderer ─────────────────────────────────────────
function DynamicField({ field, value, onChange }) {
    const base = 'w-full px-5 py-3 bg-black/40 border border-amber-900/30 rounded text-amber-100 placeholder-amber-100/30 focus:border-amber-500/60 focus:outline-none focus:ring-1 focus:ring-amber-500/20 transition-all font-light text-sm';

    if (field.type === 'select') {
        return (
            <select name={field.name} value={value || ''} onChange={onChange}
                required={field.required} className={`${base} appearance-none cursor-pointer`}>
                <option value="" className="bg-black">{field.label}{field.required ? ' *' : ''}</option>
                {(field.options || []).map(opt => (
                    <option key={opt} value={opt} className="bg-black">{opt}</option>
                ))}
            </select>
        );
    }

    if (field.type === 'textarea') {
        return (
            <textarea name={field.name} value={value || ''} onChange={onChange}
                placeholder={`${field.label}${field.required ? ' *' : ''}`}
                required={field.required} rows={2}
                className={base} />
        );
    }

    if (field.type === 'checkbox') {
        return (
            <label className="flex items-center gap-3 cursor-pointer py-2">
                <input type="checkbox" name={field.name} checked={!!value} onChange={onChange}
                    className="w-4 h-4 rounded border-amber-900/50 bg-black/40 text-amber-500 focus:ring-amber-500/30" />
                <span className="text-amber-100/70 text-sm font-light">{field.label}</span>
            </label>
        );
    }

    const typeMap = { text: 'text', email: 'email', tel: 'tel', url: 'url', number: 'number' };
    return (
        <input type={typeMap[field.type] || 'text'} name={field.name} value={value || ''} onChange={onChange}
            placeholder={field.placeholder || `${field.label}${field.required ? ' *' : ''}`}
            required={field.required}
            className={base} />
    );
}

// ── Pre-Checkout Team Member Verification Panel ──────────────────────
function PreCheckoutTeamPanel({ eventId, eventTitle, teamSizeMin, teamSizeMax, members, setMembers, currentUser, showToast }) {
    const [memberEmail, setMemberEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [step, setStep] = useState('email'); // email | otp | done
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [memberName, setMemberName] = useState('');
    const [pendingMemberEmail, setPendingMemberEmail] = useState('');
    const [memberProfile, setMemberProfile] = useState(null);

    const handleInitiate = async () => {
        setError('');
        const trimmedEmail = memberEmail.trim().toLowerCase();
        if (!trimmedEmail) { setError('Enter member email'); return; }

        if (trimmedEmail === currentUser?.email?.toLowerCase()) {
            showToast('You are already registered in this event as the leader.', 'error');
            return;
        }
        if (members.find(m => m.email?.toLowerCase() === trimmedEmail)) {
            showToast('This member is already added to your team list.', 'error');
            return;
        }

        setLoading(true);
        try {
            const res = await registrationMemberVerifyInitiate({ eventId, memberEmail: trimmedEmail });
            setMemberName(res.data?.memberName || trimmedEmail);
            setPendingMemberEmail(trimmedEmail);
            setMemberProfile(res.data?.memberProfile || null);
            setStep('otp');
        } catch (err) {
            if (err.message && err.message.toLowerCase().includes('already registered')) {
                showToast('You are already registered in this event.', 'error');
                setError(err.message);
            } else {
                setError(err.message || 'Failed to generate code');
            }
        }
        finally { setLoading(false); }
    };

    const handleVerifyOTP = async () => {
        setError('');
        if (!otp.trim() || otp.length !== 6) { setError('Enter 6-digit code'); return; }
        setLoading(true);
        try {
            const res = await registrationMemberVerifyConfirm({ eventId, memberEmail: memberEmail.trim().toLowerCase(), otp: otp.trim() });
            const verifiedMember = res.data.member;

            // Check if already in local members array
            if (members.find(m => m._id === verifiedMember._id)) {
                setError('Member is already added to this team');
                return;
            }

            setMembers(prev => [...prev, verifiedMember]);
            setMemberEmail('');
            setOtp('');
            setMemberName('');
            setPendingMemberEmail('');
            setMemberProfile(null);
            setStep('email');
        } catch (err) { setError(err.message || 'Verification failed'); }
        finally { setLoading(false); }
    };

    const handleRemoveMember = (idToRemove) => {
        setMembers(prev => prev.filter(m => m._id !== idToRemove));
    };

    // Total = Leader (1) + added members
    const currentTotal = 1 + members.length;
    const canAddMore = currentTotal < teamSizeMax;
    const meetsMinimum = currentTotal >= teamSizeMin;

    return (
        <div className="space-y-4 bg-stone-950/40 border border-amber-900/20 p-4 sm:p-6 rounded-xl mt-6 overflow-hidden">
            <div className="flex items-center justify-between mb-2 border-b border-amber-900/10 pb-4">
                <div>
                    <h3 className="font-cinzel text-lg text-amber-200 flex items-center gap-2"><Users size={18} className="text-amber-500" /> Team Formation</h3>
                    <p className="text-amber-100/50 text-xs font-mono mt-1">{eventTitle} | {currentTotal}/{teamSizeMax} Members (including you) | Min {teamSizeMin}</p>
                    <p className="text-[10px] text-amber-200/40 uppercase tracking-widest mt-2">All members must verify their identity before proceeding.</p>
                </div>
            </div>

            {/* Current Members List */}
            <div className="space-y-3 mb-4">
                {/* Always show leader */}
                <div className="flex items-center gap-3 px-4 py-3 bg-amber-900/20 border border-amber-700/30 rounded-lg text-sm relative overflow-hidden shadow-inner">
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500"></div>
                    <ShieldCheck size={16} className="text-amber-400 shrink-0" />
                    <div className="flex-1 min-w-0">
                        <span className="text-amber-50 text-sm font-medium block leading-tight">{currentUser?.name} <span className="text-amber-400/50 ml-1 text-[11px] font-mono">(You)</span></span>
                        <span className="text-amber-100/50 text-[11px] truncate block mt-0.5">
                            {currentUser?.email} {currentUser?.phone ? `| ${currentUser.phone}` : ''} {currentUser?.gender ? `| ${currentUser.gender}` : ''}
                        </span>
                        <span className="text-amber-100/50 text-[11px] truncate block mt-0.5">
                            {currentUser?.college ? currentUser.college : ''} {currentUser?.branch ? `| ${currentUser.branch}` : ''} {currentUser?.year ? `| ${currentUser.year}` : ''}
                        </span>
                    </div>
                    <span className="text-amber-200 text-[10px] font-mono tracking-widest uppercase border border-amber-500/30 bg-amber-950/50 px-2 py-1 rounded">Leader</span>
                </div>

                {members.map((m, i) => (
                    <div key={m._id || i} className="flex items-center gap-3 px-4 py-3 bg-black/40 border border-amber-900/20 rounded-lg text-sm group transition-all hover:border-amber-700/40 hover:bg-stone-900/40">
                        <User size={16} className="text-amber-600 shrink-0" />
                        <div className="flex-1 min-w-0">
                            <span className="text-amber-100 text-sm font-medium block leading-tight">{m.name}</span>
                            <span className="text-amber-100/40 text-[11px] truncate block mt-0.5">
                                {m.email} {m.phone ? `| ${m.phone}` : ''} {m.gender ? `| ${m.gender}` : ''}
                            </span>
                            <span className="text-amber-100/40 text-[11px] truncate block mt-0.5">
                                {m.college ? m.college : ''} {m.branch ? `| ${m.branch}` : ''} {m.year ? `| ${m.year}` : ''}
                            </span>
                        </div>
                        <button onClick={(e) => { e.preventDefault(); handleRemoveMember(m._id); }} className="text-red-400/50 hover:text-red-400 p-2 opacity-0 group-hover:opacity-100 transition-opacity rounded hover:bg-red-950/30">
                            <X size={16} />
                        </button>
                    </div>
                ))}
            </div>

            {/* Minimum Requirement Warning */}
            {!meetsMinimum && (
                <div className="text-amber-400 text-xs flex items-center gap-2 bg-amber-950/40 border border-amber-900/50 px-4 py-3 rounded-lg shadow-inner">
                    <AlertCircle size={14} className="text-amber-500" /> You must add at least {teamSizeMin - currentTotal} more member{teamSizeMin - currentTotal > 1 ? 's' : ''} to reach the minimum size.
                </div>
            )}

            {/* Add member section */}
            {canAddMore && step === 'email' && (
                <div className="space-y-3 mt-6 pt-6 border-t border-amber-900/20">
                    <label className="text-xs tracking-widest uppercase font-mono text-amber-200/60 font-medium">Add Team Member</label>
                    <div className="flex items-center gap-3">
                        <div className="relative flex-1">
                            <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-500/40" />
                            <input type="email" value={memberEmail} onChange={e => { setMemberEmail(e.target.value); setError(''); }}
                                placeholder="Enter member's registered email"
                                className="w-full pl-11 pr-4 py-3 bg-black/60 border border-amber-900/40 rounded text-amber-100 placeholder-amber-100/20 text-sm focus:border-amber-500/60 focus:outline-none focus:ring-1 focus:ring-amber-500/20 shadow-inner" />
                        </div>
                        <button onClick={(e) => { e.preventDefault(); handleInitiate(); }} disabled={loading}
                            className="px-5 py-3 rounded bg-amber-600/20 border border-amber-500/30 hover:bg-amber-500/30 text-amber-300 text-[10px] sm:text-xs font-bold font-oxanium tracking-wider uppercase disabled:opacity-50 shrink-0 flex items-center gap-2 transition-all">
                            {loading ? <Loader2 size={16} className="animate-spin" /> : 'Verify User'}
                        </button>
                    </div>
                    <p className="text-[10px] text-amber-100/30 mt-2">Enter your team members' registered IDs or email addresses. Each member will receive an OTP for verification.</p>
                </div>
            )}

            {canAddMore && step === 'otp' && (
                <div className="space-y-4 mt-6 pt-6 border-t border-amber-900/20 bg-stone-900/50 p-5 rounded-xl border border-amber-700/30 shadow-inner">
                    <div>
                        <p className="text-amber-300 text-sm font-bold flex items-center gap-2 mb-1"><ShieldCheck size={16} /> Verification Required</p>
                        <p className="text-amber-100/60 text-xs leading-relaxed pr-4">An OTP has been sent to the participant's registered email. Please ask your teammate to check their email and share the OTP with you.</p>
                    </div>

                    {/* Member preview card — name/email only, full details shown after OTP confirmed */}
                    <div className="flex items-center gap-3 px-4 py-3 bg-black/50 border border-amber-800/30 rounded-lg mt-3">
                        <div className="w-9 h-9 rounded-full bg-amber-900/40 border border-amber-700/40 flex items-center justify-center shrink-0">
                            <span className="text-amber-300 font-cinzel font-bold text-sm">
                                {memberName?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?'}
                            </span>
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-amber-100 text-sm font-semibold leading-tight">{memberName}</p>
                            <p className="text-amber-100/50 text-[11px] font-mono mt-0.5 truncate">{pendingMemberEmail}</p>
                        </div>
                        <span className="text-[10px] font-mono text-amber-400/60 uppercase tracking-widest border border-amber-700/30 px-2 py-1 rounded bg-amber-950/40 shrink-0">Awaiting OTP</span>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 pt-2">
                        <input type="text" value={otp} onChange={e => { setOtp(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
                            placeholder="Enter 6-digit OTP" maxLength={6}
                            className="flex-1 px-4 py-3 bg-black/80 border border-amber-700/50 rounded flex items-center justify-center text-amber-100 text-center tracking-[0.3em] sm:tracking-[0.5em] text-base sm:text-lg focus:border-amber-500 focus:outline-none font-mono placeholder-amber-900/30 shadow-inner w-full" />
                        <button onClick={(e) => { e.preventDefault(); handleVerifyOTP(); }} disabled={loading || otp.length !== 6}
                            className="w-full sm:w-auto px-8 py-3 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold font-oxanium tracking-widest uppercase disabled:opacity-50 shrink-0 flex items-center justify-center shadow-[0_4px_20px_rgba(245,158,11,0.3)] transition-all">
                            {loading ? <Loader2 size={16} className="animate-spin" /> : 'Confirm'}
                        </button>
                    </div>
                    <div className="flex justify-end pt-2">
                        <button onClick={(e) => { e.preventDefault(); setStep('email'); setOtp(''); setError(''); setPendingMemberEmail(''); setMemberName(''); setMemberProfile(null); }} className="text-red-400/60 hover:text-red-300 text-xs font-medium uppercase tracking-widest">
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {error && (
                <div className="text-red-400 text-xs flex items-center gap-2 mt-4 bg-red-950/30 px-4 py-3 rounded-lg border border-red-900/30 shadow-inner">
                    <AlertCircle size={16} /> {error}
                </div>
            )}
        </div>
    );
}

export default function CheckoutPage({
    cart, clearCart, removeFromCart, onBack, onNavigate, currentUser, setCurrentUser,
    onProfile, showToast, refreshRegistrations,
    formData, setFormData, acceptedTnC, setAcceptedTnC,
    acceptedNoRefund, setAcceptedNoRefund
}) {
    const [eventFields, setEventFields] = useState({}); // { [eventId]: [fields] }
    const [referralCode, setReferralCode] = useState('');
    const [serverValidatedTotal, setServerValidatedTotal] = useState(null);
    const [isVerifyingPricing, setIsVerifyingPricing] = useState(false);
    const [activeTermsEvent, setActiveTermsEvent] = useState(null);
    const [tncAttemptedSubmit, setTncAttemptedSubmit] = useState(false);
    const [showPaymentMethodsModal, setShowPaymentMethodsModal] = useState(false);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(null);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null); // Array of errors

    const [submitted, setSubmitted] = useState(false);
    const [spotsData, setSpotsData] = useState({});

    // Payment UI state
    const [paymentData, setPaymentData] = useState(null);
    const [isPaying, setIsPaying] = useState(false);
    const [isVerifying, setIsVerifying] = useState(false);
    const [submittedData, setSubmittedData] = useState(null);
    const [cartSnapshot, setCartSnapshot] = useState([]);
    const [showLogs, setShowLogs] = useState(false);

    const PENDING_RAZORPAY_ORDER_KEY = 'lakshya_pending_rzp_orderMongoId';

    // If the user refreshes/closes the page mid-checkout, reconcile UI from backend state.
    useEffect(() => {
        if (submitted) return;
        if (!currentUser) return;

        const pendingOrderMongoId = localStorage.getItem(PENDING_RAZORPAY_ORDER_KEY);
        if (!pendingOrderMongoId) return;

        let cancelled = false;
        const poll = async () => {
            if (cancelled) return;
            try {
                const res = await paymentGetStatus(pendingOrderMongoId);
                const status = res?.data?.dbStatus?.toLowerCase() || res?.data?.order?.status;

                if (status === 'success') {
                    if (refreshRegistrations) await refreshRegistrations();
                    setSubmittedData(res.data);
                    setCartSnapshot([...cart]);
                    clearCart();
                    setSubmitted(true);
                    setPaymentData(null);
                    localStorage.removeItem(PENDING_RAZORPAY_ORDER_KEY);
                    return;
                }

                if (status === 'failed' || status === 'cancelled') {
                    showToast(
                        status === 'failed' ? 'Payment failed. Please try again.' : 'Payment was cancelled.',
                        'error'
                    );
                    setIsPaying(false);
                    setPaymentData(null);
                    localStorage.removeItem(PENDING_RAZORPAY_ORDER_KEY);
                    return;
                }
            } catch {
                // Ignore transient errors; we'll poll again.
            }
        };

        // Poll for a short window until Razorpay verification/webhook completes.
        poll();
        const iv = setInterval(poll, 2500);
        return () => {
            cancelled = true;
            clearInterval(iv);
        };
    }, [submitted, currentUser, clearCart, refreshRegistrations, showToast]);

    // Profile Details State
    const hasMissingProfileFields = !currentUser?.phone || !currentUser?.college || !currentUser?.branch || !currentUser?.year || !currentUser?.gender;
    const [localProfile, setLocalProfile] = useState({
        phone: currentUser?.phone || '',
        college: currentUser?.college || '',
        branch: currentUser?.branch || '',
        year: currentUser?.year || '',
        gender: currentUser?.gender || ''
    });
    const [isSavingProfile, setIsSavingProfile] = useState(false);
    const [profileSaved, setProfileSaved] = useState(!hasMissingProfileFields);

    // ── Sync local profile when currentUser loads ───────────────────
    useEffect(() => {
        if (currentUser) {
            setLocalProfile({
                phone: currentUser.phone || '',
                college: currentUser.college || '',
                branch: currentUser.branch || '',
                year: currentUser.year || '',
                gender: currentUser.gender || ''
            });
            setProfileSaved(!(!currentUser.phone || !currentUser.college || !currentUser.branch || !currentUser.year || !currentUser.gender));
        }
    }, [currentUser]);

    const containerRef = useRef(null);

    // Initialize fetch custom fields
    useEffect(() => {
        if (!cart || cart.length === 0) return;

        const fetchFields = async () => {
            const fieldsObj = {};
            for (const item of cart) {
                const eid = item.eventId;
                try {
                    const res = await eventsGetFields(item.event.slug);
                    fieldsObj[eid] = res.data.fields || [];
                } catch {
                    fieldsObj[eid] = [];
                }
            }
            setEventFields(fieldsObj);
        };

        fetchFields();

        if (containerRef.current) {
            gsap.fromTo(containerRef.current, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5 });
        }
    }, [cart]);

    // Poll spots every 45s
    useEffect(() => {
        if (cart.length === 0) return;

        const fetchSpots = async () => {
            const newSpots = { ...spotsData };
            let changed = false;
            for (const item of cart) {
                // To save requests, don't poll if we already know it's full (unless user wants to refresh)
                if (newSpots[item.event.slug]?.spotsLeft === 0) continue;

                try {
                    const res = await eventsGetSpots(item.event.slug);
                    if (JSON.stringify(newSpots[item.event.slug]) !== JSON.stringify(res.data)) {
                        newSpots[item.event.slug] = res.data;
                        changed = true;
                    }
                } catch (err) {
                    console.error('Failed to fetch spots for:', item.event.slug, err);
                }
            }
            if (changed) setSpotsData(newSpots);
        };

        const timer = setInterval(fetchSpots, 45000); // Poll every 45s
        fetchSpots();

        return () => clearInterval(timer);
    }, [cart]);

    // Track real-time pricing from server
    useEffect(() => {
        if (!cart || cart.length === 0) return;

        const timeoutId = setTimeout(async () => {
            setIsVerifyingPricing(true);
            const itemsPayload = cart.map(item => {
                const ev = item.event;
                const partConfig = ev.participationConfig;
                const isTeam = partConfig?.mode === 'team' || partConfig?.mode === 'both' || ev.eventType === 'team';
                const fd = formData[item.eventId] || {};
                const memberCount = isTeam ? 1 + (fd.members?.length || 0) : 1;
                return {
                    eventId: item.eventId,
                    teamName: fd.teamName || null,
                    extraFields: fd.data || {},
                    members: fd.members ? fd.members.map(m => m._id) : [],
                    registrationMode: isTeam ? 'team' : 'individual',
                    memberCount
                };
            });

            try {
                const res = await checkoutValidateCart({ items: itemsPayload, referralCode: referralCode.trim() || null });
                setServerValidatedTotal(res.data.grandTotal);
            } catch (err) {
                setServerValidatedTotal(null); // fallback to frontend calc on error
            } finally {
                setIsVerifyingPricing(false);
            }
        }, 500);

        return () => clearTimeout(timeoutId);
    }, [cart, formData, referralCode]);

    /**
     * Load the Razorpay checkout script dynamically, then open the payment modal.
     * Called after preparePayment returns a razorpayOrderId.
     */
    const openRazorpayCheckout = (data) => {
        console.log('[Audit] Checkout Opened — order_id:', data.razorpayOrderId);
        if (data?.orderMongoId) {
            localStorage.setItem(PENDING_RAZORPAY_ORDER_KEY, data.orderMongoId);
        }
        setIsPaying(true);

        const loadScript = () => new Promise((resolve) => {
            if (window.Razorpay) { resolve(true); return; }
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });

        loadScript().then((loaded) => {
            if (!loaded) {
                showToast('Failed to load Razorpay. Please check your connection.', 'error');
                setIsPaying(false);
                return;
            }

            // ── Hosted Redirection (Full Page transition) ───────────────────
            // Instead of opening a modal, we create a hidden form and POST to Razorpay.
            // This takes the user away from your site to the secure HDFC/Razorpay page.
            const form = document.createElement('form');
            form.method = 'POST';
            form.action = 'https://api.razorpay.com/v1/checkout/embedded';

            const fields = {
                key_id: data.razorpayKeyId,
                order_id: data.razorpayOrderId,
                amount: data.grandTotal * 100, // paise
                currency: data.currency || 'INR',
                name: 'Lakshya 2.0',
                description: `Registration for ${cart.length} event${cart.length !== 1 ? 's' : ''}`,
                image: 'https://l-ldce.vercel.app/razorpay-icon.png', // Fallback for hosted checkout branding
                callback_url: data.razorpayCallbackUrl,
                cancel_url: window.location.href, // return here if they cancel
                redirect: 'true',
                'prefill[name]': currentUser?.name || '',
                'prefill[email]': currentUser?.email || '',
                'prefill[contact]': currentUser?.phone || '',
                'theme[color]': '#D97706',
            };

            Object.entries(fields).forEach(([name, value]) => {
                const input = document.createElement('input');
                input.type = 'hidden';
                input.name = name;
                input.value = value;
                form.appendChild(input);
            });

            console.log('[Audit] Form POST Redirection — triggering full page navigation to Razorpay');
            document.body.appendChild(form);
            form.submit();
            // User is now navigated away — success handled by bakcend callback redirect.
        });
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        if (!localProfile.phone || !localProfile.college || !localProfile.branch || !localProfile.year || !localProfile.gender) {
            showToast('Please fill in all profile fields', 'error');
            return;
        }
        setIsSavingProfile(true);
        try {
            const res = await profileUpdate(localProfile);
            if (setCurrentUser && res.data?.user) {
                setCurrentUser(res.data.user);
            }
            setProfileSaved(true);
            showToast('Profile updated successfully in the database!', 'success');
        } catch (err) {
            showToast(err.message || 'Failed to update profile', 'error');
        } finally {
            setIsSavingProfile(false);
        }
    };

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();
        setError(null);
        setTncAttemptedSubmit(true);

        // Validation for T&C
        const unaccepted = cart.filter(item => !acceptedTnC[item.eventId]);
        if (unaccepted.length > 0) {
            setError([{ error: "Please accept all Terms & Conditions before continuing." }]);
            showToast("Please accept all Terms & Conditions before continuing.", "error");
            return;
        }

        const cartNeedsNoRefund = cart.some((item) => requiresNoRefundAck(item.event));
        if (cartNeedsNoRefund && !acceptedNoRefund) {
            setError([{ error: 'Please acknowledge the no-refund policy for applicable events before continuing.' }]);
            showToast('Please acknowledge the no-refund policy before continuing.', 'error');
            return;
        }

        // Show payment methods modal if not already selected
        if (!selectedPaymentMethod) {
            setShowPaymentMethodsModal(true);
            return;
        }

        setIsSubmitting(true);

        const itemsPayload = cart.map(item => {
            const ev = item.event;
            const partConfig = ev.participationConfig;
            const isTeam = partConfig?.mode === 'team' || partConfig?.mode === 'both' || ev.eventType === 'team';
            const fd = formData[item.eventId] || {};
            const memberCount = isTeam ? 1 + (fd.members?.length || 0) : 1;

            return {
                eventId: item.eventId,
                teamName: fd.teamName || null,
                extraFields: fd.data || {},
                members: fd.members ? fd.members.map(m => m._id) : [],
                registrationMode: isTeam ? 'team' : 'individual',
                memberCount
            };
        });

        try {
            const res = await checkoutPreparePayment({ items: itemsPayload, referralCode: referralCode.trim() || null });

            // Security: Unlock this receipt for viewing in this specific tab session
            if (res.data?.orderId) {
                sessionStorage.setItem(`lk_receipt_unlock_${res.data.orderId}`, 'true');
            }

            if (res.data?.isFreeOrder) {
                // Free order fulfilled immediately on backend
                if (refreshRegistrations) await refreshRegistrations();
                setSubmittedData(res.data);
                setCartSnapshot([...cart]);
                clearCart();
                setSubmitted(true);
            } else {
                // Paid order — store data and open Razorpay modal
                setPaymentData(res.data);
                openRazorpayCheckout(res.data);
            }
        } catch (err) {
            // Detailed errors from backend mapping err.errors not err.details
            if (err.errors && Array.isArray(err.errors)) {
                setError(err.errors);
            } else {
                setError([{ error: err.message || 'Checkout failed' }]);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    // Rendering Success State
    if (submitted) {
        const receiptPaymentId = submittedData?.verificationLogs?.paymentId || submittedData?.paymentId || null;
        const receiptOrderId = submittedData?.orderId || null;
        const receiptTimestamp = submittedData?.verificationLogs?.timestamp
            ? new Date(submittedData.verificationLogs.timestamp)
            : new Date();
        const receiptAmountRaw = submittedData?.amount;
        // Compute snapshot total from cartSnapshot so we don't reference totalFee (declared later)
        const snapshotTotal = cartSnapshot.reduce((sum, item) => {
            const ev = item.event;
            const partConfig = ev.participationConfig;
            const isTeam = partConfig?.mode === 'team' || partConfig?.mode === 'both' || ev.eventType === 'team';
            const fd = formData[item.eventId] || {};
            const memberCount = isTeam ? 1 + (fd.members?.length || 0) : 1;
            return sum + calculatePrice(ev.pricingConfig, memberCount, isTeam ? 'team' : 'individual').amount;
        }, 0);
        // amount from verify endpoint is already in rupees (grandTotal); only divide if > typical rupee range
        const receiptAmount = receiptAmountRaw
            ? (receiptAmountRaw > 10000 ? (receiptAmountRaw / 100).toFixed(0) : receiptAmountRaw)
            : snapshotTotal;

        const handlePrint = () => window.print();

        return (
            <div className="min-h-screen bg-[#050810] py-12 px-4 sm:px-6 flex justify-center items-start overflow-y-auto w-full">
                <div className="w-full max-w-3xl mt-10 animate-fadeIn space-y-6">

                    {/* ═══ HEADER ════════════════════════════════════════════ */}
                    <div className="border border-green-900/50 bg-green-950/20 rounded-t-xl p-6 text-center shadow-lg relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent" />
                        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(34,197,94,0.04)_0%,transparent_70%)]" />
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-900/30 border border-green-500/40 mb-4 shadow-[0_0_30px_rgba(34,197,94,0.2)] relative">
                            <CheckCircle size={32} className="text-green-400" />
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-cinzel font-bold text-white tracking-wider mb-1">Registration Complete!</h2>
                        <p className="text-green-400/60 font-mono text-[11px] tracking-widest uppercase mt-1">Lakshya 2026 · Payment Successful</p>
                    </div>

                    {/* ═══ RECEIPT CARD ══════════════════════════════════════ */}
                    <div className="bg-stone-950/70 border border-amber-900/30 rounded-xl backdrop-blur-md shadow-2xl overflow-hidden" style={{ borderLeft: '4px solid #D97706', borderRight: '1px solid rgba(217,119,6,0.15)' }}>

                        {/* ── PAYMENT SUMMARY ── */}
                        <div className="p-6 sm:p-8 border-b border-amber-900/20">
                            <h3 className="text-[10px] tracking-[0.25em] uppercase font-bold text-amber-500/70 mb-4 flex items-center gap-2">
                                <Clock size={12} className="text-amber-500" /> Payment Summary
                            </h3>
                            <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 font-mono text-xs sm:text-sm">
                                <span className="text-amber-100/40 whitespace-nowrap">Order ID</span>
                                <span className="text-amber-50 font-sans sm:text-right break-all">{receiptOrderId || 'N/A'}</span>

                                <span className="text-amber-100/40 whitespace-nowrap">Transaction ID</span>
                                <span className="text-amber-50 font-sans sm:text-right break-all">{receiptPaymentId || <span className="text-amber-100/30 italic">N/A (free order)</span>}</span>

                                <span className="text-amber-100/40 whitespace-nowrap">Amount Paid</span>
                                <span className="text-amber-300 font-bold font-sans sm:text-right text-lg">₹{receiptAmount}</span>

                                <span className="text-amber-100/40 whitespace-nowrap">Status</span>
                                <span className="text-green-400 font-bold sm:text-right">SUCCESSFUL</span>

                                <span className="text-amber-100/40 whitespace-nowrap">Date & Time</span>
                                <span className="text-amber-50/70 font-sans sm:text-right">
                                    {receiptTimestamp.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'long', timeStyle: 'medium' })}
                                </span>
                            </div>
                        </div>

                        {/* ── EVENTS REGISTERED ── */}
                        <div className="p-6 sm:p-8 border-b border-amber-900/20">
                            <h3 className="text-[10px] tracking-[0.25em] uppercase font-bold text-amber-500/70 mb-4 flex items-center gap-2">
                                <Calendar size={12} className="text-amber-500" /> Events Registered
                            </h3>
                            <ul className="space-y-1 font-mono text-sm">
                                {cartSnapshot.map((item, idx) => {
                                    const eid = item.eventId;
                                    const ev = item.event;
                                    const partConfig = ev.participationConfig;
                                    const isTeam = partConfig?.mode === 'team' || partConfig?.mode === 'both' || ev.eventType === 'team';
                                    const fd = formData[eid] || {};
                                    const memberCount = isTeam ? 1 + (fd.members?.length || 0) : 1;
                                    const price = calculatePrice(ev.pricingConfig, memberCount, isTeam ? 'team' : 'individual').amount;
                                    return (
                                        <li key={idx} className="flex justify-between items-center py-2.5 border-b border-white/5 last:border-0 hover:bg-white/5 px-2 rounded -mx-2 transition-colors">
                                            <span className="text-amber-50">• {ev.title}{isTeam ? <span className="text-amber-400/50 text-[10px] ml-2 font-mono">(team ×{memberCount})</span> : null}</span>
                                            <span className="text-amber-400 font-bold">₹{price}</span>
                                        </li>
                                    );
                                })}
                                <li className="flex justify-between items-center pt-3 px-2 -mx-2">
                                    <span className="text-amber-200/60 text-xs uppercase tracking-widest font-bold">Total</span>
                                    <span className="text-amber-300 font-bold font-mono">₹{receiptAmount}</span>
                                </li>
                            </ul>
                        </div>
                    </div>

                    {/* ═══ ACTIONS ═══════════════════════════════════════════ */}
                    <div className="flex flex-col sm:flex-row gap-3 pt-2">
                        <button
                            onClick={onProfile}
                            className="flex-1 py-4 font-cinzel tracking-widest uppercase border border-amber-500/40 text-amber-300 rounded-lg hover:bg-amber-900/20 hover:border-amber-500/60 transition-all font-bold text-sm bg-black/40"
                        >
                            [ View Tickets In Profile ]
                        </button>
                    </div>

                    <div className="pt-8 pb-12">
                        <p className="text-center text-amber-100/20 font-sans text-[10px] tracking-[0.2em] uppercase">
                            Lakshya 2026 · LDCE Techfest · Official Registration Receipt
                        </p>
                    </div>
                </div>
            </div>
        );
    }



    if (!cart || cart.length === 0) {
        return (
            <div className="min-h-screen bg-[#050810] flex items-center justify-center p-6 text-center">
                <div>
                    <ShoppingCart size={48} className="text-blue-500/20 mx-auto mb-4" />
                    <h2 className="text-xl font-cinzel text-blue-100">Cart is Empty</h2>
                    <p className="text-blue-200/50 mt-2 mb-6 text-sm">You haven't added any events for registration.</p>
                    <button onClick={onBack} className="px-6 py-2 border border-blue-800/50 rounded text-blue-300 hover:bg-blue-900/20">Go Back</button>
                </div>
            </div>
        );
    }

    const cartRequiresNoRefundAck = cart.some((item) => requiresNoRefundAck(item.event));

    const totalFee = cart.reduce((sum, item) => {
        const eid = item.eventId;
        const ev = item.event;
        const partConfig = ev.participationConfig;
        const isTeam = partConfig?.mode === 'team' || partConfig?.mode === 'both' || ev.eventType === 'team';
        const fd = formData[eid] || {};
        const memberCount = isTeam ? 1 + (fd.members?.length || 0) : 1;
        const clientPrice = calculatePrice(ev.pricingConfig, memberCount, isTeam ? 'team' : 'individual');
        return sum + clientPrice.amount;
    }, 0);

    const displayTotal = serverValidatedTotal !== null ? serverValidatedTotal : totalFee;

    const handleFieldChange = (eventId, fieldName, value) => {
        setFormData(prev => {
            const current = prev[eventId] || { teamName: '', data: {}, members: [] };
            return {
                ...prev,
                [eventId]: {
                    ...current,
                    data: {
                        ...(current.data || {}),
                        [fieldName]: value
                    }
                }
            };
        });
    };

    const handleTeamNameChange = (eventId, value) => {
        setFormData(prev => {
            const current = prev[eventId] || { teamName: '', data: {}, members: [] };
            return {
                ...prev,
                [eventId]: {
                    ...current,
                    teamName: value
                }
            };
        });
    };

    const handleMembersChange = (eventId, newMembers) => {
        setFormData(prev => {
            const current = prev[eventId] || { teamName: '', data: {}, members: [] };
            const updatedMembers = typeof newMembers === 'function' ? newMembers(current.members || []) : newMembers;
            return {
                ...prev,
                [eventId]: {
                    ...current,
                    members: updatedMembers
                }
            };
        });
    };

    const allTermsAccepted = cart.every(item => acceptedTnC[item.eventId]);

    const allRequirementsMet = cart.every(item => {
        if (!profileSaved) return false;

        const ev = item.event;
        const partConfig = ev.participationConfig;
        const isTeam = partConfig?.mode === 'team' || partConfig?.mode === 'both' || ev.eventType === 'team';
        const fd = formData[item.eventId] || {};

        if (isTeam) {
            const minMembers = partConfig?.minMembers || ev.teamSizeMin || 2;
            const currentTotal = 1 + (fd.members?.length || 0);
            if (currentTotal < minMembers) return false;
            if (!fd.teamName || fd.teamName.trim() === '') return false;
        }

        const fields = eventFields[item.eventId] || [];
        for (const field of fields) {
            if (field.required) {
                const val = fd.data?.[field.name];
                if (val === undefined || val === null || val === '' || val === false) return false;
            }
        }

        return true;
    });

    const canSubmitPayment = allTermsAccepted && allRequirementsMet && (!cartRequiresNoRefundAck || acceptedNoRefund);

    return (
        <div className="fixed inset-0 bg-[#050810] z-[60] overflow-y-auto overflow-x-hidden flex justify-center items-start pt-safe pb-32 pb-safe scrollbar-none">
            {/* ═══ HEADER ════════════════════════════════════════════ */}
            <header className="fixed top-0 left-0 right-0 z-[100] bg-[#050810]/80 backdrop-blur-lg border-b border-amber-900/20 px-4 sm:px-8 h-20 flex items-center justify-between shadow-2xl">
                <div className="flex items-center gap-6">
                    <button onClick={onBack} className="group p-2.5 rounded-full hover:bg-white/5 text-amber-500/60 hover:text-amber-400 transition-all border border-transparent hover:border-amber-900/30">
                        <ArrowLeft size={22} className="group-hover:-translate-x-1 transition-transform" />
                    </button>
                    <div className="flex flex-col">
                        <span className="font-cinzel text-lg font-bold text-amber-100 tracking-wider">Checkout</span>
                        <span className="text-[10px] font-mono text-amber-500/40 uppercase tracking-widest">{cart.length} item{cart.length !== 1 ? 's' : ''} in cart</span>
                    </div>
                </div>

                <div className="hidden sm:flex items-center gap-4">
                    <button
                        onClick={() => { onBack(); onNavigate(0); }} // Navigate to home
                        className="px-4 py-2 text-[10px] font-oxanium tracking-widest uppercase text-amber-500/60 hover:text-amber-400 transition-colors border border-amber-900/30 rounded"
                    >
                        Return to Arena
                    </button>
                    <div className="h-8 w-px bg-amber-900/20 mx-2" />
                    <button
                        onClick={onProfile}
                        className="flex items-center gap-2 p-2 rounded-lg text-amber-100/80 hover:text-amber-100 transition-colors"
                    >
                        <User size={18} className="text-amber-500" />
                        <span className="text-xs font-mono">{currentUser?.name?.split(' ')[0]}</span>
                    </button>
                </div>
            </header>

            {/* ── Razorpay loading overlay: script loading / modal opening ── */}
            {isPaying && !isVerifying && (
                <div className="fixed inset-0 bg-black/80 z-[70] flex items-center justify-center backdrop-blur-sm">
                    <div className="text-center px-8">
                        <Loader2 size={56} className="animate-spin text-amber-400 mx-auto mb-5" />
                        <h2 className="text-xl font-cinzel text-amber-300 mb-2">Opening Secure Checkout</h2>
                        <p className="text-amber-200/50 font-mono text-xs tracking-widest uppercase mb-5">Please do not close this window</p>
                        <div className="w-24 h-1 bg-amber-900/40 rounded-full mx-auto overflow-hidden">
                            <div className="h-full bg-amber-500 rounded-full animate-[pulse_1s_ease-in-out_infinite]" style={{ width: '60%' }} />
                        </div>
                    </div>
                </div>
            )}

            {/* ── Verification overlay: HMAC check + DB update in progress ── */}
            {isVerifying && (
                <div className="fixed inset-0 bg-black/95 z-[75] flex items-center justify-center backdrop-blur-md">
                    <div className="text-center px-8 max-w-sm">
                        <div className="relative inline-flex mb-6">
                            <Loader2 size={72} className="animate-spin text-amber-500" />
                            <ShieldCheck size={28} className="absolute inset-0 m-auto text-amber-300" />
                        </div>
                        <h2 className="text-2xl font-cinzel text-amber-400 mb-2">Verifying Payment</h2>
                        <p className="text-amber-200/50 font-mono text-xs tracking-widest uppercase mb-1">Checking signature &amp; updating records</p>
                        <p className="text-amber-100/30 font-mono text-[10px] tracking-widest uppercase mb-5">Please do not close this window</p>
                        <div className="w-24 h-1 bg-amber-900/40 rounded-full mx-auto overflow-hidden">
                            <div className="h-full bg-amber-400 rounded-full animate-[pulse_0.8s_ease-in-out_infinite]" style={{ width: '80%' }} />
                        </div>
                    </div>
                </div>
            )}

            <div ref={containerRef} className="w-full max-w-4xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20 relative">



                <div className="mb-8 border-b border-amber-900/30 pb-6 mt-4 sm:mt-0">
                    <h1 className="text-3xl sm:text-4xl font-cinzel font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-yellow-500 mb-2 drop-shadow-sm">Registration Checkout</h1>
                    <p className="text-amber-100/50 font-mono text-sm tracking-wider uppercase mb-2">Complete registration for {cart.length} event{cart.length !== 1 ? 's' : ''}</p>
                    <p className="text-xs text-amber-200/40 font-light italic">Review your selected events before proceeding to registration.</p>
                </div>

                {error && (
                    <div className="mb-8 p-5 bg-red-950/30 border border-red-800/40 rounded-xl space-y-2 shadow-lg">
                        <div className="flex items-center gap-2 text-red-400 font-bold mb-2">
                            <AlertCircle size={18} /> Error during registration
                        </div>
                        <ul className="list-disc pl-6 text-red-300/80 text-sm space-y-1">
                            {error.map((err, i) => (
                                <li key={i}>
                                    {err.title ? <span className="text-white">[{err.title}] </span> : ''}
                                    {err.error || (err.errors && err.errors.join(', '))}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-10">

                    {/* Participant Details */}
                    <section className="bg-stone-950/60 border border-amber-900/30 rounded-2xl p-6 sm:p-8 backdrop-blur-md relative overflow-hidden shadow-xl">
                        <div className="absolute top-0 left-0 w-1 bg-gradient-to-b from-amber-400 to-amber-700 h-full" />
                        <h2 className="text-xl font-cinzel text-amber-100 mb-2 flex items-center gap-3">
                            <User className="text-amber-400" size={24} /> Participant Details
                        </h2>
                        <p className="text-xs text-amber-100/40 mb-6 pl-9">
                            {!profileSaved
                                ? 'Your profile is incomplete. Please fill in the missing details accurately, these will be used for your tickets and certificates.'
                                : 'Please verify your details below. These will be used for event registration and ticket generation.'}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <div className="space-y-1">
                                <label className="text-[10px] uppercase font-mono tracking-widest text-amber-300/50 flex items-center gap-2"><User size={12} /> Full Name</label>
                                <div className="text-amber-50 bg-black/40 border border-amber-900/20 rounded px-4 py-3 text-sm font-medium">{currentUser?.name}</div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] uppercase font-mono tracking-widest text-amber-300/50 flex items-center gap-2"><Mail size={12} /> Email Address</label>
                                <div className="text-amber-50 bg-black/40 border border-amber-900/20 rounded px-4 py-3 text-sm font-medium">{currentUser?.email}</div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] uppercase font-mono tracking-widest text-amber-300/50 flex items-center gap-2"><Phone size={12} /> Phone</label>
                                {!currentUser?.phone && !profileSaved ? (
                                    <input type="tel" value={localProfile.phone} onChange={e => setLocalProfile({ ...localProfile, phone: e.target.value })} placeholder="Required *" required
                                        className="w-full px-4 py-2 bg-black/60 border border-amber-900/50 rounded text-amber-100 placeholder-amber-100/30 focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 text-sm" />
                                ) : (
                                    <div className="text-amber-50 bg-black/40 border border-amber-900/20 rounded px-4 py-3 text-sm font-medium">{localProfile.phone || '-'}</div>
                                )}
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] uppercase font-mono tracking-widest text-amber-300/50 flex items-center gap-2"><User size={12} /> Gender</label>
                                {!currentUser?.gender && !profileSaved ? (
                                    <select value={localProfile.gender} onChange={e => setLocalProfile({ ...localProfile, gender: e.target.value })} required
                                        className="w-full px-4 py-2 bg-black/60 border border-amber-900/50 rounded text-amber-100 focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 text-sm">
                                        <option value="" className="bg-black text-amber-100/30">Required *</option>
                                        <option value="Male" className="bg-black">Male</option>
                                        <option value="Female" className="bg-black">Female</option>
                                        <option value="Other" className="bg-black">Other</option>
                                    </select>
                                ) : (
                                    <div className="text-amber-50 bg-black/40 border border-amber-900/20 rounded px-4 py-3 text-sm font-medium">{localProfile.gender || '-'}</div>
                                )}
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] uppercase font-mono tracking-widest text-amber-300/50 flex items-center gap-2"><Building size={12} /> College</label>
                                {!currentUser?.college && !profileSaved ? (
                                    <input type="text" value={localProfile.college} onChange={e => setLocalProfile({ ...localProfile, college: e.target.value })} placeholder="Required *" required
                                        className="w-full px-4 py-2 bg-black/60 border border-amber-900/50 rounded text-amber-100 placeholder-amber-100/30 focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 text-sm" />
                                ) : (
                                    <div className="text-amber-50 bg-black/40 border border-amber-900/20 rounded px-4 py-3 text-sm font-medium">{localProfile.college || '-'}</div>
                                )}
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] uppercase font-mono tracking-widest text-amber-300/50 flex items-center gap-2"><BookOpen size={12} /> Branch & Year</label>
                                {(!currentUser?.branch || !currentUser?.year) && !profileSaved ? (
                                    <div className="flex gap-2">
                                        <input type="text" value={localProfile.branch} onChange={e => setLocalProfile({ ...localProfile, branch: e.target.value })} placeholder="Branch *" required
                                            className="w-2/3 px-4 py-2 bg-black/60 border border-amber-900/50 rounded text-amber-100 placeholder-amber-100/30 focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 text-sm" />
                                        <select value={localProfile.year} onChange={e => setLocalProfile({ ...localProfile, year: e.target.value })} required
                                            className="w-1/3 px-2 py-2 bg-black/60 border border-amber-900/50 rounded text-amber-100 focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 text-sm appearance-none cursor-pointer">
                                            <option value="" className="bg-black text-amber-100/30">Year *</option>
                                            <option value="1st Year" className="bg-black">1st Year</option>
                                            <option value="2nd Year" className="bg-black">2nd Year</option>
                                            <option value="3rd Year" className="bg-black">3rd Year</option>
                                            <option value="4th Year" className="bg-black">4th Year</option>
                                            <option value="PG" className="bg-black">PG</option>
                                        </select>
                                    </div>
                                ) : (
                                    <div className="text-amber-50 bg-black/40 border border-amber-900/20 rounded px-4 py-3 text-sm font-medium">{localProfile.branch || '-'} | {localProfile.year || '-'}</div>
                                )}
                            </div>
                        </div>

                        {!profileSaved && (
                            <div className="mt-6 border-t border-amber-900/40 pt-5 flex justify-end">
                                <button type="button" onClick={handleSaveProfile} disabled={isSavingProfile}
                                    className="px-6 py-2.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-oxanium tracking-widest font-bold uppercase text-xs transition-colors flex items-center gap-2 shadow-[0_4px_15px_rgba(245,158,11,0.25)]">
                                    {isSavingProfile ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />} Save Details
                                </button>
                            </div>
                        )}
                        {profileSaved && hasMissingProfileFields && (
                            <p className="mt-5 text-xs font-light text-amber-200/50 flex items-center gap-1"><CheckCircle size={12} className="text-green-500/50" /> Profile saved for this registration.</p>
                        )}
                        <p className="mt-4 text-[10px] font-light text-amber-200/30 border-t border-amber-900/20 pt-3 flex items-center gap-1.5"><Info size={11} className="text-amber-500/50" /> These details are synced with your profile.</p>
                    </section>

                    {/* Per-Event Data */}
                    <div className="space-y-8">
                        <h2 className="text-2xl font-cinzel text-amber-100 flex items-center gap-3 pl-2 border-l-4 border-amber-500 py-1">
                            <BookOpen className="text-amber-400" size={28} /> Event Registration Data
                        </h2>

                        {cart.map((item) => {
                            const eid = item.eventId;
                            const ev = item.event;
                            const fields = eventFields[eid] || [];
                            const partConfig = ev.participationConfig;
                            const isTeam = partConfig?.mode === 'team' || partConfig?.mode === 'both' || ev.eventType === 'team';
                            const minMembers = partConfig?.minMembers || ev.teamSizeMin || 2;
                            const maxMembers = partConfig?.maxMembers || ev.teamSizeMax || 4;
                            const exactMembers = partConfig?.exactMembers || null;
                            const fd = formData[eid] || {};
                            const memberCount = isTeam ? 1 + (fd.members?.length || 0) : 1;
                            const clientPrice = calculatePrice(ev.pricingConfig, memberCount, isTeam ? 'team' : 'individual');
                            const spots = spotsData[ev.slug];
                            const isFull = spots && spots.spotsLeft !== null && spots.spotsLeft <= 0;
                            const teamLabel = isTeam
                                ? (exactMembers ? `Exactly ${exactMembers} members required` : `${minMembers}–${maxMembers} members`)
                                : '';

                            return (
                                <section key={eid} className={`bg-stone-900/40 border rounded-2xl p-6 sm:p-8 relative shadow-lg ${isFull ? 'border-red-900/40 opacity-75' : 'border-amber-900/30'}`}>
                                    {isFull && (
                                        <div className="absolute inset-0 flex items-center justify-center z-10 bg-black/40 rounded-2xl">
                                            <span className="text-red-400 font-cinzel font-bold text-lg tracking-widest uppercase bg-red-950/80 px-6 py-3 rounded-lg border border-red-700/40">Event Full</span>
                                        </div>
                                    )}

                                    {/* 1. Header with Remove Button */}
                                    <div className="flex items-start justify-between mb-2">
                                        <h3 className="text-xl font-cinzel text-amber-50">{ev.title || ev.name}</h3>
                                        <button
                                            type="button"
                                            onClick={(e) => { e.preventDefault(); removeFromCart(eid); }}
                                            className="p-2 rounded-lg bg-red-950/20 text-red-400/50 hover:text-red-400 hover:bg-red-950/40 border border-red-900/20 transition-all flex items-center gap-2 text-[10px] uppercase font-mono tracking-widest"
                                            title="Remove from Cart"
                                        >
                                            <Trash2 size={14} /> <span className="hidden sm:inline">Remove</span>
                                        </button>
                                    </div>

                                    {/* 2. Date & Venue */}
                                    {(ev.date || ev.venue) && (
                                        <div className="flex flex-wrap gap-x-4 gap-y-0.5 mb-2">
                                            {ev.date && <span className="text-xs text-amber-200/50 font-mono flex items-center gap-1.5"><Calendar size={11} className="shrink-0" />{ev.date}</span>}
                                            {ev.venue && <span className="text-xs text-amber-200/50 font-mono flex items-center gap-1.5"><MapPin size={11} className="shrink-0" />{ev.venue}</span>}
                                        </div>
                                    )}

                                    {/* 3. Organizer */}
                                    {ev.organizer && (
                                        <p className="text-[11px] text-amber-200/35 font-light mb-3">Organized by {ev.organizer}</p>
                                    )}

                                    {/* 4. Badges */}
                                    <div className="flex flex-wrap gap-2 mb-3 mt-1 pb-4 border-b border-amber-900/20">
                                        <span className="text-[10px] uppercase tracking-widest font-mono text-amber-300 bg-amber-900/40 px-3 py-1.5 rounded border border-amber-700/50 font-bold shadow-sm">
                                            {isTeam ? (partConfig?.mode === 'both' ? 'Individual / Team' : 'Team Event') : 'Solo Event'}
                                        </span>
                                        {isTeam && (
                                            <span className="text-[10px] uppercase tracking-widest font-mono text-blue-300 bg-blue-900/30 px-3 py-1.5 rounded border border-blue-700/40 font-bold">
                                                {teamLabel}
                                            </span>
                                        )}
                                        {spots && spots.spotsLeft !== null && !isFull && (
                                            <span className={`text-[10px] uppercase tracking-widest font-mono px-3 py-1.5 rounded border font-bold ${spots.spotsLeft <= 10 ? 'text-red-300 bg-red-900/30 border-red-700/40' : 'text-emerald-300 bg-emerald-900/30 border-emerald-700/40'}`}>
                                                {spots.spotsLeft} spot{spots.spotsLeft !== 1 ? 's' : ''} left
                                            </span>
                                        )}
                                    </div>

                                    {/* 5. Pricing + Subtotal */}
                                    <div className="mb-1 flex items-center gap-2 flex-wrap">
                                        <span className="text-[10px] text-amber-200/40 font-mono uppercase">Fee:</span>
                                        <span className="text-amber-300 font-mono font-bold text-sm">
                                            {clientPrice.amount > 0 ? `₹${clientPrice.amount}` : 'Free'}
                                        </span>
                                        {clientPrice.isEarlyBird && (
                                            <span className="text-[10px] bg-green-900/40 text-green-300 border border-green-700/40 px-2 py-0.5 rounded font-mono">Early Bird</span>
                                        )}
                                    </div>
                                    {clientPrice.breakdown && clientPrice.breakdown !== 'Free Event' && (
                                        <p className="text-[10px] text-amber-200/30 font-mono mb-2">{clientPrice.breakdown}</p>
                                    )}

                                    {/* 6. Early Bird Countdown */}
                                    <EarlyBirdCountdown pricingConfig={ev.pricingConfig} />

                                    {requiresNoRefundAck(ev) && (
                                        <div className="mt-3 mb-1 flex gap-2 rounded-lg border border-amber-800/50 bg-amber-950/40 px-3 py-2.5 text-[11px] leading-relaxed text-amber-100/85">
                                            <AlertCircle size={14} className="shrink-0 text-amber-500 mt-0.5" />
                                            <span>
                                                <strong className="text-amber-200">No refund:</strong> registration fees for this event are not refundable after payment, including withdrawal or no-show.
                                            </span>
                                        </div>
                                    )}

                                    {/* 7. On-spot note */}
                                    {ev.onSpotRegistration && (
                                        <div className="mt-2 mb-3 flex items-center gap-2 text-[11px] text-blue-300/60">
                                            <Info size={11} className="shrink-0" />
                                            <span>On-spot registration available at the venue.</span>
                                        </div>
                                    )}

                                    {/* 8. Coordinator */}
                                    {ev.coordinator?.name && (
                                        <div className="mt-3 mb-4 p-3 bg-black/20 border border-amber-900/15 rounded-lg">
                                            <p className="text-[10px] uppercase tracking-widest font-mono text-amber-300/40 mb-1.5">Event Coordinator</p>
                                            <div className="flex flex-wrap items-center gap-3">
                                                <span className="text-amber-100/80 text-sm font-medium">{ev.coordinator.name}</span>
                                                {ev.coordinator.phone && (
                                                    <>
                                                        <a href={`tel:${ev.coordinator.phone}`} className="flex items-center gap-1.5 text-xs text-amber-300/60 hover:text-amber-300 transition-colors font-mono">
                                                            <Phone size={11} /> {ev.coordinator.phone}
                                                        </a>

                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* 9. Team setup + extra fields */}
                                    {(fields.length > 0 || isTeam) && (
                                        <div className="space-y-8 pt-4 border-t border-amber-900/20">
                                            {isTeam && (
                                                <div className="space-y-5">
                                                    <div>
                                                        <label className="block text-xs uppercase tracking-widest font-mono text-amber-200/60 mb-2">Team Name *</label>
                                                        <p className="text-[10px] text-amber-100/30 mb-2 italic">This event requires multiple participants. Add all team members below.</p>
                                                        <input
                                                            type="text"
                                                            required
                                                            value={formData[eid]?.teamName || ''}
                                                            onChange={(e) => handleTeamNameChange(eid, e.target.value)}
                                                            placeholder="Enter unique team name"
                                                            className="w-full px-5 py-3 bg-black/50 border border-amber-900/40 rounded text-amber-100 placeholder-amber-100/30 focus:border-amber-500/60 focus:outline-none focus:ring-1 focus:ring-amber-500/30 shadow-inner sm:max-w-md"
                                                        />
                                                    </div>
                                                    <PreCheckoutTeamPanel
                                                        eventId={eid}
                                                        eventTitle={ev.title || ev.name}
                                                        teamSizeMin={minMembers}
                                                        teamSizeMax={maxMembers}
                                                        members={formData[eid]?.members || []}
                                                        setMembers={(newMembers) => handleMembersChange(eid, newMembers)}
                                                        currentUser={currentUser}
                                                        showToast={showToast}
                                                    />
                                                </div>
                                            )}

                                            {fields.length > 0 && (
                                                <div className="pt-4 mt-4">
                                                    <h4 className="text-xs tracking-widest uppercase font-mono text-amber-400/80 mb-5 pb-2 border-b border-amber-900/20 flex items-center gap-2"><ShieldCheck size={14} /> Additional Details Required</h4>
                                                    <div className="space-y-6">
                                                        {fields.map(field => (
                                                            <div key={field.name} className="relative">
                                                                <label className="block text-xs font-medium tracking-wide text-amber-100/80 mb-2">
                                                                    {field.label} {field.required && <span className="text-red-400">*</span>}
                                                                </label>
                                                                <div className="sm:max-w-xl">
                                                                    <DynamicField
                                                                        field={field}
                                                                        value={formData[eid]?.data?.[field.name]}
                                                                        onChange={(e) => {
                                                                            const val = field.type === 'checkbox' ? e.target.checked : e.target.value;
                                                                            handleFieldChange(eid, field.name, val);
                                                                        }}
                                                                    />
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* 10. Rulebook + TnC — ALWAYS SHOWN */}
                                    <div className="pt-6 mt-6 border-t border-amber-900/20 space-y-4">
                                        <div className="flex flex-wrap gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setActiveTermsEvent(ev)}
                                                className="px-4 py-2 rounded border border-amber-700/40 text-amber-200 text-xs font-mono tracking-wider uppercase hover:bg-amber-900/20 transition-colors"
                                            >
                                                Read Terms & Conditions
                                            </button>
                                            {ev.rulebookUrl && (
                                                <a
                                                    href={ev.rulebookUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="px-4 py-2 rounded border border-blue-700/40 text-blue-300 text-xs font-mono tracking-wider uppercase hover:bg-blue-900/20 transition-colors flex items-center gap-2"
                                                >
                                                    <BookOpen size={12} /> View Rulebook
                                                </a>
                                            )}
                                        </div>
                                        <label className="flex items-start gap-3 cursor-pointer group">
                                            <input
                                                type="checkbox"
                                                checked={acceptedTnC[eid] || false}
                                                onChange={(e) => setAcceptedTnC(prev => ({ ...prev, [eid]: e.target.checked }))}
                                                className="mt-1 w-4 h-4 rounded border-amber-900/50 bg-black/40 text-amber-500 focus:ring-amber-500/30 transition-all cursor-pointer"
                                            />
                                            <div>
                                                <span className="text-amber-100/70 text-sm font-light group-hover:text-amber-100 transition-colors">I have read and accept the Terms & Conditions for this event.</span>
                                                <p className="text-[10px] text-amber-500/50 mt-1 uppercase tracking-widest">Required to proceed.</p>
                                            </div>
                                        </label>
                                        {tncAttemptedSubmit && !acceptedTnC[eid] && (
                                            <p className="text-[11px] text-red-300 bg-red-950/30 border border-red-900/40 rounded px-3 py-2">
                                                Please accept Terms & Conditions for this event before continuing.
                                            </p>
                                        )}
                                    </div>
                                </section>
                            );
                        })}
                    </div>

                    {/* Final Order Summary */}
                    <div className="bg-stone-900/60 border border-amber-900/40 rounded-2xl p-6 sm:p-8 mt-8 shadow-inner">
                        <h3 className="text-xl font-cinzel text-amber-100 flex items-center gap-2 mb-4 border-b border-amber-900/30 pb-3">
                            <ShoppingCart size={20} className="text-amber-500" /> Order Summary
                        </h3>
                        <div className="space-y-1 mb-2">
                            {cart.map(item => {
                                const ev = item.event;
                                const fd = formData[item.eventId] || {};
                                const isTeam = ev.participationConfig?.mode === 'team' || ev.participationConfig?.mode === 'both' || ev.eventType === 'team';
                                const memberCount = isTeam ? 1 + (fd.members?.length || 0) : 1;
                                const clientPrice = calculatePrice(ev.pricingConfig, memberCount, isTeam ? 'team' : 'individual');

                                return (
                                    <div key={item.eventId} className="flex justify-between items-start py-3 border-b border-amber-900/20 last:border-0">
                                        <div>
                                            <p className="text-amber-50 font-medium text-sm sm:text-base">{ev.title || ev.name}</p>
                                            <p className="text-[10px] sm:text-xs text-amber-200/50 uppercase tracking-widest font-mono mt-1">
                                                {isTeam ? `${memberCount} Member(s)` : 'Individual'} {clientPrice.isEarlyBird ? '• Early Bird' : ''}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-amber-400 font-mono font-bold">
                                                {clientPrice.amount > 0 ? `₹${clientPrice.amount}` : 'Free'}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Global Referral Code */}
                        <div className="mt-6 pt-6 border-t border-amber-900/30">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                                <div className="shrink-0 flex items-center gap-2 text-amber-200/70 text-xs sm:text-sm uppercase tracking-widest font-mono">
                                    <ShieldCheck size={16} className="text-amber-500/50" />
                                    <span>Referral Code <span className="text-amber-500/40 text-[9px] lowercase font-light">(optional)</span></span>
                                </div>
                                <div className="flex-1 max-w-sm relative">
                                    <input
                                        type="text"
                                        value={referralCode}
                                        onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                                        placeholder="CODE"
                                        className="w-full px-4 py-2 bg-black/40 border border-amber-900/40 rounded text-amber-100 placeholder-amber-100/10 focus:border-amber-500/50 focus:outline-none focus:ring-1 focus:ring-amber-500/20 transition-all font-mono text-sm tracking-widest"
                                    />
                                </div>
                            </div>
                            <p className="text-[10px] text-amber-100/30 mt-3 font-light tracking-wide italic">
                                Apply a referral code to support your campus ambassador or partner.
                            </p>
                        </div>
                    </div>

                    {cartRequiresNoRefundAck && (
                        <div className="relative group mt-8 overflow-hidden rounded-2xl border border-red-900/40 bg-gradient-to-br from-red-950/20 to-stone-900/40 p-6 sm:p-8 shadow-lg transition-all hover:bg-red-950/30">
                            {/* Decorative glow */}
                            <div className="absolute -top-20 -right-20 w-40 h-40 bg-red-500/10 rounded-full blur-[60px] pointer-events-none" />

                            <div className="relative z-10 flex flex-col sm:flex-row items-start gap-5">
                                <div className="p-3 rounded-xl bg-red-900/30 border border-red-700/30 text-red-500 shrink-0 shadow-inner">
                                    <AlertCircle size={24} />
                                </div>

                                <div className="flex-1">
                                    <h3 className="text-lg font-cinzel text-red-100 font-bold tracking-wide mb-2 uppercase">Official Policy Acknowledgement</h3>
                                    <p className="text-sm text-red-200/70 leading-relaxed mb-6 font-light">
                                        You are registering for events that follow a <strong className="text-red-400">Strict No-Refund Policy</strong>.
                                        Once the payment is processed, registration fees cannot be refunded under any circumstances,
                                        including withdrawal, disqualification, or no-show at the venue.
                                    </p>

                                    <label className="flex items-center gap-4 cursor-pointer group/check select-none">
                                        <div className="relative flex items-center justify-center">
                                            <input
                                                type="checkbox"
                                                checked={acceptedNoRefund}
                                                onChange={(e) => setAcceptedNoRefund(e.target.checked)}
                                                className="peer w-6 h-6 rounded border-red-900/50 bg-black/60 text-red-600 focus:ring-red-500/30 cursor-pointer appearance-none transition-all hover:border-red-500/60 checked:bg-red-600 checked:border-red-500"
                                            />
                                            <CheckCircle className="absolute text-white opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none" size={14} />
                                        </div>
                                        <span className="text-sm font-medium text-amber-50 group-hover/check:text-white transition-colors">
                                            I have read and I accept the <span className="underline underline-offset-4 decoration-red-500/50">Non-Refundable Terms</span>.
                                        </span>
                                    </label>

                                    {tncAttemptedSubmit && cartRequiresNoRefundAck && !acceptedNoRefund && (
                                        <div className="mt-4 animate-bounce-short inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-[11px] font-mono uppercase tracking-widest">
                                            <X size={12} /> Click the checkbox to proceed
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Summary & Submit */}
                    <div className="fixed sm:relative bottom-0 left-0 right-0 z-50 bg-stone-950/95 sm:bg-stone-900/40 border-t sm:border border-amber-900/30 sm:border-amber-900/50 sm:rounded-2xl p-4 sm:p-8 backdrop-blur-xl sm:mt-12 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] sm:shadow-2xl">
                        <div className="w-full max-w-4xl mx-auto flex flex-row items-center justify-between gap-4 sm:gap-6">
                            <div className="flex-1">
                                <p className="text-[10px] sm:text-xs uppercase tracking-widest font-mono text-amber-300/50 mb-1 flex items-center">
                                    Server‑Verified Total
                                    {isVerifyingPricing && <Loader2 size={12} className="ml-2 animate-spin text-amber-500/50" />}
                                </p>
                                <p className="text-2xl sm:text-4xl font-oxanium text-amber-400 font-bold">₹{displayTotal}</p>
                                <p className="text-[10px] sm:text-xs text-amber-200/40 mt-0.5 sm:mt-1">For {cart.length} event{cart.length !== 1 ? 's' : ''}</p>
                                <p className="hidden sm:block text-[10px] text-amber-400/40 mt-2 uppercase tracking-tight">Once payment is completed, your registration will be confirmed and tickets will be generated.</p>
                                {!allTermsAccepted && (
                                    <p className="mt-3 text-[11px] text-red-300 bg-red-950/30 border border-red-900/40 rounded px-3 py-2 inline-block">
                                        Please accept all Terms & Conditions before continuing.
                                    </p>
                                )}
                                {allTermsAccepted && !allRequirementsMet && (
                                    <p className="mt-3 text-[11px] text-amber-300 bg-amber-950/30 border border-amber-900/40 rounded px-3 py-2 inline-block ml-0 sm:ml-2">
                                        Please complete all required fields and team requirements above.
                                    </p>
                                )}
                                {allTermsAccepted && allRequirementsMet && cartRequiresNoRefundAck && !acceptedNoRefund && (
                                    <p className="mt-3 text-[11px] text-red-300/90 bg-red-950/25 border border-red-900/35 rounded px-3 py-2 inline-block">
                                        Acknowledge the no-refund policy above to enable payment.
                                    </p>
                                )}
                            </div>
                            <button
                                type="submit"
                                disabled={isSubmitting || !canSubmitPayment}
                                className={`w-auto px-6 sm:px-12 py-3.5 sm:py-5 rounded-xl font-cinzel font-bold tracking-widest text-xs sm:text-sm uppercase transition-all flex items-center justify-center gap-2 sm:gap-3 group ${canSubmitPayment && !isSubmitting ? 'bg-gradient-to-r from-amber-600 to-yellow-500 hover:from-amber-500 hover:to-yellow-400 text-stone-950 shadow-[0_0_20px_rgba(245,158,11,0.3)] hover:shadow-[0_0_30px_rgba(245,158,11,0.5)]' : 'bg-stone-800 text-stone-500 cursor-not-allowed opacity-60'}`}
                            >
                                {isSubmitting ? (
                                    <><Loader2 size={18} className="animate-spin" /> Processing...</>
                                ) : (
                                    <><Zap size={18} className="group-hover:scale-110 transition-transform" /> Confirm & Pay</>
                                )}
                            </button>
                        </div>
                    </div>
                </form>
            </div>

            {activeTermsEvent && (
                <div
                    className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={() => setActiveTermsEvent(null)}
                >
                    <div
                        className="w-full max-w-2xl bg-stone-950 border border-amber-800/40 rounded-2xl shadow-2xl overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="px-6 py-4 border-b border-amber-900/30 flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-cinzel text-amber-100">Terms & Conditions</h3>
                                <p className="text-[11px] text-amber-200/50 mt-1">
                                    {activeTermsEvent.title || activeTermsEvent.name}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActiveTermsEvent(null)}
                                className="p-2 rounded-full text-amber-200/70 hover:text-amber-100 hover:bg-white/5"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="max-h-[60vh] overflow-y-auto scrollbar-custom px-6 py-5 space-y-4 text-sm leading-7 text-amber-100/80">
                            <p>
                                By registering for this event, you confirm that all information provided by you and your team is accurate and complete.
                            </p>
                            <p>
                                All participants must follow event rules, timing, and coordinator instructions during the complete event process.
                            </p>

                            <div className="rounded-lg border border-amber-700/40 bg-amber-950/30 px-4 py-3">
                                <p className="text-[11px] uppercase tracking-widest text-amber-300 mb-1">Important</p>
                                <p className="text-amber-100/85">
                                    Team entries are valid only after every required member is OTP verified.
                                </p>
                            </div>

                            <p>
                                Registration fees, if applicable, must be completed online through the official payment process. Entries are confirmed only after successful payment.
                            </p>

                            <div className="rounded-lg border border-red-900/50 bg-red-950/25 px-4 py-3">
                                <p className="text-[11px] uppercase tracking-widest text-red-300 mb-1">Critical Clause</p>
                                <p className="text-red-100/80">
                                    Incorrect details, impersonation, or policy violations may lead to immediate cancellation of registration and ticket.
                                </p>
                            </div>

                            <div className="rounded-lg border border-amber-700/40 bg-amber-950/30 px-4 py-3">
                                <p className="text-[11px] uppercase tracking-widest text-amber-300 mb-1">NO REFUND POLICY</p>
                                <p className="text-amber-100/85">
                                    All ticket sales and registrations are final. No refunds will be provided under any circumstances.
                                </p>
                            </div>

                            <p>
                                Tickets generated after payment are mandatory for event entry and must be shown along with valid identity proof when required.
                            </p>
                        </div>

                        <div className="px-6 py-4 border-t border-amber-900/30 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setActiveTermsEvent(null)}
                                className="px-4 py-2 rounded border border-amber-700/40 text-amber-200 text-xs font-mono tracking-wider uppercase hover:bg-amber-900/20 transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
            <PaymentMethodsModal 
                isOpen={showPaymentMethodsModal}
                onClose={() => setShowPaymentMethodsModal(false)}
                onProceed={(methodId) => {
                    setSelectedPaymentMethod(methodId);
                    handleSubmit(new Event('submit'));
                }}
            />
        </div>
    );
}
