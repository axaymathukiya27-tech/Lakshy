import { useEffect, useState } from 'react';
import { Trophy, Crown, Award, Star } from 'lucide-react';

export default function Prizes() {
    const [revealed, setRevealed] = useState([]);

    useEffect(() => {
        const timers = [
            setTimeout(() => setRevealed([0]), 600),
            setTimeout(() => setRevealed([0, 1]), 1000),
            setTimeout(() => setRevealed([0, 1, 2]), 1400),
            setTimeout(() => setRevealed([0, 1, 2, 3]), 1800),
        ];
        return () => timers.forEach(clearTimeout);
    }, []);

    const prizes = [
        {
            icon: Crown,
            title: 'Grand Champion',
            amount: '$50,000',
            description: 'The ultimate honor for the most innovative and impactful project',
            color: 'from-yellow-400 via-amber-400 to-yellow-600',
            glow: 'shadow-yellow-500/50',
            rank: '1st Place',
        },
        {
            icon: Trophy,
            title: 'Master Creator',
            amount: '$25,000',
            description: 'Exceptional execution and technical excellence',
            color: 'from-amber-300 via-amber-400 to-amber-500',
            glow: 'shadow-amber-500/40',
            rank: '2nd Place',
        },
        {
            icon: Award,
            title: 'Legendary Builder',
            amount: '$15,000',
            description: 'Outstanding innovation and creative vision',
            color: 'from-amber-400 via-amber-500 to-amber-600',
            glow: 'shadow-amber-600/30',
            rank: '3rd Place',
        },
        {
            icon: Star,
            title: 'Special Honors',
            amount: '$10,000',
            description: 'Category winners in AI, Blockchain, Sustainability & Design',
            color: 'from-amber-500 via-amber-600 to-amber-700',
            glow: 'shadow-amber-700/25',
            rank: 'Categories',
        },
    ];

    return (
        <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-950/30 via-black to-stone-950" />

            <div className="absolute top-1/4 left-1/3 w-[500px] h-[500px] bg-amber-500/5 rounded-full blur-[150px] animate-pulse-slow" />
            <div className="absolute bottom-1/4 right-1/3 w-[500px] h-[500px] bg-yellow-600/5 rounded-full blur-[150px] animate-pulse-slow-delayed" />

            <div className="relative z-10 w-full max-w-7xl px-8 py-12 overflow-y-auto max-h-screen scrollbar-custom">
                <div className="text-center mb-20">
                    <div className="inline-block relative mb-6">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-amber-500/30 to-transparent blur-2xl animate-pulse-slow" />
                        <h2 className="relative text-6xl md:text-7xl font-bold tracking-tight">
                            <span className="bg-gradient-to-br from-amber-200 via-yellow-300 to-amber-500 bg-clip-text text-transparent font-serif">
                                Sacred Treasures
                            </span>
                        </h2>
                    </div>
                    <p className="text-xl text-amber-100/70 font-light max-w-3xl mx-auto leading-relaxed">
                        Rewards befitting legends. Total prize pool of{' '}
                        <span className="text-amber-300 font-semibold">$100,000</span> awaits the worthy.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {prizes.map((prize, index) => {
                        const Icon = prize.icon;
                        const isVisible = revealed.includes(index);
                        return (
                            <div
                                key={index}
                                className={`relative p-6 rounded-lg border backdrop-blur-sm transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'} glass-heritage border-amber-900/20 hover:border-amber-600/40`}
                                style={{ transitionDelay: `${index * 120}ms` }}
                            >
                                <div className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-700 pointer-events-none">
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-amber-500/10 to-transparent animate-shine" />
                                </div>
                                <div className="flex flex-col items-center text-center">
                                    <div className="mb-4">
                                        <div className={`w-16 h-16 rounded-full flex items-center justify-center bg-gradient-to-br ${prize.color}`}>
                                            <Icon size={28} className="text-black" />
                                        </div>
                                    </div>
                                    <h3 className="text-xl font-semibold text-amber-100 mb-2">{prize.title}</h3>
                                    <p className="text-amber-100/60 text-sm mb-4">{prize.description}</p>
                                    <div className="text-3xl font-bold text-amber-300">{prize.amount}</div>
                                    <div className="mt-2 text-xs text-amber-600/60 uppercase tracking-widest">{prize.rank}</div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
