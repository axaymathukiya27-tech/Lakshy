import { useEffect, useMemo, useRef } from 'react';
import {
    ArrowLeft, AlertTriangle, Award, BookOpen, ChevronRight, Cpu, ScrollText, Shield, Zap, Download
} from 'lucide-react';
import gsap from 'gsap';
import rulesDataRaw from '../data/rules.json';
import { getDriveViewUrl } from '../lib/utils';

const getRulesData = () => {
    if (Array.isArray(rulesDataRaw)) return rulesDataRaw;
    if (rulesDataRaw && Array.isArray(rulesDataRaw.default)) return rulesDataRaw.default;
    return [];
};

const parseJudgingCriterion = (criterion) => {
    if (typeof criterion !== 'string') {
        return { label: 'Evaluation', percent: null };
    }

    const match = criterion.match(/^(.*?)(?:\s*\((\d+%)\))?$/);
    if (!match) return { label: criterion, percent: null };

    return {
        label: match[1]?.trim() || criterion,
        percent: match[2] || null,
    };
};

// Keys in the JSON that are NOT rule sections
const META_KEYS = new Set(['slug', 'event', 'introduction']);

// Map JSON keys → { title, renderType }
// renderType: 'rules' | 'specs' | 'judging' | 'default'
const SECTION_CONFIG = {
    general_rules:            { title: 'General Rules',            renderType: 'rules'   },
    technical_specifications: { title: 'Technical Specifications', renderType: 'specs'   },
    judging_criteria:         { title: 'Judging Criteria',         renderType: 'judging' },
    eligibility_criteria:     { title: 'Eligibility Criteria',     renderType: 'rules'   },
    team_requirements:        { title: 'Team Requirements',        renderType: 'rules'   },
    submission_guidelines:    { title: 'Submission Guidelines',    renderType: 'specs'   },
    safety_guidelines:        { title: 'Safety Guidelines',        renderType: 'rules'   },
    scoring_criteria:         { title: 'Scoring Criteria',         renderType: 'judging' },
    competition_format:       { title: 'Competition Format',       renderType: 'specs'   },
    equipment_rules:          { title: 'Equipment Rules',          renderType: 'specs'   },
};

// Choose icon based on renderType
const getIconForType = (renderType, iconClass) => {
    switch (renderType) {
        case 'judging': return <Award  size={18} className={iconClass} />;
        case 'specs':   return <Cpu    size={18} className={iconClass} />;
        default:        return <Shield size={18} className={iconClass} />;
    }
};

// Convert a snake_case key to a Title Case label for unknown keys
const keyToTitle = (key) =>
    key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export default function Rulebook({ selectedEvent, onBack }) {
    const contentRef = useRef(null);
    const headerRef = useRef(null);

    const rulesData = useMemo(() => getRulesData(), []);
    const activeRule = useMemo(() => {
        if (!selectedEvent?.slug) return null;
        return rulesData.find((rule) => rule.slug === selectedEvent.slug) || null;
    }, [rulesData, selectedEvent]);

    // Dynamically derive sections from the active rule's keys
    const dynamicSections = useMemo(() => {
        if (!activeRule) return [];
        return Object.keys(activeRule)
            .filter((key) => !META_KEYS.has(key) && Array.isArray(activeRule[key]))
            .map((key) => {
                const config = SECTION_CONFIG[key] || {};
                return {
                    key,
                    title:      config.title      || keyToTitle(key),
                    renderType: config.renderType  || 'default',
                    items:      activeRule[key],
                };
            });
    }, [activeRule]);

    const isHeritage = selectedEvent?.category === 'flagship';
    const accentClasses = isHeritage
        ? {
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
            beam: 'from-amber-400/30 via-amber-200/10 to-transparent',
        }
        : {
            border: 'border-blue-700/30',
            softBorder: 'border-cyan-500/20',
            text: 'text-blue-100',
            muted: 'text-blue-100/60',
            label: 'text-cyan-300/80',
            glow: 'from-cyan-500/20 via-blue-400/10 to-transparent',
            panel: 'from-slate-950 via-blue-950/40 to-black',
            chip: 'bg-blue-900/30 text-blue-300 border-blue-600/30',
            icon: 'text-cyan-300',
            button: 'border-blue-700/40 text-blue-200/90 hover:text-blue-50',
            beam: 'from-cyan-400/30 via-blue-200/10 to-transparent',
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
    }, [selectedEvent?.slug]);

    return (
        <div className="relative min-h-full overflow-hidden bg-black text-white">
            <div className={`absolute inset-0 bg-gradient-to-br ${accentClasses.panel}`} />
            <div className={`absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.08),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(255,255,255,0.05),transparent_28%)]`} />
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

                <div className="flex items-center gap-3">
                    {(selectedEvent?.rulebookDownloadUrl || selectedEvent?.rulebookUrl || selectedEvent?.ruleBookUrl || selectedEvent?.rulesUrl) && (
                        <a
                            href={getDriveViewUrl(selectedEvent.rulebookDownloadUrl || selectedEvent.rulebookUrl || selectedEvent.ruleBookUrl || selectedEvent.rulesUrl || '#')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`group flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-all hover:bg-white/5 ${accentClasses.button} cursor-pointer`}
                        >
                            <Download size={16} />
                            <span>Download PDF</span>
                        </a>
                    )}
                    <div className="text-right">
                        <p className={`font-cinzel text-lg uppercase tracking-[0.25em] ${accentClasses.text}`}>Rulebook</p>
                        <p className={`font-mono text-[10px] uppercase tracking-[0.35em] ${accentClasses.muted}`}>Event-specific guidelines</p>
                    </div>
                </div>
            </div>

            <div ref={contentRef} className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-8 pb-32 pb-safe">
                <section className={`relative overflow-hidden rounded-[28px] border ${accentClasses.border} bg-black/30 p-6 md:p-8`}>
                    <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${accentClasses.beam}`} />
                    <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                        <div className="max-w-3xl">
                            <div className={`mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs uppercase tracking-[0.3em] ${accentClasses.chip}`}>
                                <ScrollText size={14} />
                                {selectedEvent?.category === 'flagship' ? 'Flagship Rulebook' : 'Event Rulebook'}
                            </div>
                            <h1 className={`font-cinzel text-3xl font-bold md:text-5xl ${accentClasses.text}`}>
                                {selectedEvent?.title || selectedEvent?.name || activeRule?.event || 'Event Rulebook'}
                            </h1>
                            <p className={`mt-3 max-w-2xl text-sm leading-7 md:text-base ${accentClasses.muted}`}>
                                {activeRule?.introduction || 'The rules for this event will be shown here once they are added to the rulebook JSON. The page is already connected to the selected event and ready to display only its content.'}
                            </p>
                        </div>

                        <div className={`grid min-w-[260px] gap-3 rounded-2xl border ${accentClasses.softBorder} bg-white/[0.03] p-4`}>
                            <MetaRow label="Event" value={selectedEvent?.title || selectedEvent?.name || activeRule?.event || 'Selected event'} />
                            <MetaRow label="Date" value={selectedEvent?.date || 'To be announced'} />
                            <MetaRow label="Venue" value={selectedEvent?.venue || 'To be announced'} />
                            <MetaRow label="Organizer" value={selectedEvent?.organizer || 'To be announced'} />
                        </div>
                    </div>
                </section>

                {activeRule ? (
                    <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
                        {/* Dynamic sections — render only what keys exist in the JSON for this event */}
                        {dynamicSections.map(({ key, title, renderType, items }) => (
                            <Section
                                key={key}
                                title={title}
                                icon={getIconForType(renderType, accentClasses.icon)}
                                accentClasses={accentClasses}
                            >
                                {renderType === 'judging' ? (
                                    <JudgingList items={items} accentClasses={accentClasses} />
                                ) : renderType === 'specs' ? (
                                    <SpecList items={items} accentClasses={accentClasses} />
                                ) : (
                                    <RuleList items={items} accentClasses={accentClasses} />
                                )}
                            </Section>
                        ))}

                        {/* Static "Important Notes" block — always shown when event has rules */}
                        <section className={`rounded-[24px] border ${accentClasses.border} bg-white/[0.03] p-6`}>
                            <div className="mb-5 flex items-center gap-3">
                                <BookOpen size={18} className={accentClasses.icon} />
                                <h2 className={`font-cinzel text-lg uppercase tracking-[0.22em] ${accentClasses.text}`}>Important Notes</h2>
                            </div>

                            <div className="space-y-4">
                                <div className={`rounded-2xl border ${accentClasses.softBorder} bg-black/20 p-4`}>
                                    <p className={`text-xs uppercase tracking-[0.28em] ${accentClasses.label}`}>Submission Conduct</p>
                                    <p className={`mt-2 text-sm leading-7 ${accentClasses.muted}`}>
                                        Participants are expected to follow event coordinators&apos; instructions at all times. Any misconduct, unfair advantage, or safety violation may lead to direct disqualification.
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-red-500/20 bg-red-950/20 p-4">
                                    <div className="flex items-center gap-2 text-red-300">
                                        <AlertTriangle size={16} />
                                        <p className="text-xs uppercase tracking-[0.24em]">Final Authority</p>
                                    </div>
                                    <p className="mt-2 text-sm leading-7 text-red-100/70">
                                        The judges&apos; and coordinators&apos; decision will remain final for disputes, scoring interpretation, and operational safety.
                                    </p>
                                </div>
                            </div>
                        </section>
                    </div>
                ) : (
                    <section className={`rounded-[28px] border ${accentClasses.border} bg-white/[0.03] p-8`}>
                        <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
                            <div className="max-w-2xl">
                                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-red-500/20 bg-red-950/20 px-3 py-1 text-xs uppercase tracking-[0.24em] text-red-200">
                                    <AlertTriangle size={14} />
                                    Rules Pending
                                </div>
                                <h2 className={`font-cinzel text-2xl ${accentClasses.text}`}>This event does not have rules in `rules.json` yet.</h2>
                                <p className={`mt-3 text-sm leading-7 ${accentClasses.muted}`}>
                                    Only this event&apos;s page is being shown, but its detailed rule entries are still missing from the JSON source. Once you add an object with the same slug, this page will automatically render all available sections.
                                </p>
                            </div>

                            <div className={`rounded-2xl border ${accentClasses.softBorder} bg-black/20 p-4`}>
                                <p className={`text-xs uppercase tracking-[0.24em] ${accentClasses.label}`}>Required slug</p>
                                <p className={`mt-2 font-mono text-sm ${accentClasses.text}`}>{selectedEvent?.slug || 'unknown-event'}</p>
                            </div>
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}

function Section({ title, icon, children, accentClasses }) {
    return (
        <section className={`rounded-[24px] border ${accentClasses.border} bg-white/[0.03] p-6`}>
            <div className="mb-5 flex items-center gap-3">
                {icon}
                <h2 className={`font-cinzel text-lg uppercase tracking-[0.22em] ${accentClasses.text}`}>{title}</h2>
            </div>
            {children}
        </section>
    );
}

function RuleList({ items = [], accentClasses }) {
    if (!items.length) {
        return <p className={`text-sm italic ${accentClasses.muted}`}>No rules available for this section.</p>;
    }

    return (
        <div className="space-y-4">
            {items.map((item, index) => (
                <div key={`${item}-${index}`} className={`flex gap-4 rounded-2xl border ${accentClasses.softBorder} bg-black/20 p-4`}>
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${accentClasses.softBorder} font-mono text-xs ${accentClasses.label}`}>
                        {index + 1}
                    </div>
                    <p className={`text-sm leading-7 ${accentClasses.muted}`}>{item}</p>
                </div>
            ))}
        </div>
    );
}

function SpecList({ items = [], accentClasses }) {
    if (!items.length) {
        return <p className={`text-sm italic ${accentClasses.muted}`}>No specifications available.</p>;
    }

    return (
        <div className="space-y-3">
            {items.map((item, index) => (
                <div key={`${item}-${index}`} className={`flex items-start gap-3 rounded-2xl border ${accentClasses.softBorder} bg-black/20 p-4`}>
                    <ChevronRight size={16} className={`mt-1 shrink-0 ${accentClasses.icon}`} />
                    <p className={`text-sm leading-7 ${accentClasses.muted}`}>{item}</p>
                </div>
            ))}
        </div>
    );
}

function JudgingList({ items = [], accentClasses }) {
    if (!items.length) {
        return <p className={`text-sm italic ${accentClasses.muted}`}>No judging criteria available.</p>;
    }

    return (
        <div className="space-y-4">
            {items.map((item, index) => {
                const { label, percent } = parseJudgingCriterion(item);

                return (
                    <div key={`${label}-${index}`} className={`rounded-2xl border ${accentClasses.softBorder} bg-black/20 p-4`}>
                        <div className="flex items-center justify-between gap-3">
                            <p className={`text-sm uppercase tracking-[0.18em] ${accentClasses.text}`}>{label}</p>
                            <p className={`text-xs font-mono ${accentClasses.label}`}>{percent || 'Qualitative'}</p>
                        </div>
                        {percent ? (
                            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                                <div
                                    className={`h-full rounded-full bg-gradient-to-r ${accentClasses.beam}`}
                                    style={{ width: percent }}
                                />
                            </div>
                        ) : null}
                    </div>
                );
            })}
        </div>
    );
}

function MetaRow({ label, value }) {
    return (
        <div className="flex items-start justify-between gap-4 border-b border-white/5 pb-2 last:border-b-0 last:pb-0">
            <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-white/40">{label}</span>
            <span className="text-right text-sm text-white/80">{value}</span>
        </div>
    );
}
