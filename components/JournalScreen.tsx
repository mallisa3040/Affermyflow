
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { JournalEntry } from '../types';
import SearchIcon from './icons/SearchIcon';
import FilterIcon from './icons/FilterIcon';
import PlusIcon from './icons/PlusIcon';
import TrashIcon from './icons/TrashIcon';
import StarIcon from './icons/StarIcon';
import ChevronDownIcon from './icons/ChevronDownIcon';
import ShareIcon from './icons/ShareIcon';
import FireIcon from './icons/FireIcon';
import PlayCircleIcon from './icons/PlayCircleIcon';
import PauseIcon from './icons/PauseIcon';
import CreationWidget from './CreationWidget';

// Mock Data if local storage is empty
const initialEntries: JournalEntry[] = [
  { id: 1, date: new Date().toISOString(), text: "Today I felt a wave of calm during my morning walk.", moodScore: 4 },
  { id: 2, date: new Date(Date.now() - 86400000).toISOString(), text: "Struggled with some anxiety, but focused on my breathing.", moodScore: 3 },
];

const Confetti: React.FC = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none z-50">
    {[...Array(20)].map((_, i) => (
      <div
        key={i}
        className="absolute w-2 h-2 bg-cyan-400 rounded-full animate-bloom"
        style={{
          left: `${Math.random() * 100}%`,
          top: `-10px`,
          backgroundColor: ['#22d3ee', '#f472b6', '#fbbf24', '#4ade80'][Math.floor(Math.random() * 4)],
          animation: `drop ${Math.random() * 2 + 1}s linear infinite`,
          animationDelay: `${Math.random() * 2}s`
        }}
      />
    ))}
    <style>{`
      @keyframes drop {
        0% { transform: translateY(0) rotate(0deg); opacity: 1; }
        100% { transform: translateY(800px) rotate(360deg); opacity: 0; }
      }
    `}</style>
  </div>
);

// Helper for PCM decode (reused from AudioPlayerWidget)
function decode(base64: string) {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

const JournalAudioPlayer: React.FC<{ audioData: string }> = ({ audioData }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const audioContextRef = useRef<AudioContext | null>(null);
    const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        return () => {
            if (sourceNodeRef.current) try { sourceNodeRef.current.stop(); } catch(e){}
            if (audioContextRef.current) audioContextRef.current.close();
        };
    }, []);

    const togglePlay = async () => {
        if (isPlaying) {
            if (sourceNodeRef.current) {
                try { sourceNodeRef.current.stop(); } catch(e){}
                sourceNodeRef.current = null;
            }
            setIsPlaying(false);
            return;
        }

        try {
            const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext);
            if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
                audioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
            }
            
            // Resume if suspended
            if (audioContextRef.current.state === 'suspended') {
                 await audioContextRef.current.resume();
            }

            // Detect format: If data URL with 'data:audio', use standard decode
            // If raw base64 (from Gemini TTS), use manual PCM decode
            let buffer: AudioBuffer;

            if (audioData.startsWith('data:audio')) {
                const response = await fetch(audioData);
                const arrayBuffer = await response.arrayBuffer();
                buffer = await audioContextRef.current.decodeAudioData(arrayBuffer);
            } else {
                 // Assume PCM from Gemini
                 const bytes = decode(audioData);
                 // Reuse PCM decode logic
                 const dataInt16 = new Int16Array(bytes.buffer);
                 const frameCount = dataInt16.length;
                 buffer = audioContextRef.current.createBuffer(1, frameCount, 24000);
                 const channelData = buffer.getChannelData(0);
                 for (let i = 0; i < frameCount; i++) {
                     channelData[i] = dataInt16[i] / 32768.0;
                 }
            }

            const source = audioContextRef.current.createBufferSource();
            source.buffer = buffer;
            source.connect(audioContextRef.current.destination);
            source.onended = () => setIsPlaying(false);
            source.start();
            sourceNodeRef.current = source;
            setIsPlaying(true);
            setError(false);

        } catch (e) {
            console.error("Playback failed", e);
            setError(true);
            setIsPlaying(false);
        }
    };

    return (
        <button 
            onClick={(e) => { e.stopPropagation(); togglePlay(); }}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${error ? 'bg-red-100 text-red-500' : isPlaying ? 'bg-cyan-500 text-white shadow-md' : 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-200'}`}
        >
            {isPlaying ? <PauseIcon className="w-4 h-4" /> : <PlayCircleIcon className="w-4 h-4" />}
            <span>{error ? 'Error' : isPlaying ? 'Playing...' : 'Play Audio'}</span>
        </button>
    );
};

const JournalScreen: React.FC = () => {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [filterDate, setFilterDate] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [streak, setStreak] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);

  // Load Data
  useEffect(() => {
    const saved = localStorage.getItem('journal_entries');
    if (saved) {
      setEntries(JSON.parse(saved));
    } else {
      setEntries(initialEntries);
    }
  }, []);

  // Save Data & Calc Streak
  useEffect(() => {
    localStorage.setItem('journal_entries', JSON.stringify(entries));
    calculateStreak(entries);
  }, [entries]);

  const calculateStreak = (data: JournalEntry[]) => {
    if (!data.length) return;
    // Simple streak logic: counts unique dates sorted desc
    const dates = [...new Set(data.map(e => new Date(e.date).toDateString()))]
      .map(d => new Date(d).getTime())
      .sort((a, b) => b - a);
    
    let currentStreak = 0;
    let checkDate = new Date().setHours(0,0,0,0);
    
    // Allow today or yesterday to start streak
    if (dates[0] && (Math.abs(checkDate - dates[0]) <= 86400000)) {
        currentStreak = 1;
        checkDate = dates[0];
        for (let i = 1; i < dates.length; i++) {
            if (checkDate - dates[i] === 86400000) { // exactly 1 day diff
                currentStreak++;
                checkDate = dates[i];
            } else {
                break;
            }
        }
    }
    
    setStreak(currentStreak);
    if (currentStreak > 0 && currentStreak % 3 === 0 && !showConfetti) {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 5000);
    }
  };

  const addEntry = (text: string = "") => {
    const newEntry: JournalEntry = {
      id: Date.now(),
      date: new Date().toISOString(),
      text: text,
      moodScore: 3,
      isExpanded: true
    };
    setEntries([newEntry, ...entries]);
    setIsModalOpen(false);
  };

  const deleteEntry = (id: number) => {
    setEntries(entries.filter(e => e.id !== id));
  };

  const updateEntry = (id: number, updates: Partial<JournalEntry>) => {
    setEntries(entries.map(e => e.id === id ? { ...e, ...updates } : e));
  };

  const handleExportPDF = () => {
    // Simple simulation of PDF export using a print window
    const content = entries.map(e => `Date: ${new Date(e.date).toLocaleDateString()}\nMood: ${e.moodScore}/5\n\n${e.text}\n-------------------\n`).join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `journal_export_${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredEntries = useMemo(() => {
    return entries.filter(e => {
      const matchesSearch = e.text.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesDate = filterDate ? new Date(e.date).toISOString().split('T')[0] === filterDate : true;
      return matchesSearch && matchesDate;
    });
  }, [entries, searchQuery, filterDate]);

  return (
    <div className="h-full flex flex-col relative overflow-hidden bg-gray-50 dark:bg-gray-900">
      {showConfetti && <Confetti />}

      {/* AppBar */}
      <div className="pt-14 pb-4 px-6 bg-white dark:bg-gray-800 shadow-sm z-10">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Journal</h1>
          <div className="flex space-x-3">
            <button onClick={handleExportPDF} className="p-2 bg-gray-100 dark:bg-gray-700 rounded-full text-slate-600 dark:text-slate-300">
               <ShareIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Streak Banner */}
        <div className="flex items-center justify-between bg-gradient-to-r from-green-50 to-emerald-100 dark:from-green-900/30 dark:to-emerald-800/30 p-3 rounded-xl mb-4 border border-green-200 dark:border-green-800">
            <div className="flex items-center space-x-2">
                <FireIcon className={`w-6 h-6 ${streak > 0 ? 'text-orange-500 animate-pulse' : 'text-gray-400'}`} />
                <span className="font-bold text-slate-800 dark:text-slate-200">{streak} Day Streak</span>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Keep it up!</span>
        </div>

        {/* Search & Filter */}
        <div className="flex items-center space-x-2">
          <div className="relative flex-grow">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search memories..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 text-slate-800 dark:text-white placeholder-gray-400"
            />
          </div>
          <button 
            onClick={() => setShowFilter(!showFilter)}
            className={`p-2 rounded-lg transition-colors ${showFilter ? 'bg-cyan-100 text-cyan-600' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300'}`}
          >
            <FilterIcon className="w-5 h-5" />
          </button>
        </div>
        
        {/* Date Filter Dropdown */}
        <div className={`overflow-hidden transition-all duration-300 ${showFilter ? 'max-h-20 mt-2' : 'max-h-0'}`}>
            <input 
                type="date" 
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="w-full p-2 bg-white dark:bg-gray-600 border border-gray-200 dark:border-gray-500 rounded-lg text-slate-700 dark:text-white"
            />
        </div>
      </div>

      {/* Entry List */}
      <div className="flex-grow overflow-y-auto p-4 space-y-4 pb-24">
        {filteredEntries.length === 0 ? (
             <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                 <p>No entries found.</p>
                 <button onClick={() => setIsModalOpen(true)} className="mt-2 text-cyan-500 text-sm font-bold">Create one?</button>
             </div>
        ) : (
            filteredEntries.map(entry => (
            <div 
                key={entry.id} 
                className={`relative bg-white dark:bg-gray-800 rounded-xl shadow-sm transition-all duration-300 overflow-hidden border-l-4 ${entry.isExpanded ? 'border-cyan-500 ring-1 ring-cyan-500/20' : 'border-transparent'}`}
            >
                {/* Header (Always visible) */}
                <div 
                    onClick={() => updateEntry(entry.id, { isExpanded: !entry.isExpanded })}
                    className="p-4 flex justify-between items-start cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                    <div className="flex-grow pr-4">
                        <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center space-x-2">
                                <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
                                    {new Date(entry.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                                </span>
                                <div className="flex">
                                    {[1,2,3,4,5].map(s => (
                                        <StarIcon key={s} className="w-3 h-3 text-yellow-400" filled={s <= entry.moodScore} />
                                    ))}
                                </div>
                            </div>
                            {entry.audioData && (
                                <JournalAudioPlayer audioData={entry.audioData} />
                            )}
                        </div>
                        <p className={`text-slate-700 dark:text-slate-300 text-sm leading-relaxed ${!entry.isExpanded && 'line-clamp-2'}`}>
                            {entry.text || <span className="italic text-gray-400">Empty entry...</span>}
                        </p>
                    </div>
                    <ChevronDownIcon className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${entry.isExpanded ? 'rotate-180' : ''}`} />
                </div>

                {/* Expanded Content */}
                <div className={`transition-all duration-500 ease-in-out ${entry.isExpanded ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}>
                    <div className="p-4 pt-0 border-t border-gray-100 dark:border-gray-700">
                        <div className="flex justify-between items-center mb-2 mt-3">
                             <span className="text-xs font-medium text-gray-500">How did you feel?</span>
                             <div className="flex space-x-1">
                                {[1,2,3,4,5].map(star => (
                                    <button key={star} onClick={() => updateEntry(entry.id, { moodScore: star })}>
                                        <StarIcon className={`w-6 h-6 ${star <= entry.moodScore ? 'text-yellow-400' : 'text-gray-300 dark:text-gray-600'}`} filled={true} />
                                    </button>
                                ))}
                             </div>
                        </div>
                        
                        <textarea
                            value={entry.text}
                            onChange={(e) => updateEntry(entry.id, { text: e.target.value })}
                            className="w-full h-32 bg-gray-50 dark:bg-gray-900 rounded-lg p-3 text-sm text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-cyan-200 outline-none resize-none mb-4"
                            placeholder="Write your thoughts here..."
                        />

                        <div className="flex justify-between items-center">
                            <button 
                                onClick={() => deleteEntry(entry.id)}
                                className="flex items-center px-3 py-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-xs font-bold transition-colors"
                            >
                                <TrashIcon className="w-4 h-4 mr-1.5" />
                                Delete
                            </button>
                            <button 
                                onClick={() => updateEntry(entry.id, { isExpanded: false })}
                                className="px-4 py-1.5 bg-cyan-500 text-white rounded-lg text-sm font-bold shadow-md hover:bg-cyan-600 transition-colors"
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            ))
        )}
      </div>

      {/* FAB */}
      <button 
        onClick={() => setIsModalOpen(true)}
        className="absolute bottom-24 right-6 w-14 h-14 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-full shadow-lg hover:shadow-cyan-500/40 flex items-center justify-center text-white transform hover:scale-110 transition-all duration-300 z-20"
      >
        <PlusIcon className="w-8 h-8" />
      </button>

      {/* Modal Bottom Sheet */}
      {isModalOpen && (
        <div className="absolute inset-0 z-30 flex items-end">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-black/40 backdrop-blur-sm" 
                onClick={() => setIsModalOpen(false)}
            ></div>
            
            {/* Sheet Content */}
            <div className="relative w-full bg-white dark:bg-gray-900 rounded-t-[30px] p-6 shadow-2xl animate-slide-up h-[85%] flex flex-col">
                <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full mx-auto mb-6"></div>
                
                <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-1">New Entry</h2>
                <p className="text-sm text-gray-500 mb-6">Capture your moment or brainstorm ideas.</p>

                <div className="flex-grow overflow-y-auto space-y-6">
                     {/* Creation Widget Integration */}
                     <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-700">
                         <CreationWidget onUseAsJournal={(text) => addEntry(text)} />
                     </div>
                     
                     <div className="text-center">
                        <p className="text-xs text-gray-400 mb-3">- OR -</p>
                        <button 
                            onClick={() => addEntry("")}
                            className="w-full py-3 bg-white dark:bg-gray-800 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl text-gray-500 font-bold hover:border-cyan-400 hover:text-cyan-500 transition-all"
                        >
                            Write from Scratch
                        </button>
                     </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default JournalScreen;
