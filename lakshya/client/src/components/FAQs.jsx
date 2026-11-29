import { useState } from 'react';
import { ChevronDown, HelpCircle, Instagram, Linkedin, Youtube, Mail } from 'lucide-react';
import { usePageReveal } from '../lib/usePageReveal';
import Particles from './Particles.jsx';
import './FAQs.css';

const FAQ_DATA = [
    { q: "Who can participate in Lakshya 2026?", a: "Students enrolled in Diploma, Undergraduate (UG), or Postgraduate (PG) programs from any recognized institution are eligible. First-year students are also welcome unless specified otherwise in individual event guidelines." },
    { q: "How do I register for an event?", a: "Participants must register through the official Lakshya 2026 website by selecting their desired event(s) and completing the registration process. Only registered participants will be allowed to compete." },
    { q: "Can I participate in multiple events?", a: "Yes, participants may register for multiple events, provided there are no scheduling conflicts. Please refer to the event schedule before registering." },
    { q: "Is registration mandatory for entry?", a: "Yes. Only registered participants will be allowed to compete in events. Walk-in entries will not be accepted at the venue." },
    { q: "Will I receive a certificate?", a: "Yes. Participation certificates will be provided to all verified participants. Winners and runners-up will also receive merit certificates." },
    { q: "What documents should I carry on the event day?", a: "Participants must carry a valid College ID Card and their registration confirmation email or or receipt. Please ensure these are readily accessible." },
    { q: "Are team events allowed?", a: "Yes. Certain events are team-based. Team size and eligibility criteria are mentioned in the respective event rulebooks. Some events allow inter-college teams." },
    { q: "Can team members be changed after registration?", a: "Team modifications may be allowed before the specified deadline. No changes will be permitted after the final confirmation date. Contact the event coordinators for assistance." },
    { q: "What is the mode of payment for registration?", a: "Payments (if applicable) must be completed through the official online payment gateway provided on the website. Cash payments at the venue may not be accepted." },
    { q: "What is the refund policy?", a: "Registration fees are non-refundable unless the event is cancelled by the organizers. In case of event cancellation, participants will be informed via their registered email." },
    { q: "How will winners be decided?", a: "Each event has predefined judging criteria specified in the event rulebooks. The decision of the judges will be final and binding for all participants." },
    { q: "Is prior experience required to participate?", a: "No. Lakshya welcomes both beginners and experienced participants. However, some advanced events such as RoboMaze or 24-Hour Hackathon may require basic technical knowledge." },
    { q: "Will event schedules be shared in advance?", a: "Yes. A detailed schedule will be published on the website and shared with registered participants prior to the event. Keep an eye on official social media for announcements." },
    { q: "What if I miss my event slot?", a: "Participants are required to report on time. Late reporting may lead to disqualification at the discretion of the event coordinators. No exceptions will be made on the event day." },
    { q: "Is there a dress code?", a: "Participants are expected to maintain proper decorum and adhere to institutional guidelines during the event. For some events, specific safety gear may be required." },
    { q: "Where can I find detailed rules for each event?", a: "Detailed rulebooks and guidelines are available on the downloads section of the website. Each participant is expected to read the rulebook before attending their event." },
    { q: "Who can I contact for event-related queries?", a: "For any queries, participants may contact the event coordinators through the details provided on the Contact page. You may also write to us at techfest@ldce.ac.in." },
    { q: "How do I stay updated on Lakshya 2026 announcements?", a: "Follow us on Instagram ldce_lakshya2.0, LinkedIn (Lakshya – LDCE Technical Fest), YouTube (Lakshya LDCE Official), and X @LakshyaLDCE. Join our mailing list by registering on the site." },
];

export default function FAQs({ onNavigate }) {
    const reveal = usePageReveal([350, 750]);
    const [openIndex, setOpenIndex] = useState(0);

    return (
        <div className="relative w-full h-full flex items-start justify-center overflow-hidden">
            {/* Background layers */}
            <div className="absolute inset-0 bg-black" />
            <div className="absolute inset-0 z-0 pointer-events-none">
                <Particles customOpacity="opacity-60" color={{ r: 0, g: 212, b: 255 }} />
            </div>

            <div className="relative z-10 w-full max-w-4xl px-4 sm:px-8 pt-20 pb-32 sm:py-12 overflow-y-auto max-h-screen scrollbar-neon">
                <div className={`text-center mb-10 transition-all duration-1000 ${reveal >= 1 ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
                    <div className="inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-blue-900/20 border border-blue-700/30 mb-5 animate-neon-pulse">
                        <HelpCircle size={24} className="text-blue-400" />
                    </div>
                    <h2 className="font-cinzel text-4xl sm:text-5xl md:text-6xl font-bold mb-3 bg-gradient-to-r from-blue-300 via-cyan-300 to-blue-500 bg-clip-text text-transparent">
                        FAQs
                    </h2>
                    <div className="h-px w-32 md:w-48 mx-auto bg-gradient-to-r from-transparent via-blue-500/50 to-transparent mb-4" />
                </div>

                <div className={`faqs-container transition-all duration-1000 ${reveal >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0'}`}>
                    {FAQ_DATA.map((faq, index) => (
                        <div
                            key={index}
                            className={`faq-item-modern ${openIndex === index ? 'open' : ''}`}
                        >
                            <button
                                className="faq-question-modern"
                                onClick={() => setOpenIndex(openIndex === index ? null : index)}
                            >
                                <span className="font-mono text-blue-500/40 text-xs mr-4 shrink-0">{String(index + 1).padStart(2, '0')}</span>
                                <h3 className="text-left text-sm font-light text-blue-100/80">{faq.q}</h3>
                                <ChevronDown size={18} className={`faq-icon-modern shrink-0 ml-4 text-blue-500/50 transition-transform duration-300 ${openIndex === index ? 'rotate-180' : ''}`} />
                            </button>
                            <div className="faq-answer-modern">
                                <div className="faq-answer-content-modern">
                                    {faq.a}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className={`mt-12 transition-all duration-1000 delay-300 ${reveal >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
                    <div className="glass-neon rounded p-6">
                        <h3 className="font-cinzel text-xs text-blue-400/70 uppercase tracking-widest mb-5 text-center">Connect with Lakshya 2026</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
                            {[
                                { icon: Instagram, label: '@ldce_lakshya2.0', platform: 'Instagram', url: 'https://www.instagram.com/ldce_lakshya2.0/' },
                                { icon: Linkedin, label: 'Lakshya – LDCE', platform: 'LinkedIn', url: 'https://www.linkedin.com/company/lakshya-ldce/' },
                                { icon: Youtube, label: 'Lakshya LDCE Official', platform: 'YouTube', url: 'https://www.youtube.com/@lakshyaldceofficial' },
                              
                            ].map(({ icon: Icon, label, platform, url }) => (
                                <a 
                                    key={platform} 
                                    href={url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group flex flex-col items-center gap-2 p-3 rounded border border-blue-900/20 hover:border-blue-600/40 bg-black/30 hover:bg-blue-900/10 transition-all duration-300 cursor-pointer no-underline"
                                >
                                    <Icon size={20} className="text-blue-400/60 group-hover:text-blue-300 transition-colors" />
                                    <span className="font-cinzel text-xs text-blue-400/50 uppercase tracking-widest">{platform}</span>
                                    <span className="text-xs text-blue-100/40 group-hover:text-blue-100/70 text-center transition-colors">{label}</span>
                                </a>
                            ))}
                        </div>
                        <div className="flex items-center justify-center gap-2 text-sm text-blue-100/40">
                            <Mail size={14} className="text-blue-400/50" />
                            <a href="mailto:contact@lakshyaldce.in" className="font-mono text-blue-400/60 hover:text-blue-300 transition-colors">contact@lakshyaldce.in</a>
                        </div>
                    </div>
                </div>

                <div className={`text-center mt-8 transition-all duration-1000 delay-500 ${reveal >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
                    <button
                        onClick={() => onNavigate(2)}
                        className="px-8 py-3 font-cinzel text-xs tracking-widest uppercase text-blue-300/70 border border-blue-800/40 hover:border-blue-500/60 hover:text-blue-200 transition-all duration-300 rounded"
                    >
                        Register for Lakshya 2026
                    </button>
                </div>
                <br />
            </div>

            {/* Chapter Label */}
            <div className="absolute bottom-4 left-8 right-8 flex justify-between items-center text-blue-400/40 font-bold text-xs font-cinzel tracking-[0.3em] pointer-events-none">
                <span>CHAPTER VI</span>
                <span>THE KNOWLEDGE BASE</span>
            </div>
        </div>
    );
}
