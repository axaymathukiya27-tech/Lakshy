import { useState } from 'react';
import { BookOpen, Users, Award, Building2, ChevronRight } from 'lucide-react';
import { usePageReveal } from '../lib/usePageReveal';
import Particles from './Particles.jsx';

const CARDS = [
    {
        icon: Building2,
        title: 'About LDCE',
        tag: 'Est. 1948',
        description: 'L.D. College of Engineering (LDCE), established in 1948, is one of Gujarat\'s premier government engineering institutions with a rich legacy of academic excellence and innovation. Located in Navrangpura, Ahmedabad, LDCE has grown from three foundational branches to a multidisciplinary institute offering diverse undergraduate and postgraduate programs.',
        extra: 'Affiliated with Gujarat Technological University, administered by the Directorate of Technical Education.',
    },
    {
        icon: BookOpen,
        title: 'About Lakshya',
        tag: 'Legacy of Innovation',
        description: 'Lakshya 2026 is the flagship technical fest of L.D. College of Engineering, designed to transform ideas into impact. Rooted in LD\'s institutional history, Lakshya provides a dynamic platform for technical competitions, hackathons, project expos, and interdisciplinary events that go beyond classroom learning.',
        extra: 'More than just a fest — Lakshya is a movement carrying LD\'s lineage into a future driven by technology, collaboration, and innovation.',
    },
    {
        icon: Users,
        title: '78 Years of Excellence',
        tag: 'Student Community',
        description: 'With a vibrant student community of over 6,000+ learners, LDCE continues to shape skilled engineers, innovators, and leaders who contribute significantly to technology and society. The institute bridges academia and industry through expert talks, workshops, seminars, and industrial collaborations.',
        extra: 'Strong academic foundation, research culture, and deep industry engagement.',
    },
    {
        icon: Award,
        title: 'LDCE Alumni Association',
        tag: 'Global Network',
        description: 'The LDCE Alumni Association serves as a vibrant and enduring link between L.D. College of Engineering and its distinguished alumni community spread across the globe. Over the decades, LDCE alumni have excelled in government services, MNCs, entrepreneurship, research, and academia.',
        extra: 'Guest lectures, mentorship initiatives, scholarships, and industry collaborations — a thriving legacy.',
    },
];

export default function About({ onNavigate }) {
    const reveal = usePageReveal([350, 750, 1100, 1450]);
    const [hovered, setHovered] = useState(null);


    return (
        <div className="relative w-full h-full flex items-start justify-center overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-stone-950/40 via-black/20 to-amber-950/15 parchment-texture" />
            <div className="absolute inset-0 saturate-[1.75] contrast-[1.25]">
                <Particles customOpacity="opacity-100" simple={true} />
            </div>

            <div className="relative z-10 max-w-7xl w-full overflow-y-auto overflow-x-hidden max-h-screen scrollbar-custom px-6 pt-10 pb-32 md:px-12 md:py-16">
                <div className={`text-center mb-10 md:mb-14 transition-all duration-1000 ${reveal >= 1 ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
                    <p className="font-oxanium text-amber-400 text-[10px] md:text-xs tracking-[0.4em] md:tracking-[0.5em] uppercase mb-4 drop-shadow-md">The Story</p>
                    <div className="inline-block relative mb-4">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-amber-500/15 to-transparent blur-xl" />
                        <h2 className="relative font-oxanium text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight bg-gradient-to-br from-amber-100 via-amber-300 to-amber-500 bg-clip-text text-transparent drop-shadow-lg">
                            The Legacy
                        </h2>
                    </div>
                    <div className="h-px w-32 md:w-48 mx-auto bg-gradient-to-r from-transparent via-amber-600/50 to-transparent" />
                    <p className="text-sm md:text-lg text-amber-100/60 font-light max-w-2xl mx-auto leading-relaxed mt-6 font-playfair italic px-4">
                        78 years of shaping engineers, innovators, and leaders who define the future of technology.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
                    {CARDS.map((card, index) => {
                        const Icon = card.icon;
                        const isHovered = hovered === index;
                        return (
                            <div
                                key={index}
                                className={`group relative overflow-hidden cursor-pointer transition-all duration-700 ${reveal >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-16 opacity-0'}`}
                                style={{ transitionDelay: `${index * 100}ms` }}
                                onMouseEnter={() => setHovered(index)}
                                onMouseLeave={() => setHovered(null)}
                            >
                                <div className="absolute inset-0" style={{
                                    background: 'linear-gradient(135deg, rgba(26,14,0,0.4) 0%, rgba(42,21,0,0.5) 40%, rgba(13,8,0,0.6) 100%)'
                                }} />
                                <div className={`absolute inset-0 rounded transition-all duration-700 ${isHovered ? 'bg-amber-900/15' : 'bg-transparent'}`} />
                                <div className="absolute inset-0 border border-amber-900/25 rounded group-hover:border-amber-500/50 transition-colors duration-500" />

                                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none overflow-hidden rounded">
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-amber-500/6 to-transparent animate-shine" />
                                </div>

                                <div className="absolute top-2 left-2 w-4 h-4 border-t border-l border-amber-700/30" />
                                <div className="absolute top-2 right-2 w-4 h-4 border-t border-r border-amber-700/30" />
                                <div className="absolute bottom-2 left-2 w-4 h-4 border-b border-l border-amber-700/30" />
                                <div className="absolute bottom-2 right-2 w-4 h-4 border-b border-r border-amber-700/30" />

                                <div className="relative p-6 md:p-8">
                                    <div className="flex flex-col md:flex-row items-center md:items-start gap-4 md:gap-5">
                                        <div className="flex-shrink-0 relative mx-auto md:mx-0">
                                            <div className={`absolute inset-0 bg-amber-500/20 rounded blur-md transition-all duration-500 ${isHovered ? 'blur-lg opacity-100' : 'opacity-0'}`} />
                                            <div className="relative w-14 h-14 bg-gradient-to-br from-amber-700/20 to-amber-900/30 rounded border border-amber-700/30 group-hover:border-amber-500/50 flex items-center justify-center transition-all duration-500">
                                                <Icon size={24} className="text-amber-400/80 group-hover:text-amber-300 transition-colors" />
                                            </div>
                                        </div>

                                        <div className="flex-1 min-w-0 text-center md:text-left">
                                            <div className="flex flex-col md:flex-row items-center md:items-center gap-1 md:gap-3 mb-2">
                                                <h3 className="font-cinzel text-lg font-semibold text-amber-100 group-hover:text-amber-50 transition-colors">
                                                    {card.title}
                                                </h3>
                                                <span className="text-xs font-cinzel text-amber-600/50 tracking-widest shrink-0">{card.tag}</span>
                                            </div>
                                            <div className="h-px bg-gradient-to-r from-amber-700/30 to-transparent mb-4" />
                                            <p className="text-amber-100/60 text-[13px] md:text-sm leading-6 md:leading-relaxed font-light mb-3 text-center md:text-left">{card.description}</p>
                                            <p className="text-amber-500/50 text-[11px] md:text-xs italic font-playfair text-center md:text-left">{card.extra}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className={`text-center transition-all duration-1000 ${reveal >= 4 ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
                    <button
                        onClick={() => onNavigate(2)}
                        className="group relative inline-flex items-center gap-3 px-10 py-4 font-cinzel text-sm font-semibold tracking-widest text-amber-300 uppercase border border-amber-700/40 hover:border-amber-500/70 overflow-hidden transition-all duration-400 hover:scale-105"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-amber-900/20 to-stone-900/20 group-hover:from-amber-800/30 group-hover:to-stone-800/30 transition-all duration-300" />
                        <span className="relative z-10">Explore the Events</span>
                        <ChevronRight size={16} className="relative z-10 group-hover:translate-x-1 transition-transform" />
                    </button>
                    <br />
                    <br />
                    <br />
                </div>
            </div>

            {/* Desktop footer only */}
            <div className="hidden md:flex absolute bottom-6 left-8 right-8 justify-between items-center text-amber-100/70 font-bold text-xs font-cinzel tracking-widest ">
                <span>CHAPTER I</span>
                <span>THE LEGACY</span>
            </div>
        </div>
    );
}
