import { useEffect, useState, useRef, useMemo } from 'react';
import { User, Mail, Phone, Award, Calendar, LogOut, Shield, Ticket, Edit3, X, Loader2, Download, Users, Lock, CheckCircle2, Info } from 'lucide-react';
import gsap from 'gsap';
import { authMe, profileGetEvents, profileGetTickets, profileUpdate, profileChangePassword, removeToken } from '../api';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import TicketTemplate from './TicketTemplate';
import { isHackathonEvent } from '../lib/eventPolicies';

export default function ProfilePage({ onBack, onNavigate, onLogout, setGlobalUser, addToCart }) {
    const [user, setUser] = useState(null);
    const [events, setEvents] = useState([]);
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editNameMode, setEditNameMode] = useState(false);
    const [changePwdMode, setChangePwdMode] = useState(false);
    const [editData, setEditData] = useState({});
    const [pwdData, setPwdData] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
    const [editSaving, setEditSaving] = useState(false);
    const [editError, setEditError] = useState('');
    const [activeTab, setActiveTab] = useState('events');
    const [downloadingGroup, setDownloadingGroup] = useState(null);
    const headerRef = useRef(null);
    const contentRef = useRef(null);
    const ticketRef = useRef(null);

    const groupedTickets = useMemo(() => {
        const map = new Map();
        tickets.forEach(t => {
            const key = t.teamId ? `team_${t.teamId._id}_${t.eventId?._id}` : `solo_${t.ticketId}`;
            if (!map.has(key)) {
                map.set(key, { key, isTeam: !!t.teamId, event: t.eventId, team: t.teamId, members: [] });
            }
            map.get(key).members.push(t);
        });
        return Array.from(map.values());
    }, [tickets]);

    useEffect(() => {
        if (headerRef.current) {
            gsap.fromTo(headerRef.current,
                { y: -30, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out', delay: 0.1 }
            );
        }
        if (contentRef.current) {
            gsap.fromTo(contentRef.current,
                { y: 40, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.7, ease: 'power2.out', delay: 0.3 }
            );
        }

        const load = async () => {
            try {
                const [meRes, evRes, tkRes] = await Promise.all([
                    authMe(),
                    profileGetEvents(),
                    profileGetTickets(),
                ]);
                setUser(meRes.data.user);
                setEvents(evRes.data.events);
                setTickets(tkRes.data.tickets);
            } catch {
                removeToken();
                onBack();
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [onBack]);

    const handleLogout = () => {
        if (onLogout) {
            onLogout();
        } else {
            removeToken();
            onBack();
        }
    };

    const handleDownloadTicket = async (group) => {
        setDownloadingGroup(group);

        await new Promise((resolve) => requestAnimationFrame(resolve));
        await new Promise((resolve) => requestAnimationFrame(resolve));
        await new Promise((resolve) => setTimeout(resolve, 120));

        const element = ticketRef.current;
        if (!element) {
            setDownloadingGroup(null);
            return;
        }

        try {
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();

            const renderedPages = Array.from(element.querySelectorAll('.ticket-pdf-page'));
            const pages = renderedPages.length > 0 ? renderedPages : [element];

            for (let i = 0; i < pages.length; i += 1) {
                const pageEl = pages[i];
                const canvas = await html2canvas(pageEl, {
                    backgroundColor: '#ffffff',
                    scale: 1.8,
                    useCORS: true,
                    logging: false,
                });
                const imgData = canvas.toDataURL('image/png');
                if (i > 0) pdf.addPage();

                let drawWidth = pdfWidth;
                let drawHeight = (canvas.height * drawWidth) / canvas.width;

                if (drawHeight > pdfHeight) {
                    drawHeight = pdfHeight;
                    drawWidth = (canvas.width * drawHeight) / canvas.height;
                }

                const offsetX = (pdfWidth - drawWidth) / 2;
                const offsetY = (pdfHeight - drawHeight) / 2;

                pdf.addImage(imgData, 'PNG', offsetX, offsetY, drawWidth, drawHeight);
            }

            pdf.save(`Lakshya26_Ticket_${(group.event?.title || 'Event').replace(/\s+/g, '_')}.pdf`);
        } catch (error) {
            console.error('Error generating PDF:', error);
            alert('Ticket download failed. Please try again.');
        } finally {
            setDownloadingGroup(null);
        }
    };

    if (loading) {
        return (
            <div className="relative w-full h-full flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-purple-500/40 border-t-purple-400 rounded-full animate-spin" />
            </div>
        );
    }

    if (!user) return null;

    const initials = user.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '';
    const flagshipCount = events.filter(e => e.event?.category === 'flagship').length;

    return (
        <div className="relative w-full h-full flex flex-col overflow-hidden">
            <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(20,10,0,0.6) 0%, rgba(10,5,0,0.8) 50%, rgba(5,2,0,0.9) 100%)' }} />
            <div className="absolute top-0 right-1/4 w-[500px] h-[500px] rounded-full blur-[160px] pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(200,100,0,0.07), transparent)' }} />

            {/* Header */}
            <div ref={headerRef} className="relative z-20 flex items-center justify-between px-6 py-4 border-b border-amber-900/20">
                <button onClick={onBack}
                    className="group flex items-center gap-2 px-4 py-2 rounded text-sm font-cinzel tracking-wider uppercase transition-all duration-300 border border-amber-700/40 text-amber-300/80 hover:text-amber-100 hover:bg-white/5">
                    <span className="transition-transform duration-300 group-hover:-translate-x-1">←</span>
                    <span>Dashboard</span>
                </button>
                <div className="flex flex-col items-end">
                    <span className="font-cinzel font-bold text-sm tracking-widest uppercase text-amber-500">My Profile</span>
                    <span className="font-oxanium text-[10px] tracking-widest uppercase text-stone-500">Participant ID: #{user.id?.slice(-6).toUpperCase() || 'DEMO'}</span>
                </div>
            </div>

            <div ref={contentRef} className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden scrollbar-custom px-6 py-8 pb-32 pb-safe">
                <div className="max-w-4xl mx-auto space-y-8">

                    {/* Profile card */}
                    <div className="rounded-2xl border border-amber-800/30 bg-stone-950/50 backdrop-blur-md p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8 shadow-xl">
                        <div className="relative shrink-0">
                            <div className="w-28 h-28 rounded-full flex items-center justify-center text-4xl font-cinzel font-bold text-stone-950 border-4 border-amber-500/40 shadow-[0_0_30px_rgba(245,158,11,0.2)]"
                                style={{ background: 'linear-gradient(135deg, #FCD34D, #D97706)' }}>
                                {initials}
                            </div>
                            <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-green-500 border-[3px] border-stone-950 flex items-center justify-center shadow-lg">
                                <div className="w-2.5 h-2.5 rounded-full bg-white" />
                            </div>
                        </div>

                        <div className="flex-1 text-center sm:text-left min-w-0">
                            <h1 className="font-cinzel text-3xl font-bold bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-600 bg-clip-text text-transparent mb-1 drop-shadow-sm">
                                {user.name}
                            </h1>
                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs">
                                <span className="inline-flex items-center gap-2 text-stone-300/80 border border-stone-700/40 bg-black/40 px-3 py-1.5 rounded font-mono">
                                    <Mail size={12} className="text-amber-500/70" /> {user.email}
                                </span>
                                {user.phone && (
                                    <span className="inline-flex items-center gap-2 text-stone-300/80 border border-stone-700/40 bg-black/40 px-3 py-1.5 rounded font-mono">
                                        <Phone size={12} className="text-amber-500/70" /> {user.phone}
                                    </span>
                                )}
                            </div>
                            <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-3 text-xs text-stone-400">
                                {user.college && <span className="bg-stone-900 border border-amber-900/20 px-2 py-1 rounded">🎓 {user.college}</span>}
                                {user.branch && <span className="bg-stone-900 border border-amber-900/20 px-2 py-1 rounded">⚙️ {user.branch}</span>}
                                {user.year && <span className="bg-stone-900 border border-amber-900/20 px-2 py-1 rounded">📅 {user.year}</span>}
                                {user.gender && <span className="bg-stone-900 border border-amber-900/20 px-2 py-1 rounded">👤 {user.gender}</span>}
                            </div>
                            <div className="flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-2 sm:gap-3 text-xs font-light tracking-wide mt-3">
                                {user.createdAt && (
                                    <span className="text-amber-100/30 flex items-center gap-1">
                                        Participant member since {new Date(user.createdAt).toLocaleDateString()}
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-col items-stretch sm:items-end gap-3 shrink-0 w-full sm:w-auto mt-4 sm:mt-0 pt-4 sm:pt-0 border-t border-amber-900/20 sm:border-0">
                            <button
                                onClick={() => { setEditData({ name: user.name, phone: user.phone, college: user.college, branch: user.branch, year: user.year, gender: user.gender }); setEditNameMode(true); setEditError(''); }}
                                className="group flex items-center justify-center sm:justify-start gap-2 px-5 py-2.5 rounded border border-amber-700/30 text-amber-300/80 text-xs font-oxanium uppercase tracking-widest hover:bg-amber-900/30 transition-all">
                                <User size={14} className="group-hover:scale-110 transition-transform" /> Edit Profile
                            </button>
                            <button
                                onClick={() => { setPwdData({ oldPassword: '', newPassword: '', confirmPassword: '' }); setChangePwdMode(true); setEditError(''); }}
                                className="group flex items-center justify-center sm:justify-start gap-2 px-5 py-2.5 rounded border border-amber-700/30 text-amber-300/80 text-xs font-oxanium uppercase tracking-widest hover:bg-amber-900/30 transition-all">
                                <Lock size={14} className="group-hover:scale-110 transition-transform" /> Change Password
                            </button>
                            <button
                                onClick={handleLogout}
                                className="group flex items-center justify-center sm:justify-start gap-2 px-5 py-2.5 rounded border border-red-900/40 text-red-400/80 text-xs font-oxanium uppercase tracking-widest hover:bg-red-950/30 transition-all hover:border-red-800/60">
                                <LogOut size={14} className="group-hover:-translate-x-1 transition-transform" /> Sign Out
                            </button>
                        </div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-3 sm:gap-6">
                        {[
                            { label: 'Events active', value: events.length, icon: Calendar, color: 'text-blue-400' },
                            { label: 'Total Tickets', value: tickets.length, icon: Ticket, color: 'text-amber-400' },
                            { label: 'Flagship registered', value: flagshipCount, icon: Award, color: 'text-yellow-500' },
                        ].map(stat => (
                            <div key={stat.label} className="rounded-xl border border-amber-900/20 bg-stone-900/40 p-5 text-center shadow-lg backdrop-blur-sm group hover:border-amber-700/30 transition-colors">
                                <stat.icon size={24} className={`${stat.color} mx-auto mb-3 opacity-80 group-hover:scale-110 group-hover:opacity-100 transition-all`} />
                                <div className="font-cinzel text-3xl font-bold tracking-widest text-white mb-1 group-hover:text-amber-100 transition-colors">{stat.value}</div>
                                <div className="text-[10px] sm:text-xs text-stone-400/60 uppercase tracking-widest font-mono line-clamp-1">{stat.label}</div>
                            </div>
                        ))}
                    </div>

                    {/* Tabs */}
                    <div className="flex gap-2 border-b border-amber-900/30 pb-px mb-6">
                        {['events', 'tickets'].map(tab => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-6 py-3 text-sm font-cinzel uppercase tracking-[0.2em] font-bold transition-all border-b-2 ${activeTab === tab
                                    ? 'border-amber-400 text-amber-300'
                                    : 'border-transparent text-stone-500 hover:text-amber-100/60 hover:border-amber-900/50'}`}>
                                {tab}
                            </button>
                        ))}
                    </div>

                    {/* Events tab */}
                    {activeTab === 'events' && (
                        <div className="space-y-4">
                            {events.length === 0 ? (
                                <div className="text-center py-16 text-stone-500/60 font-light border border-amber-900/10 rounded-2xl bg-black/20">
                                    <Shield size={40} className="mx-auto mb-4 opacity-20 text-stone-300" />
                                    <p className="tracking-widest uppercase text-xs">No events registered yet.</p>
                                    <button onClick={() => { onBack(); onNavigate && onNavigate(2); }}
                                        className="mt-6 px-6 py-2 border border-amber-700/40 text-amber-400 hover:bg-amber-900/30 rounded text-xs uppercase tracking-widest transition-colors font-mono">
                                        Browse Events
                                    </button>
                                </div>
                            ) : events.map(ev => {
                                const isHackathon = isHackathonEvent(ev.event);
                                // Generalize: any team event that is paid but not yet confirmed
                                const isTeamEvent = !!ev.teamId;
                                const isPaidEvent = ev.event?.isPaid !== false && (ev.event?.registrationFee > 0 || ev.event?.pricingConfig?.perPersonAmount > 0 || ev.event?.pricingConfig?.perTeamAmount > 0);
                                
                                // Compare IDs safely (string vs string)
                                const isLeader = ev.teamId?.leaderId && String(ev.teamId.leaderId) === String(user.id);
                                
                                // Determine the true status based on leader's status if available
                                const effectiveStatus = ev.leaderStatus || ev.status;
                                
                                const isNotConfirmed = !["confirmed", "completed"].includes(effectiveStatus);
                                
                                // They are eligible for payment flow ONLY if the leader's status is pending.
                                // If leader's status is waitlisted, they are just waitlisted.
                                const isEligibleForPayment = isTeamEvent && isPaidEvent && isNotConfirmed && ['pending', 'selected'].includes(effectiveStatus);

                                const isWaitlistedHackathon = isHackathon && effectiveStatus === 'waitlisted';
                                const isCancelledHackathon = isHackathon && effectiveStatus === 'cancelled';

                                let displayStatus = effectiveStatus;
                                if (isHackathon) {
                                    if (!isLeader) {
                                        if (['pending', 'selected'].includes(effectiveStatus)) displayStatus = 'Waiting for leader to pay';
                                        else if (effectiveStatus === 'confirmed' || effectiveStatus === 'completed') displayStatus = 'Team Registered & Paid';
                                    } else {
                                        if (['pending', 'selected'].includes(effectiveStatus)) displayStatus = 'Payment Required';
                                    }
                                }

                                return (
                                    <div key={ev.registrationId || ev._id} className="rounded-xl border border-stone-800/60 bg-stone-950/80 p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-5 hover:border-amber-900/50 transition-colors group shadow-md">

                                        {/* Left: status dot + content */}
                                        <div className="flex items-center gap-5 flex-1 min-w-0">
                                            <div className={`w-2.5 h-2.5 rounded-full shrink-0 shadow-[0_0_10px_currentColor] 
                                                ${(effectiveStatus === 'completed' || effectiveStatus === 'confirmed') ? 'bg-green-500 text-green-500' :
                                                  effectiveStatus === 'waitlisted' ? 'bg-blue-500 text-blue-500' :
                                                  effectiveStatus === 'cancelled' ? 'bg-red-500 text-red-500' :
                                                  'bg-amber-500 text-amber-500 animate-pulse'}`}
                                            />
                                            <div className="flex-1 min-w-0">
                                                {/* Title + flagship badge */}
                                                <div className="flex items-center gap-3 mb-1.5 flex-wrap">
                                                    <h3 className="font-cinzel text-lg text-amber-50 font-medium tracking-wide group-hover:text-amber-200 transition-colors">
                                                        {ev.event?.title}
                                                    </h3>
                                                    {ev.event?.isFlagship && (
                                                        <span className="text-[10px] px-2.5 py-0.5 rounded border border-amber-500/30 font-mono tracking-widest uppercase bg-amber-900/20 text-amber-400">
                                                            flagship
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Date / Team / Referral — rendered once */}
                                                <div className="flex items-center gap-4 text-xs text-stone-400/70 font-mono tracking-wide flex-wrap">
                                                    <span className="flex items-center gap-1.5">
                                                        <Calendar size={12} className="text-stone-500" />{ev.event?.date || 'TBA'}
                                                    </span>
                                                    {ev.team && (
                                                        <span className="flex items-center gap-1.5">
                                                            <Users size={12} className="text-stone-500" />{ev.team}
                                                        </span>
                                                    )}
                                                    {ev.referralCodeUsed && (
                                                        <span className="flex items-center gap-1.5 text-amber-500/80">
                                                            <Shield size={10} className="text-amber-600/50" /> Ref: {ev.referralCodeUsed}
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Hackathon status messages */}
                                                {isWaitlistedHackathon && (
                                                    <p className="mt-2 text-[10px] text-blue-400/80 font-mono uppercase tracking-wider">
                                                        You are currently on the waitlist. Payment will open automatically if your team is selected.
                                                    </p>
                                                )}
                                                {isCancelledHackathon && (
                                                    <p className="mt-2 text-[10px] text-red-400/80 font-mono uppercase tracking-wider">
                                                        Your hackathon registration is no longer active. Please contact organizers.
                                                    </p>
                                                )}
                                                {isEligibleForPayment && (
                                                    <div className="mt-3 p-3 rounded-lg border bg-stone-900/40">
                                                        {isLeader ? (
                                                            <div className="space-y-1">
                                                                <p className="text-xs text-green-400 font-mono uppercase tracking-wider flex items-center gap-2">
                                                                    <CheckCircle2 size={14} className="shrink-0" />
                                                                    Selected/Eligible for payment
                                                                </p>
                                                                <p className="text-[10px] text-stone-400 leading-relaxed">
                                                                    Complete the payment below to confirm your team's registration and enable offline attendance for all team members.
                                                                </p>
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-1.5 border-amber-900/30 bg-amber-950/20">
                                                                <p className="text-xs text-amber-400 font-mono uppercase tracking-wider flex items-center gap-2">
                                                                    <Info size={14} className="shrink-0" />
                                                                    Waiting for team leader to pay
                                                                </p>
                                                                <p className="text-[10px] text-stone-300 leading-relaxed">
                                                                    Your team has been selected! However, <span className="text-amber-400 font-semibold">your team leader must complete the payment</span> before you and your team members are eligible to attend the hackathon offline.
                                                                </p>
                                                                <p className="text-[10px] text-stone-500 italic">
                                                                    Please coordinate with your team leader to complete the registration process.
                                                                </p>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Right: action buttons + status badge */}
                                        <div className="flex items-center gap-3 shrink-0">
                                            {isEligibleForPayment && isLeader && (
                                                <button
                                                    onClick={() => onNavigate('hackathon-checkout', ev)}
                                                    className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-stone-950 text-[10px] font-oxanium font-bold tracking-widest uppercase rounded transition-all shadow-[0_0_15px_rgba(217,119,6,0.3)]">
                                                    Pay Hackathon Fee
                                                </button>
                                            )}
                                            <span className={`text-[10px] font-oxanium tracking-widest font-bold px-4 py-1.5 rounded uppercase border text-center
                                                ${(effectiveStatus === 'completed' || effectiveStatus === 'confirmed') ? 'bg-green-950/30 text-green-400 border-green-800/40' :
                                                  effectiveStatus === 'waitlisted' ? 'bg-blue-950/30 text-blue-400 border-blue-800/40' :
                                                  effectiveStatus === 'cancelled' ? 'bg-red-950/30 text-red-400 border-red-800/40' :
                                                  'bg-amber-950/30 text-amber-400 border-amber-800/40'}`}>
                                                {displayStatus}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Tickets tab */}
                    {activeTab === 'tickets' && (
                        <div className="space-y-8">
                            {groupedTickets.length === 0 ? (
                                <div className="text-center py-12 text-amber-500/40 font-light border border-amber-900/10 rounded-2xl bg-black/20">
                                    <Ticket size={40} className="mx-auto mb-4 opacity-30 text-amber-400" />
                                    <p className="tracking-widest uppercase text-xs font-mono">No active tickets.</p>
                                </div>
                            ) : groupedTickets.map(group => (
                                <div key={group.key} className="flex flex-col gap-4">
                                    {/* Premium Ticket Card */}
                                    <div id={`ticketGroup-${group.key}`} className="relative rounded-2xl border border-amber-500/30 bg-stone-950/90 p-1 flex flex-col gap-0 shadow-[0_0_40px_rgba(245,158,11,0.1)] overflow-hidden" style={{ minWidth: '100%' }}>
                                        <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-amber-900/10 pointer-events-none" />

                                        {/* Ticket Header */}
                                        <div className="bg-gradient-to-r from-amber-950/40 to-black/60 p-5 sm:p-6 border-b border-amber-900/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <h2 className="font-cinzel text-xl sm:text-2xl text-amber-400 font-bold tracking-widest uppercase drop-shadow-md">{group.event?.title}</h2>
                                                    {group.isTeam && (
                                                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-amber-500 text-black font-bold uppercase tracking-widest">Team Pass</span>
                                                    )}
                                                </div>
                                                {group.isTeam && (
                                                    <div className="flex items-center gap-2">
                                                        <p className="text-xs font-mono text-amber-200/70 uppercase tracking-widest border border-amber-900/50 inline-block px-2 py-0.5 rounded bg-black/40">
                                                            Team: {group.team?.teamName}
                                                        </p>
                                                        <p className="text-[10px] text-amber-100/40 font-mono tracking-widest uppercase">
                                                            • {group.members.length} Members
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="text-left sm:text-right w-full sm:w-auto flex justify-between sm:flex-col sm:justify-start">
                                                <p className="text-[10px] text-amber-100/40 uppercase tracking-[0.2em] font-mono">{group.event?.date}</p>
                                                <p className="text-[10px] text-amber-100/40 uppercase tracking-[0.2em] font-mono sm:mt-1">{group.event?.venue}</p>
                                            </div>
                                        </div>

                                        {/* Ticket Body: Members */}
                                        <div className="flex flex-col">
                                            {[...group.members]
                                                .sort((a, b) => {
                                                    // Leader first (ObjectId vs string safe)
                                                    const lid = group.team?.leaderId != null ? String(group.team.leaderId) : '';
                                                    const aIsLeader = lid && String(a.userId?._id || '') === lid;
                                                    const bIsLeader = lid && String(b.userId?._id || '') === lid;
                                                    if (aIsLeader && !bIsLeader) return -1;
                                                    if (!aIsLeader && bIsLeader) return 1;
                                                    // Then by name
                                                    return (a.userId?.name || '').localeCompare(b.userId?.name || '');
                                                })
                                                .map((t, index, sortedArr) => (
                                                <div key={t.ticketId} className={`flex flex-col sm:flex-row items-center gap-6 p-5 sm:p-6 bg-black/40 relative ${index !== sortedArr.length - 1 ? 'border-b border-amber-900/30 border-dashed' : ''}`}>

                                                    {/* QR Code */}
                                                    <div className="shrink-0 w-24 h-24 sm:w-28 sm:h-28 bg-white p-1.5 rounded-lg border-2 border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.2)] flex items-center justify-center relative overflow-hidden">
                                                        {t.qrData ? (
                                                            <img src={t.qrData} alt="QR" className="w-full h-full object-contain" />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center bg-stone-100 border border-stone-300">
                                                                <span className="text-[8px] text-stone-400 uppercase font-mono text-center leading-tight">Dummy QR<br />Space</span>
                                                            </div>
                                                        )}
                                                        <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-amber-600 m-[-2px]"></div>
                                                        <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-amber-600 m-[-2px]"></div>
                                                        <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-amber-600 m-[-2px]"></div>
                                                        <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-amber-600 m-[-2px]"></div>
                                                    </div>

                                                    {/* Pass Info */}
                                                    <div className="flex-1 min-w-0 w-full text-center sm:text-left">
                                                        <div className="inline-block px-3 py-1 mb-2 border border-amber-900/50 bg-amber-950/30 rounded text-[10px] font-mono text-amber-500/80 uppercase tracking-widest shadow-inner">
                                                            Ticket ID: {t.ticketId}
                                                        </div>
                                                        <div className="text-lg sm:text-xl text-amber-50 mt-1 font-bold tracking-widest font-cinzel uppercase">
                                                            <User size={16} className="inline mr-2 text-amber-500/70 mb-1" />
                                                            {String(t.userId?._id || '') === String(user?.id || '') ? 'You' : (t.userId?.name || 'Team Member')}
                                                            {String(t.userId?._id || '') !== String(user?.id || '') && t.userId?.name && <span className="text-xs text-amber-100/40 ml-2 font-mono normal-case">({t.userId.name})</span>}
                                                        </div>
                                                        <div className="text-[10px] text-amber-100/30 font-mono mt-1 break-all">
                                                            {t.userId?.email}
                                                        </div>
                                                        {group.isTeam && (
                                                            <div className="mt-3 flex justify-center sm:justify-start">
                                                                {String(group.team.leaderId || '') === String(t.userId?._id || '') ? (
                                                                    <span className="bg-amber-600/20 text-yellow-500 px-3 py-1 rounded text-[10px] border border-amber-500/30 uppercase tracking-[0.2em] font-mono font-bold">Team Leader</span>
                                                                ) : (
                                                                    <span className="bg-stone-800/60 text-stone-300 px-3 py-1 rounded text-[10px] border border-stone-600/50 uppercase tracking-[0.2em] font-mono font-bold">Team Member</span>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Status Stamp */}
                                                    <div className="shrink-0 border-t sm:border-t-0 sm:border-l-2 border-amber-900/30 sm:border-dashed pt-4 sm:pt-0 sm:pl-6 w-full sm:w-auto flex justify-center mt-4 sm:mt-0">
                                                        <div className={`text-[11px] sm:text-[13px] uppercase tracking-[0.3em] font-bold px-4 py-3 sm:py-8 rounded-lg shrink-0 border-2 font-mono flex items-center justify-center min-w-[120px] transform sm:-rotate-90
                                                            ${t.status === 'active' ? 'bg-green-950/20 text-green-400 border-green-800/40 shadow-[0_0_20px_rgba(74,222,128,0.1)]' : 'bg-red-950/20 text-red-400 border-red-800/40'}`}>
                                                            {t.status}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => handleDownloadTicket(group)}
                                        disabled={downloadingGroup?.key === group.key}
                                        className="self-center sm:self-start flex items-center gap-2 px-6 py-3 rounded-lg text-xs font-oxanium font-bold tracking-widest uppercase transition-all bg-amber-900/20 border border-amber-700/50 text-amber-200 hover:text-white hover:bg-amber-800/40 shadow-[0_0_20px_rgba(245,158,11,0.15)] group disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {downloadingGroup?.key === group.key ? (
                                            <><Loader2 size={16} className="animate-spin" /> Generating...</>
                                        ) : (
                                            <><Download size={16} className="group-hover:-translate-y-1 transition-transform" /> Download {group.isTeam ? 'Team ' : ''}Pass</>
                                        )}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Edit Profile Modal */}
            {editNameMode && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto" onClick={() => setEditNameMode(false)}>
                    <div className="bg-[#050505] border border-amber-800/50 rounded-2xl p-6 w-full max-w-lg shadow-2xl shadow-amber-900/20 my-auto" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-6 border-b border-amber-900/30 pb-4">
                            <h3 className="font-cinzel text-xl text-amber-100 font-bold tracking-wide">Update Profile</h3>
                            <button onClick={() => setEditNameMode(false)} className="text-amber-500/50 hover:text-amber-400 transition-colors">
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={async (e) => {
                            e.preventDefault();
                            setEditSaving(true);
                            setEditError('');
                            try {
                                const res = await profileUpdate(editData);
                                setUser(res.data.user);
                                if (setGlobalUser) setGlobalUser(res.data.user);
                                setEditNameMode(false);
                            } catch (err) {
                                setEditError(err.message || 'Update failed');
                            } finally {
                                setEditSaving(false);
                            }
                        }}>
                            <div className="space-y-4 max-h-[60vh] overflow-y-auto scrollbar-custom pr-2 pb-2">
                                <div>
                                    <label className="text-amber-200/60 text-xs uppercase font-mono tracking-widest mb-1.5 block">Full Name</label>
                                    <input type="text" value={editData.name || ''} onChange={e => setEditData({ ...editData, name: e.target.value })}
                                        className="w-full px-4 py-3 bg-black/60 border border-amber-900/40 rounded text-amber-100 placeholder-amber-100/30 focus:border-amber-500/60 focus:outline-none focus:ring-1 focus:ring-amber-500/30 transition-all text-sm font-light shadow-inner" required />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-amber-200/60 text-xs uppercase font-mono tracking-widest mb-1.5 block">Phone Number</label>
                                        <input type="tel" value={editData.phone || ''} onChange={e => setEditData({ ...editData, phone: e.target.value })}
                                            className="w-full px-4 py-3 bg-black/60 border border-amber-900/40 rounded text-amber-100 placeholder-amber-100/30 focus:border-amber-500/60 focus:outline-none focus:ring-1 focus:ring-amber-500/30 transition-all text-sm font-light shadow-inner" required />
                                    </div>
                                    <div>
                                        <label className="text-amber-200/60 text-xs uppercase font-mono tracking-widest mb-1.5 block">Gender</label>
                                        <select value={editData.gender || ''} onChange={e => setEditData({ ...editData, gender: e.target.value })}
                                            className="w-full px-4 py-3 bg-black/60 border border-amber-900/40 rounded text-amber-100 focus:border-amber-500/60 focus:outline-none focus:ring-1 focus:ring-amber-500/30 transition-all text-sm font-light shadow-inner" required>
                                            <option value="" disabled>Select Gender</option>
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-amber-200/60 text-xs uppercase font-mono tracking-widest mb-1.5 block">College / University</label>
                                    <input type="text" value={editData.college || ''} onChange={e => setEditData({ ...editData, college: e.target.value })}
                                        className="w-full px-4 py-3 bg-black/60 border border-amber-900/40 rounded text-amber-100 placeholder-amber-100/30 focus:border-amber-500/60 focus:outline-none focus:ring-1 focus:ring-amber-500/30 transition-all text-sm font-light shadow-inner" required />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-amber-200/60 text-xs uppercase font-mono tracking-widest mb-1.5 block">Branch / Department</label>
                                        <input type="text" value={editData.branch || ''} onChange={e => setEditData({ ...editData, branch: e.target.value })}
                                            className="w-full px-4 py-3 bg-black/60 border border-amber-900/40 rounded text-amber-100 placeholder-amber-100/30 focus:border-amber-500/60 focus:outline-none focus:ring-1 focus:ring-amber-500/30 transition-all text-sm font-light shadow-inner" required />
                                    </div>
                                    <div>
                                        <label className="text-amber-200/60 text-xs uppercase font-mono tracking-widest mb-1.5 block">Year of Study</label>
                                        <select value={editData.year || ''} onChange={e => setEditData({ ...editData, year: e.target.value })}
                                            className="w-full px-4 py-3 bg-black/60 border border-amber-900/40 rounded text-amber-100 focus:border-amber-500/60 focus:outline-none focus:ring-1 focus:ring-amber-500/30 transition-all text-sm font-light shadow-inner" required>
                                            <option value="" disabled>Select Year</option>
                                            <option value="1st Year">1st Year</option>
                                            <option value="2nd Year">2nd Year</option>
                                            <option value="3rd Year">3rd Year</option>
                                            <option value="4th Year">4th Year</option>
                                            <option value="PG">PG</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {editError && (
                                <p className="text-red-400 text-xs bg-red-950/30 border border-red-800/40 rounded px-4 py-3 mt-4">{editError}</p>
                            )}
                            <button type="submit" disabled={editSaving}
                                className="w-full py-3.5 mt-4 rounded font-cinzel text-sm tracking-widest uppercase text-stone-950 font-bold transition-all hover:scale-[1.02] disabled:opacity-50 shadow-[0_0_20px_rgba(245,158,11,0.2)] hover:shadow-[0_0_30px_rgba(245,158,11,0.4)]"
                                style={{ background: 'linear-gradient(135deg, #F59E0B, #B45309)' }}>
                                {editSaving ? <span className="flex items-center justify-center gap-2"><Loader2 size={16} className="animate-spin" /> Saving…</span> : 'Save Changes'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Change Password Modal */}
            {changePwdMode && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={() => setChangePwdMode(false)}>
                    <div className="bg-[#050505] border border-red-900/10 border-t-amber-900/30 rounded-2xl p-6 w-full max-w-md shadow-2xl shadow-black" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-6 border-b border-white/5 pb-4">
                            <div className="flex flex-col">
                                <h3 className="font-cinzel text-xl text-amber-100 font-bold tracking-wide uppercase">Security Settings</h3>
                                <span className="text-[10px] text-amber-500/40 font-mono tracking-widest uppercase">Change Password</span>
                            </div>
                            <button onClick={() => setChangePwdMode(false)} className="text-amber-500/50 hover:text-amber-400 transition-colors">
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={async (e) => {
                            e.preventDefault();
                            if (pwdData.newPassword !== pwdData.confirmPassword) {
                                setEditError("Passwords don't match"); return;
                            }
                            setEditSaving(true);
                            setEditError('');
                            try {
                                await profileChangePassword({
                                    oldPassword: pwdData.oldPassword,
                                    newPassword: pwdData.newPassword,
                                    confirmPassword: pwdData.confirmPassword
                                });
                                setChangePwdMode(false);
                                alert('Password updated successfully!');
                            } catch (err) {
                                setEditError(err.message || 'Update failed');
                            } finally {
                                setEditSaving(false);
                            }
                        }} className="space-y-5">
                            <div>
                                <label className="text-amber-200/60 text-xs uppercase font-mono tracking-widest mb-1.5 block">Current Password</label>
                                <input type="password" required value={pwdData.oldPassword || ''} onChange={e => setPwdData(prev => ({ ...prev, oldPassword: e.target.value }))}
                                    className="w-full px-4 py-3 bg-black/60 border border-amber-900/40 rounded text-amber-100 placeholder-amber-100/30 focus:border-amber-500/60 focus:outline-none focus:ring-1 focus:ring-amber-500/30 transition-all text-sm font-light shadow-inner" />
                            </div>

                            <div className="h-px bg-white/5 mx-2 my-2" />

                            <div>
                                <label className="text-amber-200/60 text-xs uppercase font-mono tracking-widest mb-1.5 block">New Password</label>
                                <input type="password" required minLength={8} value={pwdData.newPassword || ''} onChange={e => setPwdData(prev => ({ ...prev, newPassword: e.target.value }))}
                                    className="w-full px-4 py-3 bg-black/60 border border-amber-900/40 rounded text-amber-100 placeholder-amber-100/30 focus:border-amber-500/60 focus:outline-none focus:ring-1 focus:ring-amber-500/30 transition-all text-sm font-light shadow-inner" />
                            </div>

                            <div>
                                <label className="text-amber-200/60 text-xs uppercase font-mono tracking-widest mb-1.5 block">Confirm New Password</label>
                                <input type="password" required value={pwdData.confirmPassword || ''} onChange={e => setPwdData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                                    className={`w-full px-4 py-3 bg-black/60 border rounded text-amber-100 placeholder-amber-100/30 focus:outline-none focus:ring-1 transition-all text-sm font-light shadow-inner ${pwdData.confirmPassword && pwdData.newPassword !== pwdData.confirmPassword ? 'border-red-900/50 focus:ring-red-900/30' : 'border-amber-900/40 focus:border-amber-500/60 focus:ring-amber-500/30'}`} />
                            </div>

                            {editError && (
                                <p className="text-red-400 text-xs bg-red-950/30 border border-red-800/40 rounded px-4 py-3">{editError}</p>
                            )}
                            <button type="submit" disabled={editSaving}
                                className="w-full py-3.5 mt-2 rounded font-cinzel text-sm tracking-widest uppercase text-stone-950 font-bold transition-all hover:scale-[1.02] disabled:opacity-50 shadow-[0_0_20px_rgba(245,158,11,0.2)] hover:shadow-[0_0_30px_rgba(245,158,11,0.4)]"
                                style={{ background: 'linear-gradient(135deg, #F59E0B, #B45309)' }}>
                                {editSaving ? <span className="flex items-center justify-center gap-2"><Loader2 size={16} className="animate-spin" /> Saving…</span> : 'Update Password'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Hidden Ticket PDF Template */}
            {downloadingGroup && (
                <div style={{ position: 'fixed', top: 0, left: 0, opacity: 0, pointerEvents: 'none', zIndex: -1 }}>
                    <TicketTemplate ref={ticketRef} group={downloadingGroup} user={user} />
                </div>
            )}
        </div>
    );
}