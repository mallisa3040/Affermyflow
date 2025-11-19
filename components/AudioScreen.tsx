
import React, { useState, useMemo, useEffect } from 'react';
import { AudioTrack } from '../types';
import SearchIcon from './icons/SearchIcon';
import RainIcon from './icons/RainIcon';
import OceanIcon from './icons/OceanIcon';
import VolumeUpIcon from './icons/VolumeUpIcon';
import PauseIcon from './icons/PauseIcon';
import AudioPlayerWidget from './AudioPlayerWidget';

const audioTracks: AudioTrack[] = [
  { id: 1, title: 'Morning Gratitude', duration: '5:23', mood: 'Gratitude' },
  { id: 2, title: 'Finding Inner Peace', duration: '10:11', mood: 'Calm' },
  { id: 3, title: 'Overcoming Anxiety', duration: '8:45', mood: 'Calm' },
  { id: 4, title: 'Building Self-Confidence', duration: '7:30', mood: 'Confidence' },
  { id: 5, title: 'Deep Sleep Affirmations', duration: '15:00', mood: 'Sleep' },
  { id: 6, title: 'Focus and Productivity', duration: '12:15', mood: 'Focus' },
];
const filters: (AudioTrack['mood'] | 'All')[] = ['All', 'Calm', 'Confidence', 'Sleep', 'Gratitude', 'Focus'];

// Reusable components
const PlayIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8.118v3.764a1 1 0 001.555.832l3.197-1.882a1 1 0 000-1.664l-3.197-1.882z" clipRule="evenodd" />
    </svg>
);

const WaveformThumbnail: React.FC = () => (
    <div className="flex items-center justify-center space-x-0.5 h-full w-full">
        {Array.from({ length: 15 }).map((_, i) => (
            <div key={i} className="w-1 bg-cyan-200/50 rounded-full" style={{ height: `${Math.random() * 80 + 10}%` }}></div>
        ))}
    </div>
);

const AudioScreen: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<(AudioTrack['mood'] | 'All')>('All');
  const [selectedTrack, setSelectedTrack] = useState<AudioTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(70);
  const [ambientRain, setAmbientRain] = useState(false);
  const [ambientOcean, setAmbientOcean] = useState(false);
  const [showStudio, setShowStudio] = useState(false);

  const filteredTracks = useMemo(() => {
    return audioTracks.filter(track => {
      const matchesFilter = activeFilter === 'All' || track.mood === activeFilter;
      const matchesSearch = track.title.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [searchQuery, activeFilter]);

  useEffect(() => {
    let timer: number;
    if (isPlaying && selectedTrack) {
        timer = window.setInterval(() => {
            setProgress(prev => {
                if (prev >= 100) {
                    setIsPlaying(false);
                    return 0;
                }
                return prev + 1;
            });
        }, 1000);
    }
    return () => clearInterval(timer);
  }, [isPlaying, selectedTrack]);

  const handleSelectTrack = (track: AudioTrack) => {
    setSelectedTrack(track);
    setIsPlaying(true);
    setProgress(0);
    setShowStudio(false); // Close studio if opening a track
  };
  
  return (
    <div className="h-full bg-gradient-to-b from-sky-400 to-cyan-600 dark:from-slate-900 dark:to-blue-900 animate-blue-waves bg-200% text-white relative overflow-hidden">
      <div className="p-6 pt-16 h-full flex flex-col">
        <div className="flex justify-between items-end mb-6">
            <div>
                <h1 className="text-3xl font-bold mb-1">Audio Library</h1>
                <p className="text-sky-100/80">Find your inner peace.</p>
            </div>
            <button 
                onClick={() => setShowStudio(!showStudio)}
                className={`px-3 py-1.5 rounded-lg text-sm font-bold transition-colors ${showStudio ? 'bg-white text-cyan-600' : 'bg-white/20 text-white hover:bg-white/30'}`}
            >
                {showStudio ? 'Browse' : 'Create'}
            </button>
        </div>

        {showStudio ? (
            <div className="flex-grow overflow-y-auto pb-24">
                <AudioPlayerWidget />
                <p className="text-center text-white/50 text-xs mt-6 max-w-xs mx-auto">
                    Generates high-quality speech using Google Gemini. Offline playback supported for cached phrases.
                </p>
            </div>
        ) : (
            <>
                {/* Search & Filter */}
                <div className="mb-4">
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Search affirmations..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-white/10 dark:bg-black/20 backdrop-blur-sm rounded-full focus:outline-none focus:ring-2 focus:ring-cyan-300 placeholder-white/60"
                        />
                        <SearchIcon className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-white/60" />
                    </div>
                    <div className="flex space-x-2 overflow-x-auto mt-4 pb-2 -mx-6 px-6 scrollbar-hide">
                        {filters.map(filter => (
                            <button
                                key={filter}
                                onClick={() => setActiveFilter(filter)}
                                className={`px-4 py-1.5 text-sm font-semibold rounded-full flex-shrink-0 transition-colors ${activeFilter === filter ? 'bg-white text-cyan-600' : 'bg-white/10 text-white/80'}`}
                            >
                                {filter}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Tracks Grid */}
                <div className={`flex-grow overflow-y-auto -mx-6 px-6 ${selectedTrack ? 'pb-40' : 'pb-6'}`}>
                    <div className="grid grid-cols-2 gap-4">
                        {filteredTracks.map(track => (
                            <div key={track.id} onClick={() => handleSelectTrack(track)} className="bg-white/10 dark:bg-black/20 backdrop-blur-md rounded-2xl p-3 cursor-pointer shadow-lg hover:bg-white/20 transition-all aspect-square flex flex-col justify-between">
                            <div className="h-1/2">
                                <WaveformThumbnail />
                            </div>
                            <div>
                                <h3 className="font-bold text-sm leading-tight">{track.title}</h3>
                                <p className="text-xs text-white/70 mt-1">{track.duration}</p>
                            </div>
                            </div>
                        ))}
                    </div>
                </div>
            </>
        )}
      </div>

      {/* Mini Player (Only shows if not in studio mode and track selected) */}
      {selectedTrack && !showStudio && (
         <div className="absolute bottom-0 left-0 right-0 bg-white/20 dark:bg-black/30 backdrop-blur-xl p-4 rounded-t-[30px] shadow-[0_-10px_30px_rgba(0,0,0,0.1)] text-slate-800 dark:text-slate-100 transition-transform duration-500 translate-y-0">
            <input type="range" value={progress} onChange={e => setProgress(Number(e.target.value))} className="w-full h-1 bg-white/30 rounded-full appearance-none cursor-pointer range-sm" />
            <div className="flex items-center mt-3">
                <div className="flex-grow">
                    <h4 className="font-bold">{selectedTrack.title}</h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400">{selectedTrack.mood}</p>
                </div>
                <button onClick={() => setIsPlaying(!isPlaying)} className="text-cyan-500 dark:text-cyan-400">
                    {isPlaying ? <PauseIcon className="w-12 h-12" /> : <PlayIcon className="w-12 h-12" />}
                </button>
            </div>
            <div className="flex items-center justify-between mt-3 text-slate-600 dark:text-slate-300">
                <div className="flex items-center space-x-2">
                    <VolumeUpIcon className="w-5 h-5" />
                    <input type="range" min="0" max="100" value={volume} onChange={e => setVolume(Number(e.target.value))} className="w-24 h-1 bg-slate-300 dark:bg-slate-600 rounded-full appearance-none cursor-pointer range-sm" />
                </div>
                <div className="flex items-center space-x-4">
                    <button onClick={() => setAmbientRain(!ambientRain)} className={ambientRain ? 'text-cyan-500' : ''}><RainIcon className="w-6 h-6" /></button>
                    <button onClick={() => setAmbientOcean(!ambientOcean)} className={ambientOcean ? 'text-cyan-500' : ''}><OceanIcon className="w-6 h-6" /></button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default AudioScreen;
