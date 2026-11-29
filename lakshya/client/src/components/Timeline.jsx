import { useEffect, useState, useRef } from 'react';
import { Calendar, MapPin, X, Clock, Globe } from 'lucide-react';
import { usePageReveal } from '../lib/usePageReveal';
import Meteors from './ui/meteors';

const TimelineItem = ({ event, index, activeDay, onClick }) => {
    const itemRef = useRef(null);
    const [dynamicEra, setDynamicEra] = useState(activeDay === 0 ? 'heritage' : activeDay === 2 ? 'modern' : 'heritage');

    useEffect(() => {
        const updateEra = () => {
            if (!itemRef.current) return;
            const rect = itemRef.current.getBoundingClientRect();
            const xMid = rect.left + rect.width / 2;
            const yMid = rect.top + rect.height / 2;

            const screenWidth = window.innerWidth;
            const screenHeight = window.innerHeight;
            const tan8 = Math.tan(8 * Math.PI / 180);
            const lineXAtY = screenWidth / 2 - (yMid - screenHeight / 2) * tan8;

            setDynamicEra(xMid < lineXAtY ? 'heritage' : 'modern');
        };

        updateEra();
        const scrollContainer = itemRef.current?.closest('.overflow-y-auto');

        window.addEventListener('resize', updateEra);
        if (scrollContainer) {
            scrollContainer.addEventListener('scroll', updateEra);
        }

        const timers = [
            setTimeout(updateEra, 100),
            setTimeout(updateEra, 500),
            setTimeout(updateEra, 1000)
        ];

        return () => {
            window.removeEventListener('resize', updateEra);
            if (scrollContainer) {
                scrollContainer.removeEventListener('scroll', updateEra);
            }
            timers.forEach(clearTimeout);
        };
    }, [activeDay]);

    const isHeritage = dynamicEra === 'heritage';

    return (
        <div
            ref={itemRef}
            className="group relative transition-all duration-500 cursor-pointer"
            style={{ animationDelay: `${index * 60}ms` }}
            onClick={() => onClick && onClick(event)}
        >
            <div className={`absolute left-0 top-0 bottom-0 w-px transition-colors duration-700 ${isHeritage ? 'bg-gradient-to-b from-amber-500/30 via-amber-500/10 to-transparent' : 'bg-gradient-to-b from-blue-500/30 via-blue-500/10 to-transparent'}`} />

            <div className={`absolute left-0 top-6 w-2.5 h-2.5 rounded-full -translate-x-[5px] transition-all duration-500 group-hover:scale-150 ${isHeritage ? 'bg-amber-500' : 'bg-blue-500'}`}>
                <div className={`absolute inset-0 rounded-full animate-ping opacity-50 ${isHeritage ? 'bg-amber-500' : 'bg-blue-500'}`} />
            </div>

            <div className="ml-6 sm:ml-8 relative">
                <div className={`absolute inset-0 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${isHeritage ? 'bg-gradient-to-r from-amber-900/10 to-transparent' : 'bg-gradient-to-r from-blue-900/10 to-transparent'}`} />
                <div className={`relative p-3 sm:p-4 border rounded transition-all duration-500 backdrop-blur-sm ${isHeritage
                    ? 'glass-heritage border-amber-900/20 group-hover:border-amber-700/40'
                    : 'glass-neon border-blue-900/20 group-hover:border-blue-700/40'
                    }`}>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-6">
                        <div className="flex flex-col sm:flex-row sm:items-center flex-1 gap-1 sm:gap-4">
                            <span className={`font-mono text-xs sm:text-sm shrink-0 transition-colors duration-500 ${isHeritage ? 'text-amber-400/90' : 'text-blue-400/80'}`}>
                                {event.time}
                            </span>
                            <div className="hidden sm:block w-px h-4 bg-white/10" />
                            <div className="flex-1">
                                <h3 className={`font-cinzel text-base sm:text-lg font-semibold transition-colors duration-500 ${isHeritage ? 'text-amber-100 group-hover:text-amber-50' : 'text-blue-100 group-hover:text-blue-50'}`}>
                                    {event.title}
                                </h3>
                                <p className={`text-xs sm:text-sm font-light mt-0.5 transition-colors duration-500 ${isHeritage ? 'text-amber-100/50' : 'text-blue-100/50'}`}>
                                    {event.description}
                                </p>
                            </div>
                        </div>
                        <div className={`shrink-0 self-end sm:self-center opacity-0 sm:group-hover:opacity-100 transition-opacity text-xs sm:text-sm font-mono px-2 py-1 rounded border ${isHeritage ? 'text-amber-400/60 border-amber-800/30' : 'text-blue-400/60 border-blue-800/30'}`}>
                            Details →
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Schedule Modal popup
const ScheduleModal = ({ event, dayLabel, onClose }) => {
    if (!event) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center px-4"
            onClick={e => e.target === e.currentTarget && onClose()}
            onWheel={e => e.stopPropagation()}
            onTouchStart={e => e.stopPropagation()}
            onTouchMove={e => e.stopPropagation()}
        >
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
            <div
                className="relative z-10 w-full max-w-lg rounded-2xl border border-amber-800/20 overflow-hidden animate-scale-in"
                style={{ background: 'linear-gradient(135deg, rgba(20,10,0,0.97), rgba(10,5,0,0.98))' }}
            >
                {/* Modal header */}
                <div className="flex items-start justify-between p-6 border-b border-white/5">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-900/30 border border-amber-700/30 flex items-center justify-center">
                            <Clock size={18} className="text-amber-400" />
                        </div>
                        <div>
                            <h3 className="font-cinzel text-xl text-amber-100 font-bold">{event.title}</h3>
                            <p className="font-mono text-amber-500/60 text-xs mt-0.5">{event.time}</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 flex items-center justify-center rounded-lg border border-amber-900/30 text-amber-500/60 hover:text-amber-300 hover:border-amber-700/40 transition-all"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Modal body */}
                <div className="p-6 space-y-4">
                    <div>
                        <p className="text-xs font-mono uppercase tracking-widest text-amber-600/50 mb-2">Event Description</p>
                        <p className="text-amber-100/75 text-sm leading-relaxed font-light">{event.description}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-amber-900/20 bg-amber-950/20 p-4">
                            <div className="flex items-center gap-2 mb-2">
                                <Clock size={13} className="text-amber-400" />
                                <span className="text-xs text-amber-600/50 uppercase tracking-wider">Start Time</span>
                            </div>
                            <p className="text-amber-100 font-mono text-lg font-semibold">{event.time}</p>
                        </div>
                        <div className="rounded-xl border border-amber-900/20 bg-amber-950/20 p-4">
                            <div className="flex items-center gap-2 mb-2">
                                <Calendar size={13} className="text-amber-400" />
                                <span className="text-xs text-amber-600/50 uppercase tracking-wider">Day</span>
                            </div>
                            <p className="text-amber-100 font-cinzel text-sm font-semibold">{dayLabel}</p>
                        </div>
                    </div>

                    {event.venue && (
                        <div className="rounded-xl border border-amber-900/20 bg-amber-950/20 p-4">
                            <div className="flex items-center gap-2 mb-2">
                                <MapPin size={13} className="text-amber-400" />
                                <span className="text-xs text-amber-600/50 uppercase tracking-wider">Venue</span>
                            </div>
                            <p className="text-amber-100 text-sm">{event.venue}</p>
                        </div>
                    )}
                    {event.title.includes('Hackathon') && (
                        <div className="col-span-full">
                            <a
                                href="https://tarkshaastra.lakshyaldce.in/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full flex items-center justify-center gap-2 py-3 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-400 font-bold hover:bg-amber-500/30 transition-all text-sm font-cinzel tracking-widest"
                            >
                                <Globe size={16} /> VISIT OFFICIAL WEBSITE
                            </a>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default function Timeline({ onNavigate }) {
    const [activeDay, setActiveDay] = useState(0);
    const reveal = usePageReveal([400]);
    const [selectedEvent, setSelectedEvent] = useState(null);

    const schedule = [  //changes cap
        {
            day: 'Day 1', label: 'THE IGNITION', date: 'April 18, 2026',
            color: 'from-amber-600 to-blue-800',
            dotColor: 'bg-gradient-to-br from-amber-500 to-blue-600',
            events: [
                { time: '09:00 AM Onwards', title: 'Opening Ceremony', description: 'The official inauguration of Lakshya Fest 2026, featuring keynote addresses and event highlights.', venue: 'TPO (Aryabhatta Hall)' },
                { time: '11:00 AM Onwards', title: 'Digital Twin Workshop', description: 'Dive into Digital Twin architecture, IT & OT integration, and real-world case studies across Smart Cities, Infrastructure, and Manufacturing using Autodesk Tandem and Unity Industry.', venue: '2006 Annexe' },

                { time: '11:00 AM Onwards', title: 'ChemVista', description: 'ChemVista is a creative technical competition where participants visually communicate powerful engineering and sustainability themes through impactful posters.', venue: '12113 Block 12' },
                { time: '11:00 AM Onwards', title: 'ChemQuest', description: 'ChemQuest is a multi-round technical quiz designed to test core chemical engineering knowledge and quick-thinking ability.', venue: '12116 Block 12' },

                { time: '11:00 AM Onwards', title: 'Structural survival', description: 'A hands-on engineering challenge where teams must design and construct a bridge model using simple materials, which will be tested with increasing loads until failure.', venue: 'CT lab Block 6' },
                { time: '11:00 AM Onwards', title: 'Circuit Debugging', description: 'A two-round electronics challenge where teams first simulate and debug circuits digitally, then physically build and verify the same circuit on a breadboard.', venue: 'BEE lab Block 2' },
                { time: '11:00 AM Onwards', title: 'Aero-Struct Challenges', description: 'A two-round engineering design showdown where teams first build a load-bearing chassis from popsicle sticks and cardboard, then craft an aerodynamic body.', venue: 'V.J. Jani Hall Block 5' },

                { time: '11:00 AM Onwards', title: 'Civil Chaos', description: 'A two-round challenge where teams first create a meme highlighting a real civil zengineering problem, then develop a technical poster proposing an innovative solution.', venue: 'Room 259 C Block 2' },
                { time: '11:00 AM Onwards', title: 'Youth Parliament', description: 'A dynamic platform that brings together young minds to engage in meaningful discussion on national, social and policy-related issues.', venue: 'Ramanujan Hall' },
                { time: '11:00 AM Onwards', title: 'Pitch the Idea', description: 'Teams pitch their startup ideas to a panel of judges. Presentations are evaluated on innovation, feasibility, market potential, and delivery.', venue: 'GD Room ' },

                { time: '12:00 PM Onwards', title: 'Space Talks', description: 'SpaceTalks Live is an interactive podcast-style session featuring distinguished industry professionals and technical experts.', venue: 'Aryabhatta Hall' },
                { time: '12:00 PM Onwards', title: '24 Hours Hackathon', description: 'A flagship event where innovators collaborate to build impactful solutions within 24 hours. Participants work in teams to transform ideas into prototypes.', venue: 'Block 12' },
                { time: '12:00 PM Onwards', title: 'VR Game Zone [Tech]', description: 'Step into the future with Meta Quest VR headsets and experience immersive virtual reality gaming like never before.', venue: 'GTU GD Room - Room 1013' },
                { time: '12:00 PM Onwards', title: 'Filter Fusion', description: 'This sustainability-driven technical event challenges participants to design and develop functional filtration systems using discarded and recyclable materials.', venue: 'Room 12411 Block 12' },
                { time: '12:00 PM Onwards', title: 'Rapid CAD Arena', description: 'A high-intensity CAD design challenge where participants convert engineering requirements into precise digital models under strict time limits.', venue: '514 Mechanical workshop' },
                { time: '12:00 PM Onwards', title: 'PromptCraft', description: 'A three-level artificial intelligence competition designed to test precision, creativity, and strategic thinking in prompt engineering.', venue: 'Room 811 - 812' },

                { time: '01:00 PM Onwards', title: 'Roborush', description: 'Engineer FPV-enabled robots and guide them through an intense obstacle course filled with ramps, tunnels, sharp turns, and barriers.', venue: 'Cricket Ground' },
                { time: '01:00 PM Onwards', title: 'Short film generation', description: 'Craft compelling short films in minutes using AI tools — from script to screen, no camera required.', venue: 'Tagore Hall Block 2' },
                { time: '01:00 PM Onwards', title: 'TechTrace', description: 'A dynamic campus-wide technical treasure hunt that challenges participants to apply logical reasoning, coding knowledge, and problem-solving skills.', venue: 'Room 815 819 Block 8' },
                { time: '02:00 PM Onwards', title: 'LineXplorer', description: 'Teams design and build autonomous robots to follow complex line tracks at maximum speed. Tests embedded programming, sensor integration, and mechanical design.', venue: 'Siemens Lab 525 Block 5 ' },

                { time: '03:00 PM Onwards', title: 'Eco-Clean Water Fest', description: 'A hands-on sustainability challenge focused on designing adsorption columns using agro-bio waste materials for industrial wastewater treatment.', venue: '12003 Block 12' },
                { time: '03:00 PM Onwards', title: 'ByteHunt', description: 'A tech-based competitive hunt where participants tackle a series of byte-sized technical challenges spanning coding, logic, and digital problem-solving.', venue: 'Annexe to Campus' },
                { time: '04:00 PM Onwards', title: 'The Changemaker', description: 'An interactive live podcast session exploring education, social impact, and youth participation in nation-building.', venue: 'Aryabhatta Hall' },
                { time: '02:00 PM Onwards', title: 'Drone Grand Prix', description: 'A competitive event where teams bring their pre-built drones to complete a specially designed obstacle course.', venue: 'Electrical Ground' },

            ],
        },
        {
            day: 'Day 2', label: 'THE SUMMIT', date: 'April 19, 2026',
            color: 'from-blue-800 to-blue-950',
            dotColor: 'bg-blue-500',
            events: [

                { time: '09:00 AM Onwards', title: '24 Hours Hackathon', description: 'A flagship event where innovators collaborate to build impactful solutions within 24 hours. Participants work in teams to transform ideas into prototypes.', venue: 'Block 12' },

                { time: '09:00 AM Onwards', title: 'VR Game Zone [Tech]', description: 'Step into the future with Meta Quest VR headsets and experience immersive virtual reality gaming like never before.', venue: 'GD room GTU ground floor 1013' },

                { time: '10:00 AM Onwards', title: 'Renewable ReMakers', description: 'A hands-on sustainability challenge where teams design working prototypes that transform waste materials into useful products.', venue: '12411' },
                { time: '10:00 AM Onwards', title: 'The Painted Realm', description: 'A creative showcase inviting participants to express their imagination of the universe through live artistic expression.', venue: 'Tagore Hall' },
                { time: '10:00 AM Onwards', title: 'Rapid CAD Arena', description: 'A high-intensity CAD design challenge where participants convert engineering requirements into precise digital models under strict time limits.', venue: '514 Block 5' },
                { time: '10:00 AM Onwards', title: 'Space Talks', description: 'SpaceTalks Live is an interactive podcast-style session featuring distinguished industry professionals and technical experts.', venue: ' Aryabhatta Hall TPO' },
                { time: '10:00 AM Onwards', title: 'Structural survival', description: 'A hands-on engineering challenge where teams must design and construct a bridge model using simple materials, which will be tested with increasing loads until failure.', venue: 'CT lab' },
                { time: '10:00 AM Onwards', title: 'Chem-Car-O-Burn', description: 'An exciting model car competition where teams design and build reaction-powered miniature vehicles using engineering fundamentals.', venue: null },
                { time: '10:00 AM Onwards', title: 'Quiz Crete', description: 'A multi-round technical quiz designed to test participants’ conceptual clarity and practical exposure in core civil engineering domains.', venue: '3006 259' },
                { time: '10:00 AM Onwards', title: 'Balance Track', description: 'An advanced robotics competition focused on designing a self-balancing autonomous robot capable of navigating a complex track.', venue: 'Cricket Ground' },
                { time: '10:00 AM Onwards', title: 'Auction & Creation', description: 'Teams earn points through a quiz, bid for components in an auction, and build their own battery-powered car under time constraints.', venue: '213 Block 2' },
                { time: '10:00 AM Onwards', title: 'Youth Parliament', description: 'A dynamic platform that brings together young minds to engage in meaningful discussion on national, social and policy-related issues.', venue: 'Ramanujan Hall' },
                { time: '10:00 AM Onwards', title: 'Pitch the Idea', description: 'Teams pitch their startup ideas to a panel of judges. Presentations are evaluated on innovation, feasibility, market potential, and delivery.', venue: 'GD Room' },
                { time: '10:00 AM Onwards', title: 'Digital Twin Workshop', description: 'Dive into Digital Twin architecture, IT & OT integration, and real-world case studies across Smart Cities, Infrastructure, and Manufacturing using Autodesk Tandem and Unity Industry.', venue: null },
                { time: '11:00 AM Onwards', title: 'RoboMaze', description: 'Design and program autonomous robots to navigate through a complex maze in the shortest possible time.', venue: 'Room 525,Seimens lab and Student Store' },
                { time: '11:00 AM Onwards', title: 'Imposter Coding Quest', description: 'A strategic coding competition that blends technical expertise with observation and tactical thinking.', venue: null },
                { time: '11:00 AM Onwards', title: 'Engineer of the Year', description: 'A multi-stage competition designed to identify the most versatile and capable engineering mind.', venue: 'Homibhabha Hall' },
                { time: '12:00 PM Onwards', title: 'SimuleChem', description: 'A technical design and simulation challenge where teams develop and optimize a process flowsheet using industry-grade software.', venue: '12210 Block 12' },

                { time: '03:00 PM Onwards', title: 'Market Masters Seminars', description: 'An insightful seminar designed to equip participants with the knowledge and strategies needed to invest wisely.', venue: 'Aryabhatta Hall' },


                { time: '06:00 PM Onwards', title: 'Felicitation Ceremony', description: 'Honoring the winners and outstanding contributors of Lakshya Fest 2026 with awards and recognition.', venue: null },

            ],
        },
    ];

    return (
        <>
            <div className="relative w-full h-screen flex items-start justify-center overflow-hidden isolate">
                <div
                    className="absolute inset-0 pointer-events-none overflow-hidden -z-10"
                    style={{ transform: 'translate(-14%, 9%)' }}   // ← shift: left 14%, down 9%
                >
                    <Meteors
                        count={55}
                        angle={215}
                        color="rgba(251, 191, 36, 0.95)"           // amber head  — shifts to blue at midpoint
                        tailColor="rgba(251, 191, 36, 0.75)"       // amber tail  — shifts to blue at midpoint
                        colorShift={true}                          // enables yellow→blue hue crossover
                        shiftHue={200}                             // 200° hue-rotate turns amber into cyan-blue
                        className="[mask-image:radial-gradient(900px_circle_at_center,white,transparent)] opacity-100"
                    />
                </div>
                <div className="absolute inset-0" style={{
                    background: 'linear-gradient(135deg, rgba(26,14,0,0.3) 0%, rgba(13,8,0,0.2) 30%, rgba(0,5,16,0.2) 70%, rgba(0,16,32,0.3) 100%)'
                }} />

                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute inset-0 opacity-20" style={{
                        background: `linear-gradient(105deg, transparent 48%, rgba(201,147,58,0.2) 49.5%, rgba(255,255,255,0.4) 50%, rgba(0,212,255,0.2) 50.5%, transparent 52%)`,
                        transform: 'skewX(-8deg)'
                    }} />
                </div>

                <div className="absolute left-0 top-0 bottom-0 w-1/4 opacity-[0.08]" style={{
                    background: 'radial-gradient(ellipse at left, rgba(201,147,58,1), transparent 70%)'
                }} />
                <div className="absolute right-0 top-0 bottom-0 w-1/4 opacity-[0.06]" style={{
                    background: 'radial-gradient(ellipse at right, rgba(0,212,255,1), transparent 70%)'
                }} />

                <div className="relative z-10 w-full max-w-6xl px-4 sm:px-6 pt-16 pb-32 md:py-10 overflow-y-auto overflow-x-hidden h-full scrollbar-custom">
                    <div className={`text-center mb-10 md:mb-12 transition-all duration-1000 ${reveal >= 1 ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
                        <p className="font-oxanium text-amber-500/80 text-[10px] md:text-xs tracking-[0.4em] md:tracking-[0.5em] uppercase mb-3 text-center w-full font-medium drop-shadow-md">Event Schedule</p>
                        <h2 className="font-oxanium text-3xl sm:text-5xl md:text-6xl font-bold mb-4 bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200 bg-clip-text text-transparent drop-shadow-lg">
                            The Journey
                        </h2>
                        <div className="h-px w-32 md:w-64 mx-auto bg-gradient-to-r from-amber-600/40 via-white/20 to-blue-500/40 mb-4" />
                        <p className="text-xs md:text-sm text-amber-100/40 font-light italic mb-4">Click on any event to see its detailed schedule</p>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-6 text-amber-100/60 text-sm sm:text-base">
                            <div className="flex items-center gap-2">
                                <Calendar size={14} className="text-amber-400" />
                                <span className="font-light">April 18–19, 2026</span>
                            </div>
                            <div className="hidden sm:block w-1 h-1 bg-amber-500/50 rounded-full" />
                            <div className="flex items-center gap-2">
                                <MapPin size={14} className="text-blue-400" />
                                <span className="font-light text-center">L.D. College, Ahmedabad</span>
                            </div>
                        </div>
                    </div>

                    {/* Day tabs */}
                    <div className="flex flex-wrap items-center justify-center gap-2 mb-8 px-2 md:px-0 md:gap-3">
                        {schedule.map((day, index) => (
                            <button
                                key={index}
                                onClick={() => setActiveDay(index)}
                                className={`relative px-3 py-2 md:px-6 md:py-3 transition-all duration-500 overflow-hidden rounded-lg ${activeDay === index
                                    ? 'text-white shadow-[0_0_20px_rgba(201,147,58,0.2)] scale-105'
                                    : 'text-amber-100/70 border border-amber-900/30 hover:border-amber-700/50 bg-stone-950/50'
                                    }`}
                                style={activeDay === index ? { background: `linear-gradient(135deg, ${index === 0 ? '#C9933A, #78350F' : index === 1 ? '#C9933A, #1E40AF' : '#1E40AF, #001020'})` } : {}}
                            >
                                {activeDay === index && (
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shine opacity-50" />
                                )}
                                <div className="relative font-cinzel text-sm md:text-base font-semibold tracking-wider">{day.day}</div>
                                <div className="relative text-xs md:text-sm mt-0.5 opacity-80 font-light">{day.label}</div>
                            </button>
                        ))}
                    </div>

                    {/* Day header */}
                    <div className="flex items-center gap-4 mb-6 max-w-4xl mx-auto">
                        <div className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-800/30" />
                        <div className="text-center">
                            <p className="font-cinzel text-sm text-amber-300/80 font-semibold">{schedule[activeDay].day}: {schedule[activeDay].label}</p>
                            <p className="text-xs text-amber-600/50 font-mono mt-0.5">{schedule[activeDay].date}</p>
                        </div>
                        <div className="h-px flex-1 bg-gradient-to-l from-transparent to-blue-800/30" />
                    </div>

                    <div className="space-y-4 max-w-4xl mx-auto">
                        {schedule[activeDay].events.map((event, index) => (
                            <TimelineItem
                                key={`${activeDay}-${index}`}
                                event={event}
                                index={index}
                                activeDay={activeDay}
                                onClick={setSelectedEvent}
                            />
                        ))}
                    </div>

                    <div className="text-center mt-12">
                        <button
                            onClick={() => onNavigate(2)}
                            className="group relative px-10 py-4 font-cinzel text-sm tracking-widest uppercase text-black font-bold overflow-hidden transition-all duration-300 hover:scale-105 rounded-lg"
                            style={{ background: 'linear-gradient(135deg, #C9933A, #1E40AF)' }}
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 animate-shine" />
                            <span className="relative z-10">Register Now</span>
                        </button>
                    </div>
                    <br />
                    <br />

                </div>

                {/* Schedule event popup */}
                {selectedEvent && (
                    <ScheduleModal
                        event={selectedEvent}
                        dayLabel={schedule[activeDay].day}
                        onClose={() => setSelectedEvent(null)}
                    />
                )}

                {/* Desktop footer only */}
                <div className="hidden md:flex absolute bottom-6 left-8 right-8 justify-between items-center text-amber-100/70 font-bold text-xs font-cinzel tracking-widest">
                    <span>CHAPTER III</span>
                    <span>THE JOURNEY</span>
                </div>
            </div>
        </>
    );
}
