import React, { useState, useEffect, useRef } from 'react';
import { X, ChevronRight, ChevronLeft, Check, Download, FileText, Loader2, ArrowRight } from 'lucide-react';
import gsap from 'gsap';
import { submitAlumniForm } from '../api';

const ROLES = ['Visitor', 'Judge', 'Speaker', 'Donor', 'Sponsor'];
const QUALIFICATIONS = ['BE', 'ME', 'MCA'];

const BRANCH_MAPPING = {
    'BE': [
        'Automobile Engineering',
        'Biomedical Engineering',
        'Chemical Engineering',
        'Civil Engineering',
        'Computer Engineering',
        'Electrical Engineering',
        'Electronics & Communication Engineering',
        'Environmental Engineering',
        'Information Technology',
        'Instrumentation & Control Engineering',
        'Mechanical Engineering',
        'Plastic Technology',
        'Rubber Technology',
        'Textile Technology',
        'Other'
    ],
    'ME': [
        'Chemical',
        'Civil',
        'Computer and IT',
        'Electrical',
        'Mechanical',
        'Electronics and Communication',
        'Environmental',
        'Instrumentation and Control',
        'Textile',
        'Other'
    ],
    'MCA': ['Master of Computer Application']
};

const DOCS_MAP = {
    'invite-to-guest': { label: 'Invite to Guest', icon: FileText, url: 'https://drive.google.com/file/d/1gIMX3MZAeHqanjj4w6Apu70AVqLOtmft/view?usp=drive_link' },
    'event-brochure': { label: 'Event Brochure', icon: FileText, url: 'https://drive.google.com/file/d/1ta7uBvapPA7wWhiOOMh7nGomh-Tg951F/view?usp=drive_link' },
    'donor-letter': { label: 'Donor Letter', icon: FileText, url: 'https://drive.google.com/file/d/1OvS4g-HIXaEt_952pY_uVIHCua_FtsxH/view?usp=drive_link' },
    'sponsorship-letter': { label: 'Sponsorship Letter', icon: FileText, url: 'https://drive.google.com/file/d/1EUKajdZztr87Kk6aXCiBat3Oc6nkdA4J/view?usp=drive_link' },
    'sponsorship-doc': { label: 'Sponsorship Doc', icon: FileText, url: 'https://drive.google.com/file/d/1D2pKZOzDccJh1625PSFXxT0wvv1ISwOP/view?usp=drive_link' },
    'alumni-contribution': { label: 'Alumni Contribution Letter', icon: FileText, url: '#' }, // Placeholder link
};

const TIME_SLOTS = [
    '10:30 AM - 12:30 PM',
    '12:30 PM - 02:30 PM',
    '02:30 PM - 04:30 PM',
    '04:30 PM - 06:30 PM'
];

function TimeSlotPicker({ selectedSlot, onSelect, accentClasses }) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
            {TIME_SLOTS.map(slot => (
                <button
                    key={slot}
                    type="button"
                    onClick={() => onSelect(slot)}
                    className={`flex items-center justify-between p-3 border rounded-xl transition-all duration-300 text-xs tracking-wider
                        ${selectedSlot === slot
                            ? 'bg-amber-600/20 border-amber-500 text-amber-200 shadow-[0_0_15px_rgba(217,119,6,0.2)]'
                            : 'bg-black/40 border-amber-900/40 text-amber-100/50 hover:border-amber-700/50 hover:bg-black'}`}
                >
                    <span>{slot}</span>
                    {selectedSlot === slot && <Check size={14} className="text-amber-400" />}
                </button>
            ))}
        </div>
    );
}

export default function AlumniForm({ onClose, showToast }) {
    const formRef = useRef(null);
    const contentRef = useRef(null);
    const [step, setStep] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    // Rotating welcome messages
    const messages = [
        "Thank You for your support — we truly value your contribution.",
        "We would love your engagement for this event.",
        "It is our honour to invite Esteemed alumni like you."
    ];
    const [messageIndex, setMessageIndex] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setMessageIndex(prev => (prev + 1) % messages.length);
        }, 4000);
        return () => clearInterval(interval);
    }, []);

    // Form State
    const [formData, setFormData] = useState({
        name: '',
        branch: '',
        yearOfPassing: '',
        qualification: '',
        companyName: '',
        designation: '',
        email: '',
        contactNumber: '',
        engagementRoles: [],
        visitorDetails: { preferredDays: [], preferredTime: '', openingCeremony: false, closingCeremony: false },
        judgeDetails: { domain: '', priorExperience: '', selectedEvents: [] },
        speakerDetails: { domain: '', preferredTimeSlot: '' },
        donorDetails: {},
        sponsorDetails: {}
    });

    // Derived state: what Docs they will get based on roles
    const getRequiredDocs = () => {
        const roles = formData.engagementRoles;
        const docs = new Set();

        if (roles.includes('Visitor')) {
            docs.add('invite-to-guest');
            docs.add('event-brochure');
        }
        if (roles.includes('Judge')) {
            docs.add('invite-to-guest');
            docs.add('event-brochure');
        }
        if (roles.includes('Speaker')) {
            docs.add('invite-to-guest');
            docs.add('event-brochure');
        }
        if (roles.includes('Donor')) {
            docs.add('donor-letter');
            docs.add('event-brochure');
            docs.add('alumni-contribution');
        }
        if (roles.includes('Sponsor')) {
            docs.add('sponsorship-letter');
            docs.add('sponsorship-doc');
            docs.add('event-brochure');
        }
        return Array.from(docs);
    };

    const handleRoleToggle = (role) => {
        setFormData(prev => {
            const roles = prev.engagementRoles.includes(role)
                ? prev.engagementRoles.filter(r => r !== role)
                : [...prev.engagementRoles, role];
            return { ...prev, engagementRoles: roles };
        });
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        // Qualification change logic: reset branch if incompatible
        if (name === 'qualification') {
            const allowedBranches = BRANCH_MAPPING[value] || [];
            setFormData(prev => ({
                ...prev,
                qualification: value,
                branch: allowedBranches.includes(prev.branch) ? prev.branch : ''
            }));
            return;
        }

        // Year control: exactly 4 digits and only numbers
        if (name === 'yearOfPassing') {
            const val = value.replace(/\D/g, '').slice(0, 4);
            setFormData(prev => ({ ...prev, [name]: val }));
            return;
        }

        // Contact Number control: digits only and max 10 digits
        if (name === 'contactNumber') {
            const val = value.replace(/\D/g, '').slice(0, 10);
            setFormData(prev => ({ ...prev, [name]: val }));
            return;
        }

        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleNestedChange = (category, field, value) => {
        setFormData(prev => ({
            ...prev,
            [category]: { ...prev[category], [field]: value }
        }));
    };

    const handleNestedArrayToggle = (category, field, value) => {
        setFormData(prev => {
            const currentArr = prev[category][field] || [];
            const nextArr = currentArr.includes(value)
                ? currentArr.filter(i => i !== value)
                : [...currentArr, value];
            return {
                ...prev,
                [category]: { ...prev[category], [field]: nextArr }
            };
        });
    };

    const validateStep1 = () => {
        const required = ['name', 'branch', 'yearOfPassing', 'qualification', 'companyName', 'designation'];
        for (const field of required) {
            if (!formData[field]) {
                showToast(`Please fill the ${field.replace(/([A-Z])/g, ' $1').toLowerCase()}`, 'error');
                return false;
            }
        }

        const year = parseInt(formData.yearOfPassing);
        const currentYear = new Date().getFullYear();
        if (formData.yearOfPassing.length !== 4 || isNaN(year) || year < 1948 || year > currentYear + 6) {
            showToast('Please enter a valid 4-digit year of passing (1948 - ' + (currentYear + 6) + ')', 'error');
            return false;
        }

        if (formData.engagementRoles.length === 0) {
            showToast('Please select at least one engagement role', 'error');
            return false;
        }
        return true;
    };

    const validateStep2 = () => {
        // Root contact validation: email and contactNumber are mandatory
        if (!formData.email) {
            showToast('Please provide your email address', 'error');
            return false;
        }
        
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            showToast('Please provide a valid email address', 'error');
            return false;
        }

        if (!formData.contactNumber) {
            showToast('Please provide your contact number', 'error');
            return false;
        }

        if (formData.contactNumber.length !== 10) {
            showToast('Please provide a valid 10-digit contact number', 'error');
            return false;
        }

        // Basic dynamic validation based on roles
        for (const role of formData.engagementRoles) {
            if (role === 'Judge' && !formData.judgeDetails.domain) {
                showToast('Please fill out the judging domain', 'error'); return false;
            }
            if (role === 'Speaker' && !formData.speakerDetails.domain) {
                showToast('Please fill out the speaking domain', 'error'); return false;
            }
        }
        return true;
    };

    const handleNext = () => {
        if (validateStep1()) {
            setStep(2);
            contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
            gsap.fromTo(contentRef.current, { opacity: 0, x: 20 }, { opacity: 1, x: 0, duration: 0.4 });
        }
    };


    const handleBack = () => {
        setStep(1);
        contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        gsap.fromTo(contentRef.current, { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.4 });
    };


    const openDocLinks = () => {
        const docKeys = getRequiredDocs();
        docKeys.forEach(key => {
            const doc = DOCS_MAP[key];
            if (doc && doc.url && doc.url !== '#') {
                window.open(doc.url, '_blank');
            }
        });
    };

    const handleSubmit = async () => {
        if (!validateStep2()) return;
        setIsSubmitting(true);
        try {
            const res = await submitAlumniForm(formData);
            if (res.success) {
                setIsSuccess(true);
                openDocLinks();
                showToast('Submission successful! Relevant documents opened and emailed.', 'success');
            }
        } catch (err) {
            showToast(err.response?.data?.message || 'Failed to submit the form', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    useEffect(() => {
        gsap.fromTo(formRef.current,
            { opacity: 0, y: 40, scale: 0.95 },
            { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(1.2)' }
        );
    }, []);

    const accentClasses = {
        border: 'border-amber-700/30',
        text: 'text-amber-100',
        muted: 'text-amber-100/60',
        input: 'bg-black/40 backdrop-blur-md border-amber-900/40 text-amber-50 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 placeholder:text-amber-900/60 transition-all appearance-none',
        button: 'bg-amber-600 hover:bg-amber-500 text-black',
    };

    if (isSuccess) {
        return (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
                <div className="max-w-md w-full bg-stone-950 border border-amber-700/30 rounded-2xl p-8 text-center flex flex-col items-center">
                    <div className="w-16 h-16 rounded-full bg-amber-500/20 flex items-center justify-center mb-6 border border-amber-500/50">
                        <Check className="text-amber-400 w-8 h-8" />
                    </div>
                    <h2 className={`font-cinzel text-2xl font-bold mb-3 ${accentClasses.text}`}>Thank You</h2>
                    <p className={`text-sm mb-6 ${accentClasses.muted}`}>
                        Your details have been successfully submitted. We have sent an email with the relevant documents to the provided address.
                        <br /><br />
                        If the documents didn't download automatically, you can check your email. We will reach out to you shortly!
                    </p>
                    <button
                        onClick={onClose}
                        className={`w-full py-3 rounded-xl font-bold uppercase tracking-widest text-sm transition-all ${accentClasses.button}`}
                    >
                        Close
                    </button>
                </div>
            </div>
        );
    }

    const availableBranches = BRANCH_MAPPING[formData.qualification] || [];

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 md:p-8 overflow-y-auto">
            <div
                ref={formRef}
                className={`relative w-full max-w-4xl bg-[#0a0601] border ${accentClasses.border} rounded-2xl shadow-2xl overflow-hidden flex flex-col my-auto`}
                style={{ maxHeight: '90vh' }}
            >
                <div className="sticky top-0 z-20 flex items-center justify-between p-4 px-6 border-b border-amber-900/30 bg-[#0a0601]/90 backdrop-blur-md">
                    <div>
                        <h2 className={`font-cinzel text-xl font-bold ${accentClasses.text}`}>Alumni Engagement</h2>
                        {step === 1 && (
                            <div className="h-4 overflow-hidden relative mt-1 w-64">
                                {messages.map((msg, i) => (
                                    <p
                                        key={i}
                                        className={`absolute top-0 left-0 w-full text-xs transition-all duration-500 ${i === messageIndex ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'} ${accentClasses.muted}`}
                                    >
                                        {msg}
                                    </p>
                                ))}
                            </div>
                        )}
                        {step === 2 && <p className={`text-xs mt-1 ${accentClasses.muted}`}>Step 2: Role Details</p>}
                    </div>
                    <button onClick={onClose} className={`p-2 rounded-full hover:bg-amber-900/30 transition shadow-lg`}>
                        <X size={20} className="text-amber-500" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 md:p-8 scrollbar-custom" ref={contentRef}>
                    {step === 1 && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
                            <div className="mb-6 border-l-2 border-amber-500 pl-4 py-1">
                                <h3 className="text-amber-400 font-cinzel text-lg">Your Time @ LDCE</h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className={`text-xs uppercase tracking-widest ${accentClasses.muted}`}>Full Name <span className="text-red-500">*</span></label>
                                    <input name="name" value={formData.name} onChange={handleChange} className={`w-full p-3 rounded-xl border outline-none transition-all ${accentClasses.input}`} placeholder="Dr. John Doe" />
                                </div>

                                <div className="space-y-2">
                                    <label className={`text-xs uppercase tracking-widest ${accentClasses.muted}`}>Program <span className="text-red-500">*</span></label>
                                    <div className="flex flex-wrap gap-2 mt-1">
                                        {QUALIFICATIONS.map(q => (
                                            <button
                                                key={q}
                                                type="button"
                                                onClick={() => handleChange({ target: { name: 'qualification', value: q } })}
                                                className={`px-6 py-2 border rounded-xl transition-all duration-300 font-cinzel tracking-widest uppercase text-xs
                                            ${formData.qualification === q
                                                        ? 'bg-amber-600/20 shadow-[0_0_10px_rgba(217,119,6,0.2)] border-amber-500 text-amber-200'
                                                        : 'bg-black/40 border-amber-900/40 text-amber-100/50 hover:border-amber-700/50 hover:bg-black'}`}
                                            >
                                                {q}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className={`text-xs uppercase tracking-widest ${accentClasses.muted}`}>Branch <span className="text-red-500">*</span></label>
                                    <div className="relative">
                                        <select
                                            name="branch"
                                            value={formData.branch}
                                            onChange={handleChange}
                                            disabled={!formData.qualification}
                                            className={`w-full p-3 rounded-xl border outline-none transition-all ${accentClasses.input} ${!formData.qualification ? 'opacity-30 cursor-not-allowed' : ''}`}
                                        >
                                            <option value="" disabled>{formData.qualification ? 'Select your branch' : 'Select qualification first'}</option>
                                            {availableBranches.map(b => (
                                                <option key={b} value={b} className="bg-stone-900 text-amber-100">{b}</option>
                                            ))}
                                        </select>
                                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-amber-500">
                                            <ChevronRight className="rotate-90" size={16} />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className={`text-xs uppercase tracking-widest ${accentClasses.muted}`}>Year of Passing <span className="text-red-500">*</span></label>
                                    <input type="number" name="yearOfPassing" value={formData.yearOfPassing} onInput={handleChange} onChange={handleChange} className={`w-full p-3 rounded-xl border outline-none transition-all ${accentClasses.input}`} placeholder="e.g. 2018" />
                                </div>

                                <div className="space-y-2">
                                    <label className={`text-xs uppercase tracking-widest ${accentClasses.muted}`}>Company Name <span className="text-red-500">*</span></label>
                                    <input name="companyName" value={formData.companyName} onChange={handleChange} className={`w-full p-3 rounded-xl border outline-none transition-all ${accentClasses.input}`} placeholder="E.g. Nvidia" />
                                </div>

                                <div className="space-y-2">
                                    <label className={`text-xs uppercase tracking-widest ${accentClasses.muted}`}>Current Designation <span className="text-red-500">*</span></label>
                                    <input name="designation" value={formData.designation} onChange={handleChange} className={`w-full p-3 rounded-xl border outline-none transition-all ${accentClasses.input}`} placeholder="E.g. Senior Developer" />
                                </div>
                            </div>

                            <div className="mt-10 mb-6 border-l-2 border-amber-500 pl-4 py-1">
                                <h3 className="text-amber-400 font-cinzel text-lg">Area of Interest<span className="text-red-500 text-sm">*</span></h3>
                                <p className={`text-xs mt-1 ${accentClasses.muted}`}>Select all that apply to you.</p>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                {ROLES.map((role) => (
                                    <button
                                        key={role}
                                        onClick={() => handleRoleToggle(role)}
                                        className={`flex items-center justify-center p-4 border rounded-xl transition-all duration-300 font-cinzel tracking-widest uppercase text-xs
                                    ${formData.engagementRoles.includes(role)
                                                ? 'bg-amber-600/20 shadow-[0_0_15px_rgba(217,119,6,0.3)] border-amber-500 text-amber-200'
                                                : 'bg-black/40 border-amber-900/40 text-amber-100/50 hover:border-amber-700/50 hover:bg-black'}`}
                                    >
                                        {role}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-10 animate-in fade-in slide-in-from-right-4 relative">

                            {/* Common Contact Details */}
                            <div className="bg-amber-500/5 border border-amber-500/20 p-6 rounded-2xl relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-1 h-full bg-amber-500"></div>
                                <h3 className="text-amber-400 font-cinzel text-xl mb-4">To plan your involvement as {formData.engagementRoles.join(', ')}</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div className="space-y-2">
                                        <label className={`text-xs uppercase tracking-widest ${accentClasses.muted}`}>Email Address <span className="text-red-500">*</span></label>
                                        <input type="email" name="email" value={formData.email} onChange={handleChange} className={`w-full p-3 rounded-xl border outline-none transition-all ${accentClasses.input}`} placeholder="email@example.com" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className={`text-xs uppercase tracking-widest ${accentClasses.muted}`}>Contact Number <span className="text-red-500">*</span></label>
                                        <input type="tel" name="contactNumber" value={formData.contactNumber} onChange={handleChange} required className={`w-full p-3 rounded-xl border outline-none transition-all ${accentClasses.input}`} placeholder="+91" />
                                    </div>
                                </div>
                            </div>

                            {/* Role Specific Forms */}
                            {formData.engagementRoles.map(role => {
                                const isVisitor = role === 'Visitor';
                                const isJudge = role === 'Judge';
                                const isSpeaker = role === 'Speaker';
                                const isDonor = role === 'Donor';
                                const isSponsor = role === 'Sponsor';

                                let category = `${role.toLowerCase()}Details`;

                                return (
                                    <div key={role} className="bg-white/[0.02] border border-amber-900/20 p-6 rounded-2xl relative overflow-hidden">
                                        <div className="absolute top-0 left-0 w-1 h-full bg-amber-500/50"></div>
                                        <h3 className="text-amber-400 font-cinzel text-xl mb-4">{role} Selection Details</h3>

                                        <div className="grid grid-cols-1 gap-5">
                                            {isVisitor && (
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                    <div className="space-y-4">
                                                        <div className="space-y-2">
                                                            <label className={`text-xs uppercase tracking-widest ${accentClasses.muted}`}>Preferred Day(s)</label>
                                                            <div className="flex flex-wrap gap-2 mt-2">
                                                                {['Day 1', 'Day 2'].map(day => {
                                                                    const isSelected = formData[category].preferredDays.includes(day);
                                                                    return (
                                                                        <button
                                                                            key={day}
                                                                            type="button"
                                                                            onClick={() => handleNestedArrayToggle(category, 'preferredDays', day)}
                                                                            className={`flex items-center gap-2 px-6 py-3 border rounded-xl transition-all duration-300 font-cinzel tracking-widest uppercase text-xs
                                                                            ${isSelected
                                                                                    ? 'bg-amber-600/20 shadow-[0_0_10px_rgba(217,119,6,0.2)] border-amber-500 text-amber-200'
                                                                                    : 'bg-black/40 border-amber-900/40 text-amber-100/50 hover:border-amber-700/50 hover:bg-black'}`}
                                                                        >
                                                                            <span>{day}</span>
                                                                            {isSelected && <Check size={14} className="text-amber-400" />}
                                                                        </button>
                                                                    )
                                                                })}
                                                            </div>
                                                        </div>

                                                        {/* Ceremony Checkboxes */}
                                                        <div className="space-y-3 animate-in fade-in slide-in-from-left-2 duration-300">
                                                            {formData[category].preferredDays.includes('Day 1') && (
                                                                <label className="flex items-center gap-3 cursor-pointer group">
                                                                    <div 
                                                                        onClick={() => handleNestedChange(category, 'openingCeremony', !formData[category].openingCeremony)}
                                                                        className={`w-5 h-5 rounded border flex items-center justify-center transition-all ${formData[category].openingCeremony ? 'bg-amber-500 border-amber-500' : 'bg-black/40 border-amber-900/40 group-hover:border-amber-700/50'}`}
                                                                    >
                                                                        {formData[category].openingCeremony && <Check size={12} className="text-black" />}
                                                                    </div>
                                                                    <span className={`text-xs uppercase tracking-wider ${formData[category].openingCeremony ? 'text-amber-200' : 'text-amber-100/50'}`}>Attend Opening Ceremony</span>
                                                                </label>
                                                            )}
                                                            {formData[category].preferredDays.includes('Day 2') && (
                                                                <label className="flex items-center gap-3 cursor-pointer group">
                                                                    <div 
                                                                        onClick={() => handleNestedChange(category, 'closingCeremony', !formData[category].closingCeremony)}
                                                                        className={`w-5 h-5 rounded border flex items-center justify-center transition-all ${formData[category].closingCeremony ? 'bg-amber-500 border-amber-500' : 'bg-black/40 border-amber-900/40 group-hover:border-amber-700/50'}`}
                                                                    >
                                                                        {formData[category].closingCeremony && <Check size={12} className="text-black" />}
                                                                    </div>
                                                                    <span className={`text-xs uppercase tracking-wider ${formData[category].closingCeremony ? 'text-amber-200' : 'text-amber-100/50'}`}>Attend Closing Ceremony</span>
                                                                </label>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="space-y-2">
                                                        <label className={`text-xs uppercase tracking-widest ${accentClasses.muted}`}>Preferred Time Slot</label>
                                                        <TimeSlotPicker
                                                            selectedSlot={formData[category].preferredTime}
                                                            onSelect={(val) => handleNestedChange(category, 'preferredTime', val)}
                                                            accentClasses={accentClasses}
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {isJudge && (
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                                    <div className="space-y-2">
                                                        <label className={`text-xs uppercase tracking-widest ${accentClasses.muted}`}>Domain of Expertise <span className="text-red-500">*</span></label>
                                                        <input value={formData[category].domain} onChange={(e) => handleNestedChange(category, 'domain', e.target.value)} className={`w-full p-3 rounded-xl border outline-none transition-all ${accentClasses.input}`} placeholder="e.g. AI / Web Dev" />
                                                    </div>
                                                    <div className="space-y-2 md:col-span-2">
                                                        <label className={`text-xs uppercase tracking-widest ${accentClasses.muted}`}>Prior Evaluation Experience</label>
                                                        <textarea rows="2" value={formData[category].priorExperience} onChange={(e) => handleNestedChange(category, 'priorExperience', e.target.value)} className={`w-full p-3 rounded-xl border outline-none transition-all ${accentClasses.input}`} placeholder="Mention any past judging experience..." />
                                                    </div>
                                                </div>
                                            )}

                                            {isSpeaker && (
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                    <div className="space-y-2">
                                                        <label className={`text-xs uppercase tracking-widest ${accentClasses.muted}`}>Speaking Domain <span className="text-red-500">*</span></label>
                                                        <input value={formData[category].domain} onChange={(e) => handleNestedChange(category, 'domain', e.target.value)} className={`w-full p-3 rounded-xl border outline-none transition-all ${accentClasses.input}`} placeholder="e.g. Career Growth in Tech" />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <label className={`text-xs uppercase tracking-widest ${accentClasses.muted}`}>Preferred Time Slot</label>
                                                        <TimeSlotPicker
                                                            selectedSlot={formData[category].preferredTimeSlot}
                                                            onSelect={(val) => handleNestedChange(category, 'preferredTimeSlot', val)}
                                                            accentClasses={accentClasses}
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {(isDonor || isSponsor) && (
                                                <div className="md:col-span-2">
                                                    <p className="text-amber-500/60 text-xs italic bg-amber-500/10 p-4 rounded-xl border border-amber-900/30 leading-relaxed">
                                                        Note: A member of our team will schedule a call/meeting with you using the contact details provided above.
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}

                            {/* PDF Review Cards Based on selections */}
                            <div className="mt-8 pt-8 border-t border-amber-900/30">
                                <h4 className="font-cinzel text-lg text-amber-500 mb-4 flex items-center gap-2">
                                    <Download size={18} />
                                    Documents to be sent
                                </h4>
                                <p className={`text-sm mb-6 ${accentClasses.muted}`}>Upon submission, the following documents will be emailed to your provided email address and automatically downloaded right here.</p>
                                <div className="flex flex-wrap gap-4">
                                    {getRequiredDocs().map(key => {
                                        const info = DOCS_MAP[key] || { label: key, icon: FileText };
                                        const Icon = info.icon;
                                        return (
                                            <div key={key} className="flex items-center gap-3 bg-black/60 border border-amber-900/40 rounded-xl px-4 py-3 min-w-[200px]" >
                                                <Icon className="text-amber-500 opacity-70" size={20} />
                                                <span className="text-sm font-medium text-amber-100">{info.label}</span>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="p-4 px-6 border-t border-amber-900/30 bg-[#0a0601]/90 flex justify-between items-center z-20 sticky bottom-0">
                    {step > 1 ? (
                        <button onClick={handleBack} className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold uppercase tracking-widest text-xs border border-amber-900/50 text-amber-100 hover:bg-amber-900/20 transition-all`}>
                            <ChevronLeft size={16} /> Back
                        </button>
                    ) : <div></div>}

                    {step === 1 ? (
                        <button onClick={handleNext} className={`flex items-center gap-2 px-8 py-3 rounded-xl font-bold uppercase tracking-widest text-xs transition-all shadow-lg shadow-amber-900/20 ${accentClasses.button}`}>
                            Next Step <ChevronRight size={16} />
                        </button>
                    ) : (
                        <button
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                            className={`flex items-center gap-2 px-8 py-3 rounded-xl font-bold uppercase tracking-widest text-xs transition-all shadow-lg ${isSubmitting ? 'bg-amber-800 text-amber-500/50 cursor-not-allowed' : `${accentClasses.button} shadow-amber-900/20`}`}
                        >
                            {isSubmitting ? <><Loader2 size={16} className="animate-spin" /> Submitting...</> : <><Check size={16} /> Submit & Request Documents</>}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
