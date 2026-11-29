import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Users, ExternalLink } from 'lucide-react';
import gsap from 'gsap';
import AlumniForm from './AlumniForm';

export default function AlumniPage({ onBack, showToast }) {
    const headerRef = useRef(null);
    const contentRef = useRef(null);
    const [showForm, setShowForm] = useState(false);

    const accentClasses = {
        border: 'border-amber-700/30',
        softBorder: 'border-amber-500/20',
        text: 'text-amber-100',
        muted: 'text-amber-100/60',
        label: 'text-amber-400/80',
        glow: 'from-amber-500/20 via-yellow-400/10 to-transparent',
        panel: 'from-amber-950/50 via-stone-950/60 to-black',
        chip: 'bg-amber-900/30 text-amber-300 border-amber-600/30',
        icon: 'text-amber-400',
        button: 'border-amber-700/40 text-amber-200/90 hover:text-amber-50',
    };

    useEffect(() => {
        const tl = gsap.timeline();

        if (headerRef.current) {
            tl.fromTo(
                headerRef.current,
                { y: -24, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.55, ease: 'power2.out' },
            );
        }

        if (contentRef.current) {
            tl.fromTo(
                contentRef.current,
                { y: 28, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.65, ease: 'power2.out' },
                '-=0.25',
            );
        }
    }, []);

    // NOTE: This could be replaced with the actual link to a google form or alumni portal
    const handleAlumniRegistration = () => {
        setShowForm(true);
    };

    return (
        <div className="relative min-h-screen overflow-hidden bg-black text-white p-safe">
            <div className={`absolute inset-0 bg-gradient-to-br ${accentClasses.panel}`} />
            <div className={`absolute -top-20 left-1/4 h-72 w-72 rounded-full blur-[130px] bg-gradient-to-br ${accentClasses.glow}`} />
            <div className={`absolute bottom-0 right-0 h-80 w-80 rounded-full blur-[140px] bg-gradient-to-tl ${accentClasses.glow}`} />

            <div ref={headerRef} className="relative z-10 flex items-center justify-between border-b border-white/5 px-6 py-4 backdrop-blur-sm">
                <button
                    onClick={onBack}
                    className={`group flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-all hover:bg-white/5 ${accentClasses.button}`}
                >
                    <ArrowLeft size={16} className="transition-transform duration-300 group-hover:-translate-x-1" />
                    <span>Back</span>
                </button>

                <div className="text-right">
                    <p className={`font-cinzel text-lg uppercase tracking-[0.25em] ${accentClasses.text}`}>Alumni Corner</p>
                    <p className={`font-mono text-[10px] uppercase tracking-[0.35em] ${accentClasses.muted}`}>LDCE Connect</p>
                </div>
            </div>

            <div ref={contentRef} className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-12 pb-32">
                <div className="grid grid-cols-1 md:grid-cols-[1fr_2fr] gap-8">
                    {/* Left side: Photo */}
                    <div className="flex flex-col items-center gap-6">
                        <div className={`w-full aspect-[3/4] rounded-2xl border ${accentClasses.border} overflow-hidden relative bg-amber-950/20 flex items-center justify-center p-2 group/img`}>
                            {/* Loading state indicator */}
                            <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none opacity-20">
                                <Users size={48} className="text-amber-500 animate-pulse" />
                            </div>

                            <img
                                src="https://res.cloudinary.com/dfikycmjr/image/upload/f_auto,q_auto,w_800,c_fill,g_face/v1775480075/principal_vhvaou.jpg"
                                alt="Principal"
                                className="w-full h-full object-cover rounded-xl relative z-20 transition-all duration-700 opacity-0"
                                onLoad={(e) => {
                                    e.target.classList.remove('opacity-0');
                                    e.target.classList.add('opacity-100');
                                }}
                                onError={(e) => {
                                    e.target.style.display = 'none';
                                    const fallbackIcon = e.target.parentElement.querySelector('.fallback-icon');
                                    if (fallbackIcon) fallbackIcon.style.display = 'flex';
                                }}
                            />

                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent z-30 pointer-events-none opacity-0 group-hover/img:opacity-100 transition-opacity duration-500" />

                            <div className="fallback-icon absolute inset-0 hidden flex-col items-center justify-center z-0 text-amber-100/30">
                                <Users size={64} className="mb-4 opacity-50" />
                                <p className="font-cinzel text-sm uppercase tracking-widest text-center px-4">Photo of Principal</p>
                            </div>
                        </div>

                        <div className="text-center">
                            <h3 className={`font-cinzel text-xl font-bold ${accentClasses.text}`}>Dr. Nilay N. Bhuptani</h3>
                            <p className={`text-sm tracking-widest uppercase mt-1 ${accentClasses.label}`}>
                                Principal, <br />
                                L.D. College of Engineering
                            </p>
                        </div>
                    </div>

                    {/* Right side: Description */}
                    <div className={`rounded-[28px] border ${accentClasses.border} bg-white/[0.03] p-8 md:p-10 flex flex-col`}>
                        <div className={`mb-6 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs uppercase tracking-[0.3em] ${accentClasses.chip} w-fit`}>
                            <Users size={14} />
                            Message from Principal
                        </div>

                        <h2 className={`font-cinzel text-3xl font-bold md:text-4xl mb-6 ${accentClasses.text}`}>
                            A Legacy of Excellence
                        </h2>

                        <div className={`prose prose-invert max-w-none space-y-6 text-sm md:text-base leading-relaxed ${accentClasses.muted}`}>
                            <p className="font-semibold text-amber-100/80 mb-0">
                                Dear Alumni,
                            </p>
                            <p className="text-justify">
                                It is with great pride and warmth that we invite you to LAKSHYA 2.0, 2026 the flagship technical celebration of L.D. College of Engineering. Since 1948, L.D. College of Engineering has nurtured minds that have gone on to shape technology and society across the globe — and you are the true testament to that legacy.
                            </p>
                            <p className="text-justify">
                                Your experience, insights, and achievements are a source of inspiration for our students. We believe your participation — as a guide, mentor, and connector — can meaningfully shape the next generation of innovators.
                            </p>
                            <p className="text-justify">
                                We warmly invite you to reconnect, participate, and celebrate the enduring spirit of L.D. College of Engineering. Together, let us inspire what comes next.
                            </p>
                            <div className="pt-6 border-t border-white/5">
                                <p className="mb-1 italic opacity-80">Warm regards,</p>
                                <p className={`font-cinzel font-bold text-lg mb-0.5 ${accentClasses.text}`}>
                                    Dr. Nilay N. Bhuptani
                                </p>
                                <p className="text-xs uppercase tracking-[0.2em] font-medium opacity-60 leading-relaxed">
                                    Principal,<br />
                                    L.D. College of Engineering
                                </p>
                            </div>
                        </div>

                        <div className="mt-auto pt-10">
                            <div className="h-px w-full bg-white/10 mb-8" />
                            <div className="flex flex-col gap-8 items-start">
                                <div className="flex-1">
                                    <h4 className={`font-cinzel text-xl ${accentClasses.text}`}>Join us at Lakshya</h4>
                                    <p className={`text-sm mt-2 leading-relaxed ${accentClasses.muted}`}>We cordially invite you to revisit the campus for our annual techfest. Reconnect with the L.D. College of Engineering's spirit and get involved in various ways:</p>
                                    <ul className={`list-disc list-inside mt-3 space-y-1 text-sm ${accentClasses.muted}`}>
                                        <li>Register for a campus visit</li>
                                        <li>Register to attend inauguration and closing ceremony</li>
                                        <li>Participate as an event judge, speaker or mentor</li>
                                        <li>Donate or Sponsor to support technical events</li>

                                    </ul>
                                </div>

                                <button
                                    onClick={handleAlumniRegistration}
                                    className={`group flex shrink-0 items-center justify-center gap-3 whitespace-nowrap rounded-lg px-8 py-4 font-cinzel text-sm font-bold uppercase tracking-widest transition-all duration-300 hover:scale-105 active:scale-95 bg-amber-500 text-black`}
                                >
                                    <span>Get Involved</span>
                                    <ExternalLink size={16} className="transition-transform group-hover:translate-x-1" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {showForm && (
                <AlumniForm
                    onClose={() => setShowForm(false)}
                    showToast={showToast}
                />
            )}
        </div>
    );
}
