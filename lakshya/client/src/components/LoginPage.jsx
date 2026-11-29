import { useState, useEffect, useRef } from 'react';
import { Mail, Lock, Eye, EyeOff, LogIn, ArrowLeft, KeyRound, ShieldCheck, RotateCcw, CheckCircle2 } from 'lucide-react';
import gsap from 'gsap';
import { authLogin, setToken, authForgotPassword, authVerifyResetOtp, authResetPassword } from '../api';

// ── Forgot Password Flow (3 steps: email → otp → new password) ──────────────
function ForgotPasswordFlow({ onBack }) {
    const [step, setStep] = useState('email'); // 'email' | 'otp' | 'password' | 'done'
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPwd, setShowPwd] = useState(false);
    const [showConfirmPwd, setShowConfirmPwd] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const cardRef = useRef(null);

    const animateIn = () => {
        if (cardRef.current) {
            gsap.fromTo(cardRef.current,
                { y: 20, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.4, ease: 'power2.out' }
            );
        }
    };

    useEffect(() => { animateIn(); }, [step]);

    const handleSendOtp = async (e) => {
        e.preventDefault();
        setError(''); setInfo('');
        if (!email.trim()) { setError('Please enter your email address.'); return; }
        setLoading(true);
        try {
            await authForgotPassword({ email: email.trim().toLowerCase() });
            setInfo('OTP sent! Check your email inbox.');
            setStep('otp');
        } catch (err) {
            setError(err.message || 'Failed to send OTP. Please try again.');
        } finally { setLoading(false); }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setError('');
        if (!otp.trim() || otp.length !== 6) { setError('Please enter the 6-digit OTP.'); return; }
        
        setLoading(true);
        try {
            await authVerifyResetOtp({ email: email.trim().toLowerCase(), otp: otp.trim() });
            setStep('password');
        } catch (err) {
            setError(err.message || 'Verification failed. Please check the OTP.');
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        setError('');
        if (!newPassword || newPassword.length < 8) { setError('Password must be at least 8 characters.'); return; }
        if (newPassword !== confirmPassword) { setError('Passwords do not match.'); return; }
        setLoading(true);
        try {
            await authResetPassword({ email: email.trim().toLowerCase(), otp: otp.trim(), newPassword });
            setStep('done');
        } catch (err) {
            setError(err.message || 'Failed to reset password. Please try again.');
            // If OTP was wrong, go back to OTP step
            if (err.message?.toLowerCase().includes('incorrect') || err.message?.toLowerCase().includes('otp')) {
                setStep('otp');
            }
        } finally { setLoading(false); }
    };

    return (
        <div ref={cardRef} className="w-full max-w-md">
            {/* Done state */}
            {step === 'done' && (
                <div className="text-center">
                    <div className="w-16 h-16 rounded-full bg-green-900/30 border border-green-700/40 flex items-center justify-center mx-auto mb-6">
                        <CheckCircle2 size={32} className="text-green-400" />
                    </div>
                    <h2 className="font-oxanium text-2xl font-bold text-green-300 mb-2">Password Reset!</h2>
                    <p className="text-blue-100/50 text-sm mb-8">Your password has been updated successfully. You can now log in.</p>
                    <button onClick={onBack}
                        className="w-full py-4 font-cinzel text-sm font-bold tracking-widest text-black uppercase rounded-xl transition-all hover:scale-[1.02]"
                        style={{ background: 'linear-gradient(135deg, #3B82F6, #06B6D4)' }}>
                        Back to Login
                    </button>
                </div>
            )}

            {/* Step: Email */}
            {step === 'email' && (
                <>
                    <div className="text-center mb-8">
                        <div className="w-14 h-14 rounded-full bg-blue-900/30 border border-blue-700/40 flex items-center justify-center mx-auto mb-4">
                            <KeyRound size={24} className="text-blue-400" />
                        </div>
                        <h2 className="font-oxanium text-2xl font-bold text-blue-200 mb-1">Forgot Password</h2>
                        <p className="text-blue-100/40 text-sm">Enter your registered email to receive a reset OTP</p>
                    </div>
                    <form onSubmit={handleSendOtp} className="space-y-4">
                        <div className="group relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-500/50 group-focus-within:text-blue-400 transition-colors z-10" size={17} />
                            <input
                                type="email" value={email} onChange={e => setEmail(e.target.value)}
                                placeholder="Registered Email Address"
                                required autoFocus
                                className="w-full pl-11 pr-5 py-4 bg-black/40 border border-blue-900/30 rounded-xl text-blue-100 placeholder-blue-100/30 focus:border-blue-500/60 focus:outline-none focus:ring-1 focus:ring-blue-500/20 transition-all duration-300 backdrop-blur-sm font-light text-sm"
                            />
                        </div>
                        {error && <div className="text-red-400/80 text-xs font-mono bg-red-950/30 border border-red-800/30 rounded-lg px-4 py-3">⚠ {error}</div>}
                        <button type="submit" disabled={loading}
                            className="group relative w-full py-4 font-cinzel text-sm font-bold tracking-widest text-black uppercase overflow-hidden transition-all duration-300 hover:scale-[1.02] disabled:opacity-60 rounded-xl"
                            style={{ background: 'linear-gradient(135deg, #3B82F6, #06B6D4)' }}>
                            <span className="relative z-10 flex items-center justify-center gap-2">
                                {loading ? <><div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />Sending OTP...</> : 'Send OTP'}
                            </span>
                        </button>
                        <button type="button" onClick={onBack} className="w-full text-center text-blue-400/60 hover:text-blue-300 text-sm transition-colors mt-2">
                            ← Back to Login
                        </button>
                    </form>
                </>
            )}

            {/* Step: OTP */}
            {step === 'otp' && (
                <>
                    <div className="text-center mb-8">
                        <div className="w-14 h-14 rounded-full bg-blue-900/30 border border-blue-700/40 flex items-center justify-center mx-auto mb-4">
                            <ShieldCheck size={24} className="text-blue-400" />
                        </div>
                        <h2 className="font-oxanium text-2xl font-bold text-blue-200 mb-1">Verify OTP</h2>
                        <p className="text-blue-100/40 text-sm">Enter the 6-digit code sent to</p>
                        <p className="text-blue-300/70 text-sm font-mono mt-1">{email}</p>
                    </div>
                    {info && <div className="text-green-400/80 text-xs font-mono bg-green-950/30 border border-green-800/30 rounded-lg px-4 py-3 mb-4">✓ {info}</div>}
                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                        <input
                            type="text" value={otp}
                            onChange={e => { setOtp(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
                            placeholder="000000" maxLength={6} autoFocus
                            className="w-full px-4 py-4 bg-black/60 border border-blue-700/50 rounded-xl text-blue-100 text-center tracking-[0.6em] text-2xl focus:border-blue-500 focus:outline-none font-mono placeholder-blue-900/50 shadow-inner"
                        />
                        {error && <div className="text-red-400/80 text-xs font-mono bg-red-950/30 border border-red-800/30 rounded-lg px-4 py-3">⚠ {error}</div>}
                        <button type="submit" disabled={otp.length !== 6}
                            className="group relative w-full py-4 font-cinzel text-sm font-bold tracking-widest text-black uppercase overflow-hidden transition-all duration-300 hover:scale-[1.02] disabled:opacity-50 rounded-xl"
                            style={{ background: 'linear-gradient(135deg, #3B82F6, #06B6D4)' }}>
                            <span className="relative z-10">Verify OTP</span>
                        </button>
                        <button type="button" onClick={handleSendOtp} disabled={loading}
                            className="w-full text-center text-blue-400/60 hover:text-blue-300 text-xs transition-colors flex items-center justify-center gap-1 mt-1">
                            <RotateCcw size={12} /> Resend OTP
                        </button>
                    </form>
                </>
            )}

            {/* Step: New Password */}
            {step === 'password' && (
                <>
                    <div className="text-center mb-8">
                        <div className="w-14 h-14 rounded-full bg-blue-900/30 border border-blue-700/40 flex items-center justify-center mx-auto mb-4">
                            <Lock size={24} className="text-blue-400" />
                        </div>
                        <h2 className="font-oxanium text-2xl font-bold text-blue-200 mb-1">Set New Password</h2>
                        <p className="text-blue-100/40 text-sm">Choose a strong password for your account</p>
                    </div>
                    <form onSubmit={handleResetPassword} className="space-y-4">
                        <div className="group relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-500/50 group-focus-within:text-blue-400 transition-colors z-10" size={17} />
                            <input
                                type={showPwd ? 'text' : 'password'} value={newPassword}
                                onChange={e => setNewPassword(e.target.value)}
                                placeholder="New Password (min 8 chars)" autoFocus
                                className="w-full pl-11 pr-12 py-4 bg-black/40 border border-blue-900/30 rounded-xl text-blue-100 placeholder-blue-100/30 focus:border-blue-500/60 focus:outline-none focus:ring-1 focus:ring-blue-500/20 transition-all duration-300 backdrop-blur-sm font-light text-sm"
                            />
                            <button type="button" onClick={() => setShowPwd(v => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-500/40 hover:text-blue-400 transition-colors">
                                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                        <div className="group relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-500/50 group-focus-within:text-blue-400 transition-colors z-10" size={17} />
                            <input
                                type={showConfirmPwd ? 'text' : 'password'} value={confirmPassword}
                                onChange={e => setConfirmPassword(e.target.value)}
                                placeholder="Confirm New Password"
                                className="w-full pl-11 pr-12 py-4 bg-black/40 border border-blue-900/30 rounded-xl text-blue-100 placeholder-blue-100/30 focus:border-blue-500/60 focus:outline-none focus:ring-1 focus:ring-blue-500/20 transition-all duration-300 backdrop-blur-sm font-light text-sm"
                            />
                            <button type="button" onClick={() => setShowConfirmPwd(v => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-500/40 hover:text-blue-400 transition-colors">
                                {showConfirmPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                        {error && <div className="text-red-400/80 text-xs font-mono bg-red-950/30 border border-red-800/30 rounded-lg px-4 py-3">⚠ {error}</div>}
                        <button type="submit" disabled={loading}
                            className="group relative w-full py-4 font-cinzel text-sm font-bold tracking-widest text-black uppercase overflow-hidden transition-all duration-300 hover:scale-[1.02] disabled:opacity-60 rounded-xl"
                            style={{ background: 'linear-gradient(135deg, #3B82F6, #06B6D4)' }}>
                            <span className="relative z-10 flex items-center justify-center gap-2">
                                {loading ? <><div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />Resetting...</> : 'Reset Password'}
                            </span>
                        </button>
                    </form>
                </>
            )}
        </div>
    );
}

// ── Main Login Page ──────────────────────────────────────────────────────────
export default function LoginPage({ onBack, onLoginSuccess, onGoToSignUp, registrationStatus }) {
    const [form, setForm] = useState({ email: '', password: '' });
    const [showPwd, setShowPwd] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [showForgot, setShowForgot] = useState(false);
    const cardRef = useRef(null);
    const headerRef = useRef(null);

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
    }, []);

    // Animate card when toggling forgot password
    const switchTo = (forgot) => {
        if (cardRef.current) {
            gsap.to(cardRef.current, {
                opacity: 0, y: 12, duration: 0.2, ease: 'power1.in',
                onComplete: () => {
                    setShowForgot(forgot);
                    gsap.fromTo(cardRef.current,
                        { y: -12, opacity: 0 },
                        { y: 0, opacity: 1, duration: 0.35, ease: 'power2.out' }
                    );
                }
            });
        } else {
            setShowForgot(forgot);
        }
    };

    const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async e => {
        e.preventDefault();
        setError('');
        if (!form.email || !form.password) { setError('Please fill in all fields.'); return; }
        setSubmitting(true);
        try {
            const res = await authLogin({ email: form.email, password: form.password });
            setToken(res.data.token);
            onLoginSuccess && onLoginSuccess(res.data.user);
        } catch (err) {
            setError(err.message || 'Login failed. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="relative w-full h-full flex flex-col overflow-hidden">
            {/* Background */}
            <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(5,0,20,0.5) 0%, rgba(0,8,30,0.35) 50%, rgba(0,5,16,0.5) 100%)' }} />
            <div className="absolute top-1/4 right-1/3 w-[500px] h-[500px] rounded-full blur-[160px] pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(80,0,200,0.08), transparent)' }} />
            <div className="absolute bottom-1/4 left-1/3 w-96 h-96 rounded-full blur-[120px] pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(0,80,255,0.07), transparent)' }} />

            {/* Scanline */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-[0.025]">
                <div className="absolute left-0 right-0 h-12 bg-gradient-to-b from-transparent via-blue-400 to-transparent animate-scanline" />
            </div>

            {/* Header */}
            <div ref={headerRef} className="relative z-20 flex items-center justify-between px-6 py-4 border-b border-white/5">
                <button
                    onClick={showForgot ? () => switchTo(false) : onBack}
                    className="group flex items-center gap-2 px-4 py-2 rounded text-sm font-cinzel tracking-wider uppercase transition-all duration-300 border border-blue-700/40 text-blue-300/80 hover:text-blue-100 hover:bg-white/5"
                >
                    <ArrowLeft size={16} className="transition-transform duration-300 group-hover:-translate-x-1" />
                    <span>{showForgot ? 'Login' : 'Back'}</span>
                </button>
                <span className="font-mono text-xs tracking-widest uppercase text-blue-700/50">
                    {showForgot ? 'Password Reset' : 'Authentication'}
                </span>
            </div>

            {/* Card */}
            <div className="relative z-10 flex-1 flex items-center justify-center px-4 py-8 pb-32">
                <div ref={cardRef} className="w-full max-w-md">
                    {showForgot ? (
                        <ForgotPasswordFlow onBack={() => switchTo(false)} />
                    ) : (
                        <>
                            <div className="text-center mb-10">
                                <p className="font-mono text-blue-500/50 text-xs tracking-[0.4em] uppercase mb-3">Lakshya 2026</p>
                                <h1 className="font-oxanium text-4xl font-bold bg-gradient-to-r from-blue-300 via-cyan-200 to-blue-400 bg-clip-text text-transparent mb-2 drop-shadow-md">
                                    Welcome Back
                                </h1>
                                <div className="h-px w-40 mx-auto bg-gradient-to-r from-transparent via-blue-500/40 to-transparent mt-3" />
                                <p className="text-blue-100/40 text-sm mt-3 font-light">Sign in to access your dashboard</p>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="group relative">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-500/50 group-focus-within:text-blue-400 transition-colors z-10" size={17} />
                                    <input
                                        type="email" name="email" value={form.email} onChange={handleChange}
                                        placeholder="Email Address"
                                        required
                                        className="w-full pl-11 pr-5 py-4 bg-black/40 border border-blue-900/30 rounded-xl text-blue-100 placeholder-blue-100/30 focus:border-blue-500/60 focus:outline-none focus:ring-1 focus:ring-blue-500/20 transition-all duration-300 backdrop-blur-sm font-light text-sm"
                                    />
                                </div>

                                <div className="group relative">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-500/50 group-focus-within:text-blue-400 transition-colors z-10" size={17} />
                                    <input
                                        type={showPwd ? 'text' : 'password'} name="password" value={form.password} onChange={handleChange}
                                        placeholder="Password"
                                        required
                                        className="w-full pl-11 pr-12 py-4 bg-black/40 border border-blue-900/30 rounded-xl text-blue-100 placeholder-blue-100/30 focus:border-blue-500/60 focus:outline-none focus:ring-1 focus:ring-blue-500/20 transition-all duration-300 backdrop-blur-sm font-light text-sm"
                                    />
                                    <button type="button" onClick={() => setShowPwd(v => !v)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-500/40 hover:text-blue-400 transition-colors">
                                        {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>

                                {/* Forgot Password link */}
                                <div className="flex justify-end">
                                    <button type="button" onClick={() => switchTo(true)}
                                        className="text-blue-400/60 hover:text-blue-300 text-xs transition-colors underline underline-offset-2">
                                        Forgot password?
                                    </button>
                                </div>

                                {error && (
                                    <div className="text-red-400/80 text-xs font-mono bg-red-950/30 border border-red-800/30 rounded-lg px-4 py-3">
                                        ⚠ {error}
                                    </div>
                                )}

                                <button type="submit" disabled={submitting}
                                    className="group relative w-full py-4 font-cinzel text-sm font-bold tracking-widest text-black uppercase overflow-hidden transition-all duration-300 hover:scale-[1.02] disabled:opacity-60 rounded-xl"
                                    style={{ background: 'linear-gradient(135deg, #3B82F6, #06B6D4, #3B82F6)', backgroundSize: '200%' }}
                                >
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 animate-shine" />
                                    <span className="relative z-10 flex items-center justify-center gap-2">
                                        {submitting ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                                                Signing In...
                                            </>
                                        ) : (
                                            <>
                                                <LogIn size={15} />
                                                Sign In
                                            </>
                                        )}
                                    </span>
                                </button>
                            </form>

                            <div className="flex items-center gap-4 my-6">
                                <div className="flex-1 h-px bg-blue-900/30" />
                                <span className="text-xs text-blue-700/40 font-mono">OR</span>
                                <div className="flex-1 h-px bg-blue-900/30" />
                            </div>

                            <p className="text-center text-sm text-blue-100/40 font-light">
                                Don't have an account?{' '}
                                <button onClick={onGoToSignUp} className="text-blue-400/80 hover:text-blue-200 transition-colors font-medium underline underline-offset-2">
                                    Create one
                                </button>
                            </p>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
