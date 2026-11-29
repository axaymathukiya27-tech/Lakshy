import { useState, useEffect, useRef } from 'react';
import { User, Mail, Lock, Phone, Eye, EyeOff, UserPlus, ArrowLeft, ExternalLink, ShieldCheck, RefreshCw, Building } from 'lucide-react';
import gsap from 'gsap';
import { authRegister, authSendOtp, setToken } from '../api';

export default function SignUpPage({ onBack, onSignUpSuccess, onGoToLogin, registrationStatus }) {
    const [form, setForm] = useState({
        name: '', email: '', password: '', phone: '', college: '', branch: '', year: '', gender: ''
    });
    const [otp, setOtp] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const [countdown, setCountdown] = useState(0);
    const [showPwd, setShowPwd] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);
    const [error, setError] = useState('');
    const cardRef = useRef(null);
    const headerRef = useRef(null);
    const registerInFlight = useRef(false);

    useEffect(() => {
        if (headerRef.current) {
            gsap.fromTo(headerRef.current,
                { y: -30, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out' }
            );
        }
        if (cardRef.current) {
            gsap.fromTo(cardRef.current,
                { y: 50, opacity: 0, scale: 0.96 },
                { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.4)', delay: 0.2 }
            );
        }
    }, [isVerifying]); // Re-run animations when step changes

    useEffect(() => {
        let timer;
        if (countdown > 0) {
            timer = setInterval(() => setCountdown(c => c - 1), 1000);
        }
        return () => clearInterval(timer);
    }, [countdown]);

    const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSendOtp = async (e) => {
        e?.preventDefault();
        setError('');
        if (!form.name || !form.email || !form.password || !form.phone || !form.college || !form.branch || !form.year || !form.gender) {
            setError('Please fill in all fields.'); return;
        }
        if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return; }

        setSendingOtp(true);
        try {
            await authSendOtp({
                name: form.name.trim(),
                email: form.email.trim().toLowerCase(),
            });
            setIsVerifying(true);
            setOtp('');
            setCountdown(60);
        } catch (err) {
            setError(err.message || 'Failed to send OTP. Please check your email.');
        } finally {
            setSendingOtp(false);
        }
    };

    const handleSubmit = async e => {
        e.preventDefault();
        if (!isVerifying) {
            await handleSendOtp(e);
            return;
        }

        const otpDigits = otp.replace(/\D/g, '');
        if (otpDigits.length !== 6) {
            setError('Please enter a valid 6-digit OTP.');
            return;
        }

        if (registerInFlight.current) return;
        registerInFlight.current = true;
        setError('');
        setSubmitting(true);
        try {
            const { data } = await authRegister({
                name: form.name.trim(),
                email: form.email.trim().toLowerCase(),
                phone: form.phone.trim(),
                college: form.college.trim(),
                branch: form.branch.trim(),
                year: form.year,
                gender: form.gender,
                password: form.password,
                otp: otpDigits,
            });
            setToken(data.token);
            onSignUpSuccess && onSignUpSuccess(data.user);
        } catch (err) {
            if (err.errors && err.errors.length > 0) {
                setError(err.errors.map(e => e.message).join(' · '));
            } else {
                setError(err.message || 'Registration failed. Please try again.');
            }
        } finally {
            setSubmitting(false);
            registerInFlight.current = false;
        }
    };

    const inputClass = "w-full py-4 bg-black/40 border border-amber-900/30 rounded-xl text-amber-100 placeholder-amber-100/30 focus:border-amber-500/60 focus:outline-none focus:ring-1 focus:ring-amber-500/20 transition-all duration-300 backdrop-blur-sm font-light text-sm";

    return (
        <div className="relative w-full h-full flex flex-col overflow-hidden">
            <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(26,14,0,0.45) 0%, rgba(42,21,0,0.25) 50%, rgba(13,8,0,0.45) 100%)' }} />
            <div className="absolute top-1/4 left-1/3 w-[500px] h-[500px] rounded-full blur-[160px] pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(201,147,58,0.07), transparent)' }} />
            {/* Local grid removed - now global HUD in App.jsx */}

            <div ref={headerRef} className="relative z-20 flex items-center justify-between px-6 py-4 border-b border-white/5">
                <button onClick={onBack}
                    className="group flex items-center gap-2 px-4 py-2 rounded text-sm font-cinzel tracking-wider uppercase transition-all duration-300 border border-amber-700/40 text-amber-300/80 hover:text-amber-100 hover:bg-white/5">
                    <ArrowLeft size={16} className="transition-transform duration-300 group-hover:-translate-x-1" />
                    <span>Back</span>
                </button>
                <span className="font-mono text-xs tracking-widest uppercase text-amber-700/50">Create Account</span>
            </div>

            <div className="relative z-10 flex-1 overflow-y-auto scrollbar-custom flex items-center justify-center px-4 py-8 pb-32 pb-safe">
                <div ref={cardRef} className="w-full max-w-lg my-12 sm:my-16">
                    <div className="text-center mb-8">
                        <p className="font-mono text-amber-600/50 text-xs tracking-[0.4em] uppercase mb-3">Lakshya 2026</p>
                        <h1 className="font-oxanium text-4xl font-bold bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200 bg-clip-text text-transparent mb-2 drop-shadow-md">
                            Join Lakshya
                        </h1>
                        <div className="h-px w-40 mx-auto bg-gradient-to-r from-transparent via-amber-500/40 to-transparent mt-3" />
                        <p className="text-amber-100/40 text-sm mt-3 font-light">Create your account and start your journey</p>
                    </div>

                    {!isVerifying ? (
                        <form onSubmit={handleSubmit} className="space-y-3">
                            <div className="group relative">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-500/50 group-focus-within:text-amber-400 transition-colors z-10" size={17} />
                                <input type="text" name="name" value={form.name} onChange={handleChange}
                                    placeholder="Full Name *" required className={`pl-11 pr-5 ${inputClass}`} />
                            </div>

                            <div className="group relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-500/50 group-focus-within:text-amber-400 transition-colors z-10" size={17} />
                                <input type="email" name="email" value={form.email} onChange={handleChange}
                                    placeholder="Email Address *" required className={`pl-11 pr-5 ${inputClass}`} />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="group relative">
                                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-500/50 group-focus-within:text-amber-400 transition-colors z-10" size={17} />
                                    <input type="tel" name="phone" value={form.phone} onChange={handleChange}
                                        placeholder="Phone *" required className={`pl-11 pr-5 ${inputClass}`} />
                                </div>
                                <select name="gender" value={form.gender} onChange={handleChange} required className={`${inputClass} px-4 appearance-none cursor-pointer`}>
                                    <option value="" className="bg-black">Gender *</option>
                                    <option value="Male" className="bg-black">Male</option>
                                    <option value="Female" className="bg-black">Female</option>
                                    <option value="Other" className="bg-black">Other</option>
                                </select>
                            </div>

                            <div className="group relative">
                                <Building className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-500/50 group-focus-within:text-amber-400 transition-colors z-10" size={17} />
                                <input type="text" name="college" value={form.college} onChange={handleChange}
                                    placeholder="College Name *" required className={`pl-11 pr-5 ${inputClass}`} />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <input type="text" name="branch" value={form.branch} onChange={handleChange}
                                    placeholder="Department (Branch) *" required className={`px-4 ${inputClass}`} />
                                <select name="year" value={form.year} onChange={handleChange} required className={`${inputClass} px-4 appearance-none cursor-pointer`}>
                                    <option value="" className="bg-black">Year *</option>
                                    <option value="1st Year" className="bg-black">1st Year</option>
                                    <option value="2nd Year" className="bg-black">2nd Year</option>
                                    <option value="3rd Year" className="bg-black">3rd Year</option>
                                    <option value="4th Year" className="bg-black">4th Year</option>
                                    <option value="PG" className="bg-black">PG</option>
                                </select>
                            </div>

                            <div className="group relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-500/50 group-focus-within:text-amber-400 transition-colors z-10" size={17} />
                                <input type={showPwd ? 'text' : 'password'} name="password" value={form.password} onChange={handleChange}
                                    placeholder="Password * (8+ chars)" required className={`pl-11 pr-11 ${inputClass}`} />
                                <button type="button" onClick={() => setShowPwd(v => !v)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-amber-500/40 hover:text-amber-400 transition-colors">
                                    {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                                </button>
                            </div>

                            {error && (
                                <div className="text-red-400/80 text-xs font-mono bg-red-950/30 border border-red-800/30 rounded-lg px-4 py-3">
                                    ⚠ {error}
                                </div>
                            )}

                            <button type="submit" disabled={sendingOtp}
                                className="group relative w-full py-4 font-cinzel text-sm font-bold tracking-widest text-black uppercase overflow-hidden transition-all duration-300 hover:scale-[1.02] disabled:opacity-60 rounded-xl mt-2"
                                style={{ background: 'linear-gradient(135deg, #C9933A, #D4A654)' }}
                            >
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 animate-shine" />
                                <span className="relative z-10 flex items-center justify-center gap-2">
                                    {sendingOtp ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                                            Sending OTP...
                                        </>
                                    ) : (
                                        <>
                                            <Mail size={15} />
                                            Continue & Verify
                                        </>
                                    )}
                                </span>
                            </button>
                        </form>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="bg-amber-950/20 border border-amber-900/30 rounded-xl p-5 text-center">
                                <p className="text-amber-100/60 text-xs uppercase tracking-widest mb-1 font-mono">Verifying</p>
                                <p className="text-amber-200 font-medium">{form.email}</p>
                                <button type="button" onClick={() => setIsVerifying(false)}
                                    className="text-[10px] text-amber-500/60 hover:text-amber-400 mt-2 uppercase tracking-tighter transition-colors">
                                    Change Email
                                </button>
                            </div>

                            <div className="group relative">
                                <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-500/50 group-focus-within:text-amber-400 transition-colors z-10" size={17} />
                                <input
                                    type="text"
                                    maxLength={6}
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                    placeholder="Enter 6-digit OTP *"
                                    required
                                    className={`pl-11 pr-5 tracking-[0.8em] font-bold text-lg ${inputClass}`}
                                />
                            </div>

                            {error && (
                                <div className="text-red-400/80 text-xs font-mono bg-red-950/30 border border-red-800/30 rounded-lg px-4 py-3">
                                    ⚠ {error}
                                </div>
                            )}

                            <div className="flex flex-col gap-3">
                                <button type="submit" disabled={submitting || otp.length !== 6}
                                    className="group relative w-full py-4 font-cinzel text-sm font-bold tracking-widest text-black uppercase overflow-hidden transition-all duration-300 hover:scale-[1.02] disabled:opacity-60 rounded-xl"
                                    style={{ background: 'linear-gradient(135deg, #C9933A, #D4A654)' }}
                                >
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 animate-shine" />
                                    <span className="relative z-10 flex items-center justify-center gap-2">
                                        {submitting ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                                                Finalizing...
                                            </>
                                        ) : (
                                            <>
                                                <UserPlus size={15} />
                                                Complete Registration
                                            </>
                                        )}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    disabled={countdown > 0 || sendingOtp}
                                    onClick={handleSendOtp}
                                    className="flex items-center justify-center gap-2 py-3 text-xs font-mono uppercase tracking-widest text-amber-500/50 hover:text-amber-400 disabled:opacity-40 transition-colors"
                                >
                                    <RefreshCw size={13} className={sendingOtp ? 'animate-spin' : ''} />
                                    {countdown > 0 ? `Resend OTP in ${countdown}s` : 'Resend Code'}
                                </button>
                            </div>
                        </form>
                    )}

                    <div className="flex items-center gap-4 my-5">
                        <div className="flex-1 h-px bg-amber-900/30" />
                        <span className="text-xs text-amber-700/40 font-mono">OR</span>
                        <div className="flex-1 h-px bg-amber-900/30" />
                    </div>

                    <p className="text-center text-sm text-amber-100/40 font-light">
                        Already have an account?{' '}
                        <button onClick={onGoToLogin} className="text-amber-400/80 hover:text-amber-200 transition-colors font-medium underline underline-offset-2">
                            Sign in
                        </button>
                    </p>
                </div>
            </div>
        </div>
    );
}
