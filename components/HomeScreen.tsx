
import React, { useState, useEffect } from 'react';
import { generateInitialAffirmations } from '../services/geminiService';
import { Affirmation } from '../types';
import HeartIcon from './icons/HeartIcon';
import PauseIcon from './icons/PauseIcon';
import CreationWidget from './CreationWidget';

const moods = ['😔', '😟', '😐', '🙂', '😄'];

const PlayIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8.118v3.764a1 1 0 001.555.832l3.197-1.882a1 1 0 000-1.664l-3.197-1.882z" clipRule="evenodd" />
    </svg>
);

const AffirmationCard: React.FC<{ affirmation: Affirmation; onToggleFavorite: (id: number) => void; }> = ({ affirmation, onToggleFavorite }) => (
    <div className="relative flex-shrink-0 w-64 h-48 bg-white/30 dark:bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-lg p-5 flex flex-col justify-between cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-cyan-500/20 hover:shadow-2xl">
        <p className="text-slate-800 dark:text-slate-100 font-medium leading-snug">{affirmation.text}</p>
        <button onClick={() => onToggleFavorite(affirmation.id)} className="absolute top-4 right-4 text-cyan-500 dark:text-cyan-400 hover:text-red-500 dark:hover:text-red-400 transition-colors">
            <HeartIcon className="w-6 h-6" isFilled={affirmation.isFavorited} />
        </button>
    </div>
);


const HomeScreen: React.FC = () => {
    const [date, setDate] = useState('');
    const [selectedMood, setSelectedMood] = useState(2);
    const [affirmations, setAffirmations] = useState<Affirmation[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isPlaying, setIsPlaying] = useState(false);

    useEffect(() => {
        setDate(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }));
        (async () => {
            const initialTexts = await generateInitialAffirmations();
            setAffirmations(initialTexts.map((text, i) => ({ id: i, text, isFavorited: false })));
            setIsLoading(false);
        })();
    }, []);
    
    const toggleFavorite = (id: number) => {
        setAffirmations(affirmations.map(aff => aff.id === id ? { ...aff, isFavorited: !aff.isFavorited } : aff));
    };

    return (
        <div className="p-6 pt-12 text-slate-800 dark:text-slate-100 h-full flex flex-col">
            {/* Header */}
            <header className="text-center mb-4">
                <p className="font-medium text-slate-600 dark:text-slate-300">{date}</p>
                <div className="flex justify-center space-x-4 mt-3">
                    {moods.map((emoji, index) => (
                        <button
                            key={index}
                            onClick={() => setSelectedMood(index)}
                            className={`text-3xl transition-transform duration-200 ${selectedMood === index ? 'scale-125' : 'scale-100 opacity-50'}`}
                        >
                            {emoji}
                        </button>
                    ))}
                </div>
            </header>

            {/* Carousel */}
            <div className="flex-grow-0 mb-4">
                 <div className="flex overflow-x-auto space-x-4 pb-4 -mx-6 px-6 scrollbar-hide">
                    {isLoading ? (
                        Array.from({ length: 3 }).map((_, i) => (
                            <div key={i} className="flex-shrink-0 w-64 h-48 bg-white/20 dark:bg-gray-800/40 rounded-2xl animate-pulse"></div>
                        ))
                    ) : (
                        affirmations.map(aff => <AffirmationCard key={aff.id} affirmation={aff} onToggleFavorite={toggleFavorite} />)
                    )}
                </div>
            </div>

            {/* Creation Widget (Replaces old brainstorm) */}
            <CreationWidget />

            {/* Audio Player Mini-bar */}
            <div className="flex-shrink-0 -mx-6 -mb-4 mt-8">
                <div className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-lg p-3 flex items-center justify-between shadow-inner">
                    <div className="ml-3">
                        <p className="font-bold text-sm">Morning Gratitude</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">Audio Session</p>
                    </div>
                    <button onClick={() => setIsPlaying(!isPlaying)} className="text-cyan-500 dark:text-cyan-400 mr-3">
                        {isPlaying ? <PauseIcon className="w-10 h-10" /> : <PlayIcon className="w-10 h-10" />}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default HomeScreen;
