import { useEffect, useState, useRef } from 'react';
import { 
    ArrowLeft, User, Mail, Phone, Users, ShieldCheck, 
    CreditCard, Loader2, AlertCircle, CheckCircle2,
    Calendar, MapPin, Info
} from 'lucide-react';
import { teamGetByRegistrationId, checkoutPreparePayment } from '../api';
import gsap from 'gsap';
import PaymentMethodsModal from './PaymentMethodsModal';

export default function HackathonCheckoutPage({ registration, onBack, onNavigate, currentUser, showToast, refreshRegistrations }) {
    const [loading, setLoading] = useState(true);
    const [teamData, setTeamData] = useState(null);
    const [preparingPayment, setPreparingPayment] = useState(false);
    const [showPaymentMethodsModal, setShowPaymentMethodsModal] = useState(false);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(null);
    const contentRef = useRef(null);

    useEffect(() => {
        // Load Razorpay script if not present
        if (!window.Razorpay) {
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.async = true;
            document.body.appendChild(script);
        }

        if (!registration) {
            onBack();
            return;
        }

        const fetchTeam = async () => {
            try {
                const res = await teamGetByRegistrationId(registration.registrationId || registration._id);
                setTeamData(res.data);
            } catch (err) {
                console.error('Error fetching team details:', err);
                showToast('Failed to load team details. Please try again.', 'error');
            } finally {
                setLoading(false);
            }
        };

        fetchTeam();

        if (contentRef.current) {
            gsap.fromTo(contentRef.current,
                { opacity: 0, y: 20 },
                { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }
            );
        }
    }, [registration, onBack, showToast]);

    const handlePayment = async () => {
        // Show payment methods modal if not already selected
        if (!selectedPaymentMethod) {
            setShowPaymentMethodsModal(true);
            return;
        }

        setPreparingPayment(true);
        try {
            // Re-use the existing checkout flow but for this specific event only
            const otherMembers = teamData.members
                .filter(m => String(m.userId?._id) !== String(currentUser?._id))
                .map(m => m.userId?._id);

            const payload = {
                items: [{
                    eventId: registration.event._id,
                    registrationMode: 'team',
                    memberCount: otherMembers.length + 1, // +1 for the leader
                    members: otherMembers,
                    teamName: teamData.team.teamName,
                    extraFields: registration.registrationData || {}
                }]
            };

            const res = await checkoutPreparePayment(payload);
            
            if (!res.success || !res.data) {
                throw new Error(res.message || 'Server responded with an error');
            }

            // Security: Unlock this receipt for viewing in this specific tab session
            if (res.data?.orderId) {
                sessionStorage.setItem(`lk_receipt_unlock_${res.data.orderId}`, 'true');
            }

            if (res.data.isFreeOrder) {
                showToast('Registration successful!', 'success');
                await refreshRegistrations();
                onNavigate('payment-success', { orderId: res.data.orderId });
            } else {
                // ── Hosted Redirection (Full Page transition) ───────────────────
                const data = res.data;
                const form = document.createElement('form');
                form.method = 'POST';
                form.action = 'https://api.razorpay.com/v1/checkout/embedded';

                const fields = {
                    key_id: data.razorpayKeyId,
                    order_id: data.razorpayOrderId,
                    amount: data.grandTotal * 100, // paise
                    currency: data.currency || 'INR',
                    name: 'Lakshya 2026',
                    description: `Hackathon Fee - ${registration.event.title}`,
                    image: 'https://l-ldce.vercel.app/razorpay-icon.png',
                    callback_url: data.razorpayCallbackUrl,
                    cancel_url: window.location.href,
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

                document.body.appendChild(form);
                form.submit();
            }
        } catch (err) {
            console.error('Payment preparation failed details:', err);
            let errorMessage = err.message || 'Failed to initialize payment';
            if (err.response?.data?.errors && Array.isArray(err.response.data.errors)) {
                console.error('Backend validation errors:', err.response.data.errors);
                const firstItemErrors = err.response.data.errors[0]?.errors;
                if (firstItemErrors && firstItemErrors.length > 0) {
                    errorMessage = `Checkout failed: ${firstItemErrors.join(', ')}`;
                }
            }
            showToast(errorMessage, 'error');
        } finally {
            setPreparingPayment(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
            </div>
        );
    }

    if (!teamData) return null;

    const event = teamData.event || registration.event;
    const registrationFee = event.registrationFee || event.pricingConfig?.perTeamAmount || 400;

    return (
        <div className="relative w-full h-full flex flex-col overflow-hidden bg-stone-950">
            {/* Header */}
            <div className="relative z-20 flex items-center justify-between px-6 py-4 border-b border-amber-900/20 bg-stone-900/40 backdrop-blur-md">
                <button onClick={onBack}
                    className="group flex items-center gap-2 px-4 py-2 rounded text-sm font-cinzel tracking-wider uppercase transition-all duration-300 border border-amber-700/40 text-amber-300/80 hover:text-amber-100 hover:bg-white/5">
                    <ArrowLeft size={16} className="transition-transform duration-300 group-hover:-translate-x-1" />
                    <span>Back to Profile</span>
                </button>
                <div className="flex flex-col items-end">
                    <span className="font-cinzel font-bold text-sm tracking-widest uppercase text-amber-500">Secure Checkout</span>
                    <span className="font-oxanium text-[10px] tracking-widest uppercase text-stone-500">Hackathon Special Flow</span>
                </div>
            </div>

            {/* Content */}
            <div ref={contentRef} className="relative z-10 flex-1 overflow-y-auto scrollbar-custom px-6 py-8 pb-32">
                <div className="max-w-4xl mx-auto space-y-8">
                    
                    {/* Event Banner */}
                    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-900/20 to-black/60 p-6 sm:p-8 shadow-xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <Users size={120} className="text-amber-500" />
                        </div>
                        <div className="relative z-10">
                            <div className="inline-block px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-mono uppercase tracking-widest mb-4">
                                Flagship Hackathon
                            </div>
                            <h1 className="font-cinzel text-2xl sm:text-3xl font-bold text-white mb-2 tracking-wide">{event.title}</h1>
                            <div className="flex flex-wrap gap-4 text-xs text-stone-400 font-mono">
                                <span className="flex items-center gap-1.5"><Calendar size={14} className="text-amber-500/60"/> {event.date}</span>
                                <span className="flex items-center gap-1.5"><MapPin size={14} className="text-amber-500/60"/> {event.venue}</span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {/* Team Details */}
                        <div className="md:col-span-2 space-y-6">
                            <div className="space-y-4">
                                <h3 className="font-cinzel text-lg text-amber-200 flex items-center gap-2">
                                    <ShieldCheck size={20} className="text-amber-500" />
                                    Team Information
                                </h3>
                                <div className="rounded-xl border border-stone-800 bg-stone-900/40 p-5 space-y-4">
                                    <div className="flex justify-between items-center pb-4 border-b border-stone-800">
                                        <span className="text-xs text-stone-500 uppercase font-mono tracking-widest">Team Name</span>
                                        <span className="text-sm text-amber-100 font-medium">{teamData.team.teamName}</span>
                                    </div>

                                    <div className="space-y-3">
                                        <span className="text-[10px] text-stone-500 uppercase font-mono tracking-widest block">Team Members ({teamData.members.length})</span>
                                        <div className="space-y-2">
                                            {teamData.members.map((member, idx) => (
                                                <div key={member.registrationId || member.userId?._id} className="flex items-center gap-3 p-3 rounded-lg bg-black/20 border border-stone-800/50">
                                                    <div className="w-8 h-8 rounded-full bg-stone-800 flex items-center justify-center text-xs font-bold text-amber-500 border border-amber-500/20">
                                                        {member.userId?.name?.[0]?.toUpperCase() || '?'}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-sm text-stone-200 font-medium truncate">{member.userId?.name}</span>
                                                            {member.userId?._id === teamData.team.leaderId?._id && (
                                                                <span className="text-[8px] px-1.5 py-0.5 rounded bg-amber-900/30 text-amber-500 border border-amber-500/20 uppercase font-mono">Leader</span>
                                                            )}
                                                        </div>
                                                        <div className="text-[10px] text-stone-500 font-mono truncate">
                                                            {member.userId?.email} | {member.userId?.college || 'No College'}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-xl border border-blue-900/20 bg-blue-950/10 p-4 flex gap-3">
                                <Info size={20} className="text-blue-400 shrink-0" />
                                <div className="space-y-1">
                                    <p className="text-xs text-blue-200 font-medium">Important Notice</p>
                                    <p className="text-[10px] text-blue-200/60 leading-relaxed">
                                        This payment covers the full registration for your entire team. Individual member tickets will be issued automatically once the payment is confirmed.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Order Summary */}
                        <div className="space-y-6">
                            <h3 className="font-cinzel text-lg text-amber-200 flex items-center gap-2">
                                <CreditCard size={20} className="text-amber-500" />
                                Payment Summary
                            </h3>
                            <div className="rounded-xl border border-amber-900/30 bg-stone-900/60 p-6 space-y-6 sticky top-8">
                                <div className="space-y-4">
                                    <div className="flex justify-between text-xs font-mono">
                                        <span className="text-stone-500">Base Registration</span>
                                        <span className="text-stone-300">₹ {registrationFee}</span>
                                    </div>
                                    <div className="flex justify-between text-xs font-mono">
                                        <span className="text-stone-500">Team Members</span>
                                        <span className="text-stone-300">Included</span>
                                    </div>
                                    <div className="h-px bg-stone-800" />
                                    <div className="flex justify-between items-end">
                                        <span className="text-xs text-stone-500 uppercase font-mono">Total Payable</span>
                                        <span className="text-2xl font-cinzel font-bold text-amber-400">₹ {registrationFee}</span>
                                    </div>
                                </div>

                                <div className="space-y-3 pt-2">
                                    <div className="flex items-center gap-2 text-[10px] text-red-400 font-mono bg-red-950/20 border border-red-900/30 px-3 py-2 rounded-lg">
                                        <AlertCircle size={14} className="shrink-0" />
                                        <span>STRICT NO-REFUND POLICY APPLIES</span>
                                    </div>
                                    
                                    <button
                                        onClick={handlePayment}
                                        disabled={preparingPayment}
                                        className="w-full py-4 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-stone-950 font-oxanium font-black tracking-[0.2em] uppercase transition-all shadow-lg shadow-amber-900/20 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed group"
                                    >
                                        {preparingPayment ? (
                                            <>
                                                <Loader2 className="w-5 h-5 animate-spin" />
                                                Processing...
                                            </>
                                        ) : (
                                            <>
                                                Proceed to Pay
                                                <ArrowLeft className="w-5 h-5 rotate-180 transition-transform group-hover:translate-x-1" />
                                            </>
                                        )}
                                    </button>
                                    
                                    <p className="text-[10px] text-center text-stone-500 font-mono uppercase tracking-widest">
                                        Secure Payment via Razorpay
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Background elements */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-0 right-1/4 w-[600px] h-[600px] rounded-full blur-[150px] opacity-10 bg-amber-500" />
                <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] rounded-full blur-[120px] opacity-5 bg-blue-500" />
            </div>

            <PaymentMethodsModal 
                isOpen={showPaymentMethodsModal}
                onClose={() => setShowPaymentMethodsModal(false)}
                onProceed={(methodId) => {
                    setSelectedPaymentMethod(methodId);
                    handlePayment();
                }}
            />
        </div>
    );
}
