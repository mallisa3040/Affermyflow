
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { AudioTrack } from '../types';
import SearchIcon from './icons/SearchIcon';
import RainIcon from './icons/RainIcon';
import OceanIcon from './icons/OceanIcon';
import VolumeUpIcon from './icons/VolumeUpIcon';
import PauseIcon from './icons/PauseIcon';
import HeartIcon from './icons/HeartIcon';
import PlusIcon from './icons/PlusIcon';
import UploadIcon from './icons/UploadIcon';
import CloseIcon from './icons/CloseIcon';
import TrashIcon from './icons/TrashIcon';
import AudioPlayerWidget from './AudioPlayerWidget';
import LiveConversationWidget from './LiveConversationWidget';

const defaultAudioTracks: AudioTrack[] = [
  { 
      id: 1, 
      title: 'Morning Gratitude', 
      duration: '6:12', 
      mood: 'Gratitude',
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
      isFavorite: false
  },
  { 
      id: 2, 
      title: 'Finding Inner Peace', 
      duration: '7:05', 
      mood: 'Calm',
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3',
      isFavorite: false
  },
  { 
      id: 3, 
      title: 'Overcoming Anxiety', 
      duration: '5:45', 
      mood: 'Calm',
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3',
      isFavorite: false
  },
  { 
      id: 4, 
      title: 'Building Self-Confidence', 
      duration: '6:30', 
      mood: 'Confidence',
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3',
      isFavorite: false
  },
  { 
      id: 5, 
      title: 'Deep Sleep Affirmations', 
      duration: '8:00', 
      mood: 'Sleep',
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3',
      isFavorite: false
  },
  { 
      id: 6, 
      title: 'Focus and Productivity', 
      duration: '4:20', 
      mood: 'Focus',
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
      isFavorite: false
  },
];

const MOOD_OPTIONS = ['Calm', 'Confidence', 'Sleep', 'Gratitude', 'Focus', 'Motivation', 'Healing'];

// Reusable components
const PlayIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8.118v3.764a1 1 0 001.555.832l3.197-1.882a1 1 0 000-1.664l-3.197-1.882z" clipRule="evenodd" />
    </svg>
);

const WaveformThumbnail: React.FC = () => (
    <div className="flex items-center justify-center space-x-0.5 h-full w-full pointer-events-none">
        {Array.from({ length: 15 }).map((_, i) => (
            <div key={i} className="w-1 bg-cyan-200/50 rounded-full" style={{ height: `${Math.random() * 80 + 10}%` }}></div>
        ))}
    </div>
);

const AudioScreen: React.FC = () => {
  const [tracks, setTracks] = useState<AudioTrack[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [selectedTrack, setSelectedTrack] = useState<AudioTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(70);
  const [ambientRain, setAmbientRain] = useState(false);
  const [ambientOcean, setAmbientOcean] = useState(false);
  
  // View States
  const [showStudio, setShowStudio] = useState(false);
  const [showLive, setShowLive] = useState(false);
  
  const [error, setError] = useState<string | null>(null);
  
  // Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Calm');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Refs for audio handling
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ambientRainRef = useRef<HTMLAudioElement | null>(null);
  const ambientOceanRef = useRef<HTMLAudioElement | null>(null);

  // Load Tracks
  useEffect(() => {
      const saved = localStorage.getItem('library_tracks');
      if (saved) {
          try {
              setTracks(JSON.parse(saved));
          } catch (e) {
              setTracks(defaultAudioTracks);
          }
      } else {
          setTracks(defaultAudioTracks);
      }
  }, []);

  // Save Tracks
  useEffect(() => {
      if (tracks.length > 0) {
          localStorage.setItem('library_tracks', JSON.stringify(tracks));
      }
  }, [tracks]);

  const filters = useMemo(() => {
      // Get unique moods from current tracks plus standard filters
      const moods = new Set(tracks.map(t => t.mood));
      const base = ['All', 'Favorites', 'My Uploads'];
      // Merge base filters with available moods
      MOOD_OPTIONS.forEach(m => moods.add(m));
      return [...base, ...Array.from(moods)];
  }, [tracks]);

  const filteredTracks = useMemo(() => {
    return tracks.filter(track => {
      let matchesFilter = true;
      if (activeFilter === 'All') matchesFilter = true;
      else if (activeFilter === 'Favorites') matchesFilter = !!track.isFavorite;
      else if (activeFilter === 'My Uploads') matchesFilter = !!track.isCustom;
      else matchesFilter = track.mood === activeFilter;

      const matchesSearch = track.title.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [searchQuery, activeFilter, tracks]);

  // Main Audio Effect
  useEffect(() => {
    if (selectedTrack) {
        // Cleanup previous audio
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            audioRef.current = null;
        }

        const audio = new Audio(selectedTrack.audioUrl);
        audioRef.current = audio;
        audio.preload = 'auto'; 

        const updateProgress = () => {
             if (audio.duration) {
                 setProgress((audio.currentTime / audio.duration) * 100);
             }
        };
        
        const handleEnded = () => {
            setIsPlaying(false);
            setProgress(0);
        };

        const handleError = (e: Event) => {
            const target = e.target as HTMLAudioElement;
            console.error("Audio playback error:", target.error?.code, target.error?.message);
            setError(`Failed to load audio. ${target.error?.message || 'Source unavailable.'}`);
            setIsPlaying(false);
        };

        const handleCanPlay = () => {
            setError(null);
            if (isPlaying) {
                const playPromise = audio.play();
                if (playPromise !== undefined) {
                    playPromise.catch(error => {
                        console.error("Play failed:", error);
                        setIsPlaying(false);
                    });
                }
            }
        };

        audio.addEventListener('timeupdate', updateProgress);
        audio.addEventListener('ended', handleEnded);
        audio.addEventListener('error', handleError);
        audio.addEventListener('canplay', handleCanPlay); 
        
        audio.volume = volume / 100;

        // Start loading
        audio.load();

        return () => {
            audio.removeEventListener('timeupdate', updateProgress);
            audio.removeEventListener('ended', handleEnded);
            audio.removeEventListener('error', handleError);
            audio.removeEventListener('canplay', handleCanPlay);
            audio.pause();
        };
    }
  }, [selectedTrack]);

  // Play/Pause Effect for existing track
  useEffect(() => {
      if (audioRef.current && selectedTrack) {
          if (isPlaying) {
              const playPromise = audioRef.current.play();
              if (playPromise !== undefined) {
                  playPromise.catch(e => {
                      if (e.name !== 'AbortError') {
                          console.error("Toggle play failed:", e);
                      }
                  });
              }
          } else {
              audioRef.current.pause();
          }
      }
  }, [isPlaying]);

  // Volume Effect (Separated to prevent re-triggering playback on slider change)
  useEffect(() => {
      if (audioRef.current) {
          audioRef.current.volume = volume / 100;
      }
      if (ambientRainRef.current) ambientRainRef.current.volume = (volume / 100) * 0.5;
      if (ambientOceanRef.current) ambientOceanRef.current.volume = (volume / 100) * 0.5;
  }, [volume]);

  // Cleanup on Unmount
  useEffect(() => {
      return () => {
          if (audioRef.current) {
              audioRef.current.pause();
              audioRef.current = null;
          }
          if (ambientRainRef.current) {
              ambientRainRef.current.pause();
              ambientRainRef.current = null;
          }
          if (ambientOceanRef.current) {
              ambientOceanRef.current.pause();
              ambientOceanRef.current = null;
          }
      };
  }, []);

  // Safe Play Helper
  const safePlay = (audioElement: HTMLAudioElement) => {
      const playPromise = audioElement.play();
      if (playPromise !== undefined) {
          playPromise.catch(e => {
              // Ignore AbortError which happens when pause() is called while play() is pending
              if (e.name !== 'AbortError') {
                  console.error("Ambient play error:", e);
              }
          });
      }
  };

  // Ambient Rain Logic
  useEffect(() => {
      const ref = ambientRainRef;
      if (ambientRain) {
          if (!ref.current) {
              ref.current = new Audio('https://www.soundjay.com/nature/rain-01.mp3');
              ref.current.loop = true;
          }
          // Set initial volume based on current state, subsequent updates handled by volume effect
          ref.current.volume = (volume / 100) * 0.5;
          safePlay(ref.current);
      } else {
          if (ref.current) {
              ref.current.pause();
          }
      }
  }, [ambientRain]); // Dependencies reduced to just the toggle

  // Ambient Ocean Logic
  useEffect(() => {
      const ref = ambientOceanRef;
      if (ambientOcean) {
          if (!ref.current) {
              ref.current = new Audio('https://www.soundjay.com/nature/ocean-wave-1.mp3');
              ref.current.loop = true;
          }
          ref.current.volume = (volume / 100) * 0.5;
          safePlay(ref.current);
      } else {
          if (ref.current) {
              ref.current.pause();
          }
      }
  }, [ambientOcean]); // Dependencies reduced to just the toggle

  const handleSelectTrack = (track: AudioTrack) => {
    if (selectedTrack?.id === track.id) {
        setIsPlaying(!isPlaying);
    } else {
        setError(null);
        setSelectedTrack(track);
        setIsPlaying(true);
        setProgress(0);
    }
    setShowStudio(false);
    setShowLive(false);
  };
  
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newProgress = Number(e.target.value);
      setProgress(newProgress);
      if (audioRef.current && audioRef.current.duration) {
          audioRef.current.currentTime = (newProgress / 100) * audioRef.current.duration;
      }
  };

  const toggleFavorite = (e: React.MouseEvent, id: number) => {
      e.stopPropagation();
      setTracks(prev => prev.map(t => t.id === id ? { ...t, isFavorite: !t.isFavorite } : t));
  };

  const deleteTrack = (e: React.MouseEvent, id: number) => {
      e.stopPropagation();
      if (window.confirm("Delete this track from your library?")) {
          setTracks(prev => prev.filter(t => t.id !== id));
          if (selectedTrack?.id === id) {
              setSelectedTrack(null);
              setIsPlaying(false);
          }
      }
  };

  // --- File Upload Logic ---
  
  const formatDuration = (seconds: number) => {
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAddTrack = async () => {
      if (!uploadFile || !uploadTitle) return;
      setIsUploading(true);

      const reader = new FileReader();
      reader.onload = async (e) => {
          const result = e.target?.result as string;
          
          // Get Duration
          const tempAudio = new Audio(result);
          tempAudio.addEventListener('loadedmetadata', () => {
               const duration = formatDuration(tempAudio.duration || 0);
               const newTrack: AudioTrack = {
                  id: Date.now(),
                  title: uploadTitle,
                  mood: uploadCategory,
                  duration: duration,
                  audioUrl: result,
                  isFavorite: false,
                  isCustom: true
              };
              setTracks(prev => [newTrack, ...prev]);
              setIsUploading(false);
              setShowUploadModal(false);
              resetUploadForm();
              setActiveFilter('My Uploads'); // Switch to view new track
          });
          tempAudio.addEventListener('error', () => {
              alert("Could not load audio file.");
              setIsUploading(false);
          });
      };
      reader.onerror = () => {
          alert("Error reading file.");
          setIsUploading(false);
      };
      
      // Limit file size for localStorage demo purposes (approx 4MB)
      if (uploadFile.size > 4 * 1024 * 1024) {
          alert("File is too large for local storage demo (Max 4MB).");
          setIsUploading(false);
          return;
      }
      
      reader.readAsDataURL(uploadFile);
  };

  const resetUploadForm = () => {
      setUploadTitle('');
      setUploadCategory('Calm');
      setUploadFile(null);
  };

  const toggleStudio = () => {
    const nextState = !showStudio;
    setShowStudio(nextState);
    if(nextState) {
        setShowLive(false);
        if (isPlaying) setIsPlaying(false);
    }
  };

  const toggleLive = () => {
    const nextState = !showLive;
    setShowLive(nextState);
    if (nextState) {
        setShowStudio(false);
        if (isPlaying) setIsPlaying(false);
    }
  }

  return (
    <div className="h-full bg-gradient-to-b from-sky-400 to-cyan-600 dark:from-slate-900 dark:to-blue-900 animate-blue-waves bg-200% text-white relative overflow-hidden">
      <div className="p-6 pt-16 h-full flex flex-col">
        <div className="flex justify-between items-end mb-6">
            <div>
                <h1 className="text-3xl font-bold mb-1">Audio Library</h1>
                <p className="text-sky-100/80">Find your inner peace.</p>
            </div>
            <div className="flex space-x-2">
                <button 
                    onClick={toggleLive}
                    className={`px-3 py-1.5 rounded-lg text-sm font-bold transition-all shadow-lg ${showLive ? 'bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-red-500/30' : 'bg-white/20 text-white hover:bg-white/30'}`}
                >
                    {showLive ? 'Close Live' : 'Go Live'}
                </button>
                <button 
                    onClick={toggleStudio}
                    className={`px-3 py-1.5 rounded-lg text-sm font-bold transition-colors ${showStudio ? 'bg-white text-cyan-600' : 'bg-white/20 text-white hover:bg-white/30'}`}
                >
                    {showStudio ? 'Close Studio' : 'Open Studio'}
                </button>
            </div>
        </div>

        {/* Error Toast */}
        {error && (
            <div className="bg-red-500/90 text-white px-4 py-2 rounded-lg mb-4 text-sm font-medium animate-pulse">
                {error}
            </div>
        )}

        {showLive ? (
            <div className="flex-grow overflow-y-auto pb-24 animate-slide-up flex flex-col items-center justify-center">
                <LiveConversationWidget onClose={() => setShowLive(false)} />
            </div>
        ) : showStudio ? (
            <div className="flex-grow overflow-y-auto pb-24 animate-slide-up">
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
                            placeholder="Search library..."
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
                <div className={`flex-grow overflow-y-auto -mx-6 px-6 ${selectedTrack ? 'pb-40' : 'pb-24'}`}>
                    {filteredTracks.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-48 text-white/60">
                            <p>No tracks found.</p>
                            {activeFilter === 'My Uploads' && <p className="text-xs mt-2">Tap the + button to add music.</p>}
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-4">
                            {filteredTracks.map(track => (
                                <div 
                                    key={track.id} 
                                    onClick={() => handleSelectTrack(track)} 
                                    className={`relative rounded-2xl p-3 cursor-pointer shadow-lg transition-all aspect-square flex flex-col justify-between group overflow-hidden ${selectedTrack?.id === track.id && isPlaying ? 'bg-white/30 ring-2 ring-white' : 'bg-white/10 dark:bg-black/20 hover:bg-white/20'}`}
                                >
                                <div className="h-1/2 relative flex items-center justify-center">
                                    <WaveformThumbnail />
                                    <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-300 ${selectedTrack?.id === track.id && isPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                                        {selectedTrack?.id === track.id && isPlaying ? (
                                            <PauseIcon className="w-10 h-10 text-white drop-shadow-md" />
                                        ) : (
                                            <PlayIcon className="w-10 h-10 text-white drop-shadow-md" />
                                        )}
                                    </div>
                                    
                                    {/* Top Right Action Icons */}
                                    <div className="absolute top-[-10px] right-[-10px] flex space-x-1 p-2">
                                         {track.isCustom && (
                                            <button 
                                                onClick={(e) => deleteTrack(e, track.id)}
                                                className="p-1.5 rounded-full bg-black/20 hover:bg-red-500/80 transition-colors"
                                            >
                                                <TrashIcon className="w-3 h-3 text-white" />
                                            </button>
                                         )}
                                        <button 
                                            onClick={(e) => toggleFavorite(e, track.id)}
                                            className="p-1.5 rounded-full bg-black/20 hover:bg-white/20 transition-colors"
                                        >
                                            <HeartIcon className={`w-3 h-3 ${track.isFavorite ? 'text-red-400' : 'text-white'}`} isFilled={track.isFavorite} />
                                        </button>
                                    </div>
                                </div>
                                <div>
                                    <h3 className="font-bold text-sm leading-tight truncate pr-2">{track.title}</h3>
                                    <p className="text-xs text-white/70 mt-1 flex justify-between">
                                        <span>{track.duration}</span>
                                        <span className="truncate max-w-[50%] opacity-80">{track.mood}</span>
                                    </p>
                                </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </>
        )}
      </div>

      {/* FAB - Add Music */}
      {!showStudio && !showLive && (
          <button 
            onClick={() => setShowUploadModal(true)}
            className="absolute bottom-24 right-6 w-14 h-14 bg-white text-cyan-600 rounded-full shadow-lg hover:shadow-cyan-500/40 flex items-center justify-center transform hover:scale-110 transition-all duration-300 z-20"
          >
            <PlusIcon className="w-8 h-8" />
          </button>
      )}

      {/* Mini Player */}
      {selectedTrack && !showStudio && !showLive && (
         <div className="absolute bottom-0 left-0 right-0 bg-white/20 dark:bg-black/30 backdrop-blur-xl p-4 rounded-t-[30px] shadow-[0_-10px_30px_rgba(0,0,0,0.1)] text-slate-800 dark:text-slate-100 transition-transform duration-500 translate-y-0 z-10 border-t border-white/10">
            <input 
                type="range" 
                value={progress} 
                onChange={handleSeek} 
                className="w-full h-1 bg-white/30 rounded-full appearance-none cursor-pointer range-sm mb-2" 
            />
            <div className="flex items-center mt-1">
                <div className="flex-grow">
                    <h4 className="font-bold text-white text-lg">{selectedTrack.title}</h4>
                    <p className="text-sm text-white/70">{selectedTrack.mood}</p>
                </div>
                <button 
                    onClick={() => setIsPlaying(!isPlaying)} 
                    className="text-white hover:text-cyan-200 transition-colors"
                >
                    {isPlaying ? <PauseIcon className="w-12 h-12" /> : <PlayIcon className="w-12 h-12" />}
                </button>
            </div>
            
            <div className="flex items-center justify-between mt-4 text-white">
                <div className="flex items-center space-x-2">
                    <VolumeUpIcon className="w-5 h-5 text-white/80" />
                    <input 
                        type="range" 
                        min="0" 
                        max="100" 
                        value={volume} 
                        onChange={e => setVolume(Number(e.target.value))} 
                        className="w-24 h-1 bg-white/30 rounded-full appearance-none cursor-pointer range-sm" 
                    />
                </div>
                <div className="flex items-center space-x-3 bg-black/10 rounded-full px-3 py-1">
                    <button 
                        onClick={() => setAmbientRain(!ambientRain)} 
                        className={`transition-colors p-1 rounded-full ${ambientRain ? 'text-cyan-300 bg-white/10' : 'text-white/60 hover:text-white'}`}
                        title="Rain Ambience"
                    >
                        <RainIcon className="w-5 h-5" />
                    </button>
                    <div className="w-px h-4 bg-white/10"></div>
                    <button 
                        onClick={() => setAmbientOcean(!ambientOcean)} 
                        className={`transition-colors p-1 rounded-full ${ambientOcean ? 'text-cyan-300 bg-white/10' : 'text-white/60 hover:text-white'}`}
                        title="Ocean Ambience"
                    >
                        <OceanIcon className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4">
             <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowUploadModal(false)}></div>
             <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-sm p-6 relative animate-bloom shadow-2xl">
                 <button 
                    onClick={() => setShowUploadModal(false)}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-white"
                 >
                     <CloseIcon className="w-6 h-6" />
                 </button>
                 
                 <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-4 flex items-center">
                     <UploadIcon className="w-6 h-6 mr-2 text-cyan-500" />
                     Add to Library
                 </h2>
                 
                 <div className="space-y-4">
                     <div>
                         <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Track Title</label>
                         <input 
                            type="text" 
                            value={uploadTitle}
                            onChange={(e) => setUploadTitle(e.target.value)}
                            placeholder="My Peaceful Track"
                            className="w-full bg-gray-100 dark:bg-gray-700 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:ring-2 focus:ring-cyan-500 outline-none"
                         />
                     </div>
                     
                     <div>
                         <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Category (Mood)</label>
                         <select 
                             value={uploadCategory}
                             onChange={(e) => setUploadCategory(e.target.value)}
                             className="w-full bg-gray-100 dark:bg-gray-700 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:ring-2 focus:ring-cyan-500 outline-none appearance-none"
                         >
                             {MOOD_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
                         </select>
                     </div>
                     
                     <div>
                         <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Audio File (MP3)</label>
                         <div className="relative group">
                             <input 
                                 type="file" 
                                 accept="audio/mpeg, audio/wav"
                                 onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                                 className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                             />
                             <div className={`w-full border-2 border-dashed rounded-xl px-4 py-4 text-center transition-colors flex flex-col items-center justify-center ${uploadFile ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : 'border-gray-300 dark:border-gray-600 hover:border-cyan-400'}`}>
                                 {uploadFile ? (
                                     <>
                                        <span className="text-green-600 dark:text-green-400 font-bold text-sm truncate w-full">{uploadFile.name}</span>
                                        <span className="text-xs text-green-500">{(uploadFile.size / 1024 / 1024).toFixed(1)} MB</span>
                                     </>
                                 ) : (
                                     <>
                                        <span className="text-gray-500 dark:text-gray-400 text-sm">Tap to select file</span>
                                        <span className="text-[10px] text-gray-400 mt-1">Max 4MB (Demo)</span>
                                     </>
                                 )}
                             </div>
                         </div>
                     </div>
                     
                     <button
                        onClick={handleAddTrack}
                        disabled={!uploadFile || !uploadTitle || isUploading}
                        className={`w-full py-3 rounded-xl font-bold text-white shadow-lg transition-all ${!uploadFile || !uploadTitle || isUploading ? 'bg-gray-400 cursor-not-allowed' : 'bg-cyan-500 hover:bg-cyan-600 hover:shadow-cyan-500/30'}`}
                     >
                         {isUploading ? 'Adding...' : 'Save to Library'}
                     </button>
                 </div>
             </div>
        </div>
      )}
    </div>
  );
};

export default AudioScreen;
