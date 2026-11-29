// eslint-disable-next-line no-unused-vars
import React, { forwardRef } from 'react';
import { User, MapPin, Award } from 'lucide-react';

const TicketTemplate = forwardRef(({ group, user }, ref) => {
    if (!group) return null;

    return (
        <div ref={ref} className="bg-white w-[800px] text-black font-sans box-border" style={{ padding: '40px' }}>
            {/* Main Ticket Layout */}
            <div className="border border-stone-300 rounded-2xl overflow-hidden flex flex-col shadow-2xl relative">
                
                {/* Header Pattern */}
                <div className="bg-stone-900 h-6 w-full" style={{ background: 'linear-gradient(90deg, #1c1917, #44403c)' }}></div>

                {/* Event Name Banner */}
                <div className="bg-amber-100 border-b border-amber-200 px-8 py-5 flex justify-between items-center text-stone-900">
                    <div>
                        <h1 className="text-3xl font-serif font-bold text-amber-900 uppercase tracking-widest">{group.event?.title || 'LAKSHYA EVENT'}</h1>
                        <p className="text-sm tracking-widest font-mono text-amber-700/80 mt-1 uppercase">
                            {group.isTeam ? `TEAM TICKET • ${group.team?.teamName}` : 'SOLO TICKET'}
                        </p>
                    </div>
                    <div className="text-right border-l border-amber-300/50 pl-6">
                        <p className="text-xs uppercase tracking-[0.2em] text-amber-800/60 font-mono">Date</p>
                        <p className="font-bold text-stone-800">{group.event?.date || 'TBA'}</p>
                    </div>
                </div>

                {/* Sub-Header details */}
                <div className="flex border-b border-stone-200 bg-stone-50">
                    <div className="flex-1 px-8 py-4 border-r border-stone-200 flex items-center gap-3">
                        <MapPin size={20} className="text-amber-600" />
                        <div>
                            <p className="text-[10px] uppercase font-mono tracking-widest text-stone-500">Venue</p>
                            <p className="font-medium text-sm text-stone-800">{group.event?.venue || 'L.D. College of Engineering'}</p>
                        </div>
                    </div>
                    <div className="w-1/3 px-8 py-4 flex items-center justify-center bg-stone-100">
                        <p className="text-xs font-mono font-bold tracking-[0.2em] text-stone-400"># LAKSHYA 2026</p>
                    </div>
                </div>

                {/* Participant Details Loop */}
                <div className="flex flex-col">
                    {[...group.members].sort((a, b) => {
                        const aIsLeader = group.team?.leaderId === a.userId?._id;
                        const bIsLeader = group.team?.leaderId === b.userId?._id;
                        if (aIsLeader && !bIsLeader) return -1;
                        if (!aIsLeader && bIsLeader) return 1;
                        return (a.userId?.name || '').localeCompare(b.userId?.name || '');
                    }).map((t, index, sortedArr) => (
                        <div key={t.ticketId} className={`flex items-stretch bg-white ${index !== sortedArr.length - 1 ? 'border-b border-dashed border-stone-300' : ''}`}>
                            
                            {/* Left Side: QR Code Area */}
                            <div className="w-64 border-r border-dashed border-stone-300 p-6 flex flex-col items-center justify-center bg-stone-50/50 relative">
                                <p className="text-[10px] font-mono tracking-widest text-stone-400 uppercase mb-4 text-center">Scan at Entry</p>
                                
                                <div className="w-40 h-40 bg-white border-2 border-amber-600/30 p-2 rounded shadow-sm relative mb-4">
                                    {t.qrData ? (
                                        <img src={t.qrData} alt="QR Code" className="w-full h-full object-contain" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-stone-100 border border-stone-300 text-stone-400 text-xs font-mono uppercase text-center p-2">
                                            QR Verification<br/>Required
                                        </div>
                                    )}
                                    <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-stone-800 m-[-2px]"></div>
                                    <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-stone-800 m-[-2px]"></div>
                                    <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-stone-800 m-[-2px]"></div>
                                    <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-stone-800 m-[-2px]"></div>
                                </div>
                                
                                <p className="font-mono text-[10px] tracking-widest text-stone-600 bg-stone-200 px-3 py-1 rounded">
                                    ID: {t.ticketId}
                                </p>
                            </div>

                            {/* Right Side: Participant Info */}
                            <div className="flex-1 p-8 flex flex-col justify-center relative font-sans">
                                {/* Watermark */}
                                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-[120px] font-serif font-bold text-stone-50 opacity-[0.03] select-none pointer-events-none rotate-12">
                                    LAKSHYA
                                </div>

                                <div className="relative z-10">
                                    <h3 className="text-3xl font-serif text-stone-800 mb-1">
                                        {t.userId?._id === user?._id ? (user?.name || 'You') : (t.userId?.name || 'Team Member')}
                                    </h3>
                                    
                                    <div className="flex items-center gap-4 mt-4">
                                        <div className="bg-stone-100 px-4 py-2 rounded border border-stone-200">
                                            <p className="text-[10px] font-mono uppercase tracking-widest text-stone-500 mb-1">Status</p>
                                            <p className={`font-bold font-mono uppercase tracking-widest text-sm
                                                ${t.status === 'active' ? 'text-green-600' : 'text-red-600'}`}>
                                                {t.status || 'UNKNOWN'}
                                            </p>
                                        </div>

                                        {group.isTeam && (
                                            <div className="bg-amber-50 rounded border border-amber-200 px-4 py-2">
                                                <p className="text-[10px] font-mono uppercase tracking-widest text-amber-700/60 mb-1">Role</p>
                                                <p className="font-bold font-mono uppercase tracking-widest text-sm text-amber-900">
                                                    {group.team?.leaderId === t.userId?._id ? 'TEAM LEADER' : 'TEAM MEMBER'}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                    
                                    {/* Additional Info */}
                                    <div className="mt-8 space-y-2 text-sm text-stone-500 font-mono">
                                        <p className="flex items-center gap-2">
                                            <User size={14} /> {t.userId?.email || 'N/A'}
                                        </p>
                                        {t.userId?._id !== user?._id && t.userId?.name && (
                                            <p className="text-[10px] italic text-stone-400">
                                                * This pass belongs to team member: {t.userId.name}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                        </div>
                    ))}
                </div>

                {/* Footer */}
                <div className="bg-stone-900 px-6 py-4 flex justify-between items-center text-stone-400 text-[10px] font-mono tracking-widest uppercase">
                    <p>Official Entry Pass</p>
                    <p>Valid only with a Government ID</p>
                </div>

                {/* Cutout details on the left / right */}
                <div className="absolute top-[165px] left-0 transform -translate-x-1/2 w-6 h-6 bg-white rounded-full border-r border-stone-300"></div>
                <div className="absolute top-[165px] right-0 transform translate-x-1/2 w-6 h-6 bg-white rounded-full border-l border-stone-300"></div>
            </div>
            
            {/* Some extra whitespace padding so html2canvas doesn't cut borders */}
            <div className="h-4"></div>
        </div>
    );
});

export default TicketTemplate;