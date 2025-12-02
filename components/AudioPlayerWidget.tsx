
import React, { useState, useEffect, useRef } from 'react';
import { generateSpeech } from '../services/geminiService';
import PlayCircleIcon from './icons/PlayCircleIcon';
import PauseIcon from './icons/PauseIcon';
import VolumeUpIcon from './icons/VolumeUpIcon';
import RainIcon from './icons/RainIcon';
import MicrophoneIcon from './icons/MicrophoneIcon';
import UploadIcon from './icons/UploadIcon';
import MusicNoteIcon from './icons/MusicNoteIcon';
import TrashIcon from './icons/TrashIcon';
import BookIcon from './icons/BookIcon'; // Reused
import CloseIcon from './icons/CloseIcon';
import CheckIcon from './icons/CheckIcon';

interface AudioPlayerWidgetProps {
  initialText?: string;
}

const VOICES = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];

// Helper for base64 decoding
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Helper to decode raw PCM data from Gemini
async function pcmToAudioBuffer(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1,
): Promise<AudioBuffer> {
  const length = data.length;
  const padding = length % 2;
  let alignedData = data;
  
  if (padding > 0) {
      alignedData = new Uint8Array(length + (2 - padding));
      alignedData.set(data);
  }
  
  const dataInt16 = new Int16Array(alignedData.buffer, alignedData.byteOffset, alignedData.length / 2);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

const AudioPlayerWidget: React.FC<AudioPlayerWidgetProps> = ({ initialText = "I am calm and at peace." }) => {
  const [text, setText] = useState(initialText);
  const [selectedVoice, setSelectedVoice] = useState('Kore');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1.0);
  const [loop, setLoop] = useState(false);
  const [ambientEnabled, setAmbientEnabled] = useState(false);
  const [hasTTSAudio, setHasTTSAudio] = useState(false);
  const [isListening, setIsListening] = useState(false);
  
  // Data tracking for saving
  const [currentAudioData, setCurrentAudioData] = useState<string | null>(null);
  
  // User Track State
  const [userTrack, setUserTrack] = useState<{ name: string, buffer: AudioBuffer } | null>(null);
  const [userTrackVolume, setUserTrackVolume] = useState(50);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Journal Modal State
  const [showJournalModal, setShowJournalModal] = useState(false);
  const [journalEntries, setJournalEntries] = useState<any[]>([]);
  
  // Audio Context Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null); // TTS Source
  const ambientNodeRef = useRef<AudioBufferSourceNode | null>(null); // Ambient Source
  const userTrackNodeRef = useRef<AudioBufferSourceNode | null>(null); // User Upload Source
  
  const gainNodeRef = useRef<GainNode | null>(null); // TTS Gain
  const ambientGainNodeRef = useRef<GainNode | null>(null); // Ambient Gain
  const userTrackGainNodeRef = useRef<GainNode | null>(null); // User Track Gain
  
  const audioBufferRef = useRef<AudioBuffer | null>(null); // TTS Buffer
  const startTimeRef = useRef<number>(0);
  const pauseTimeRef = useRef<number>(0);
  const isPausedRef = useRef<boolean>(false);

  // Speech Recognition Ref
  const recognitionRef = useRef<any>(null);

  // Canvas Ref for Visualizer
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);

  const canPlay = hasTTSAudio || !!userTrack;

  useEffect(() => {
    // Init AudioContext
    const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext);
    // Use 24000Hz to match Gemini TTS output preference, though browsers handle resampling
    if (window.AudioContext) {
        audioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
    } else {
        audioContextRef.current = new AudioContextClass();
    }

    // TTS Gain
    gainNodeRef.current = audioContextRef.current.createGain();
    gainNodeRef.current.connect(audioContextRef.current.destination);
    
    // Ambient Gain
    ambientGainNodeRef.current = audioContextRef.current.createGain();
    ambientGainNodeRef.current.connect(audioContextRef.current.destination);
    ambientGainNodeRef.current.gain.value = 0.15; 

    // User Track Gain
    userTrackGainNodeRef.current = audioContextRef.current.createGain();
    userTrackGainNodeRef.current.connect(audioContextRef.current.destination);
    userTrackGainNodeRef.current.gain.value = 0.5;

    // Check cache for offline support (TTS)
    const cached = localStorage.getItem(`audio_cache_${text.substring(0, 20)}`);
    if (cached) {
        // Since Gemini returns raw audio bytes, we need to handle that if we want to "save" it.
        // For the purpose of "saving to journal", we usually need a data URL (wav/mp3). 
        // Raw PCM is hard to play in standard <audio> tags without wrapping.
        // For this demo, we will store the raw base64 and the JournalScreen will need to decode it similarly 
        // OR we can wrap it in a WAV header. 
        // To keep it simple, we store the cached base64 which is raw PCM.
        loadAudioFromBase64(cached);
        setCurrentAudioData(cached); // Store raw PCM base64
    }

    // Init Speech Recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = 'en-US';

        recognitionRef.current.onresult = (event: any) => {
            let newText = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    newText += event.results[i][0].transcript + ' ';
                }
            }
            if (newText) {
                setText(prev => (prev + ' ' + newText).trim());
            }
        };

        recognitionRef.current.onerror = (event: any) => {
            console.error("Speech recognition error", event.error);
            setIsListening(false);
        };

        recognitionRef.current.onend = () => {
             setIsListening(false);
        };
    }

    return () => {
        stopAudio();
        if (audioContextRef.current) {
            audioContextRef.current.close();
        }
        if (animationFrameRef.current !== null) {
             cancelAnimationFrame(animationFrameRef.current);
        }
        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }
    };
  }, []);

  // Watch for ambient toggle
  useEffect(() => {
    if (ambientEnabled) {
        playAmbient();
    } else {
        stopAmbient();
    }
  }, [ambientEnabled]);

  // Watch for speed changes
  useEffect(() => {
    if (sourceNodeRef.current) {
        sourceNodeRef.current.playbackRate.value = speed;
    }
  }, [speed]);

  // Watch for user volume changes
  useEffect(() => {
      if (userTrackGainNodeRef.current) {
          userTrackGainNodeRef.current.gain.value = userTrackVolume / 100;
      }
  }, [userTrackVolume]);

  const toggleListening = () => {
      if (!recognitionRef.current) {
          alert("Speech recognition is not supported in this browser.");
          return;
      }
      
      if (isListening) {
          recognitionRef.current.stop();
          setIsListening(false);
      } else {
          try {
            recognitionRef.current.start();
            setIsListening(true);
          } catch (e) {
            console.error("Failed to start speech recognition", e);
          }
      }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file || !audioContextRef.current) return;

      try {
          // Read as Data URL first to allow saving
          const reader = new FileReader();
          reader.onload = async (e) => {
              const result = e.target?.result as string;
              setCurrentAudioData(result); // Store for saving
              
              // Now decode for playback
              const arrayBuffer = await (await fetch(result)).arrayBuffer();
              const audioBuffer = await audioContextRef.current!.decodeAudioData(arrayBuffer);
              setUserTrack({ name: file.name, buffer: audioBuffer });
          };
          reader.readAsDataURL(file);

      } catch (e) {
          console.error("Error decoding user file:", e);
          alert("Could not load audio file. Please try a valid MP3 or WAV.");
      }
  };

  const playAmbient = () => {
    if (!audioContextRef.current || !ambientGainNodeRef.current) return;
    
    // Generate White Noise Buffer
    const bufferSize = audioContextRef.current.sampleRate * 2; // 2 seconds
    const buffer = audioContextRef.current.createBuffer(1, bufferSize, audioContextRef.current.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }

    const noise = audioContextRef.current.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    
    // Create a lowpass filter to make it sound like rain/ocean rather than harsh static
    const filter = audioContextRef.current.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400;

    noise.connect(filter);
    filter.connect(ambientGainNodeRef.current);
    noise.start();
    ambientNodeRef.current = noise;
  };

  const stopAmbient = () => {
    if (ambientNodeRef.current) {
        ambientNodeRef.current.stop();
        ambientNodeRef.current = null;
    }
  };

  const loadAudioFromBase64 = async (base64: string) => {
    try {
        const bytes = decode(base64);
        if (audioContextRef.current) {
             // Use manual PCM decoder for Gemini raw output
             const buffer = await pcmToAudioBuffer(bytes, audioContextRef.current, 24000, 1);
             audioBufferRef.current = buffer;
             setHasTTSAudio(true);
        }
    } catch (e) {
        console.error("Error decoding cached audio", e);
    }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    stopAudio();
    try {
        const base64 = await generateSpeech(text, selectedVoice);
        if (base64) {
            // Cache it
            try {
                localStorage.setItem(`audio_cache_${text.substring(0, 20)}`, base64);
            } catch (e) {
                console.warn("Quota exceeded, clearing old cache");
                localStorage.clear();
            }
            setCurrentAudioData(base64);
            await loadAudioFromBase64(base64);
        }
    } catch (e) {
        console.error("Generation failed", e);
    } finally {
        setIsGenerating(false);
    }
  };

  const playAudio = () => {
    if (!audioContextRef.current) return;
    
    // Resume context if suspended (browser autoplay policy)
    if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume();
    }

    const offset = isPausedRef.current ? pauseTimeRef.current : 0;
    startTimeRef.current = audioContextRef.current.currentTime - offset;

    // 1. Play TTS
    if (audioBufferRef.current && gainNodeRef.current) {
        const source = audioContextRef.current.createBufferSource();
        source.buffer = audioBufferRef.current;
        source.playbackRate.value = speed;
        source.loop = loop;
        source.connect(gainNodeRef.current);
        
        source.start(0, offset);
        
        // Handle natural end (non-loop)
        source.onended = () => {
            // Check if this source is still the active one (avoid race conditions)
            if (sourceNodeRef.current === source) {
                if (!loop && Math.abs(audioContextRef.current!.currentTime - startTimeRef.current - (source.buffer!.duration / speed)) < 0.5) {
                    setIsPlaying(false);
                    pauseTimeRef.current = 0;
                    isPausedRef.current = false;
                    
                    if (userTrackNodeRef.current) {
                        try { userTrackNodeRef.current.stop(); } catch(e){}
                        userTrackNodeRef.current = null;
                    }
                }
            }
        };
        sourceNodeRef.current = source;
    }

    // 2. Play User Track (if exists)
    if (userTrack && userTrackGainNodeRef.current) {
        // Stop existing if any (edge case)
        if (userTrackNodeRef.current) {
            try { userTrackNodeRef.current.stop(); } catch(e){}
        }

        const trackSource = audioContextRef.current.createBufferSource();
        trackSource.buffer = userTrack.buffer;
        trackSource.loop = loop; // Match the loop setting of the TTS
        trackSource.connect(userTrackGainNodeRef.current);
        
        const trackOffset = offset % userTrack.buffer.duration; 
        
        trackSource.start(0, trackOffset);
        // If there is NO TTS, we need to handle ending based on this track
        if (!audioBufferRef.current) {
            trackSource.onended = () => {
                if (userTrackNodeRef.current === trackSource) {
                     if (!loop) {
                        setIsPlaying(false);
                        pauseTimeRef.current = 0;
                        isPausedRef.current = false;
                     }
                }
            };
        }
        
        userTrackNodeRef.current = trackSource;
    }

    setIsPlaying(true);
    isPausedRef.current = false;
    animateWaveform();
  };

  const pauseAudio = () => {
    if (sourceNodeRef.current) {
        try { sourceNodeRef.current.stop(); } catch(e){}
        sourceNodeRef.current = null;
    }
    if (userTrackNodeRef.current) {
        try { userTrackNodeRef.current.stop(); } catch(e){}
        userTrackNodeRef.current = null;
    }

    pauseTimeRef.current = audioContextRef.current!.currentTime - startTimeRef.current;
    isPausedRef.current = true;
    setIsPlaying(false);
    
    if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
    }
  };

  const stopAudio = () => {
    if (sourceNodeRef.current) {
        try { sourceNodeRef.current.stop(); } catch(e){}
        sourceNodeRef.current = null;
    }
    if (userTrackNodeRef.current) {
        try { userTrackNodeRef.current.stop(); } catch(e){}
        userTrackNodeRef.current = null;
    }
    
    setIsPlaying(false);
    pauseTimeRef.current = 0;
    isPausedRef.current = false;
    if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
        pauseAudio();
    } else {
        playAudio();
    }
  };

  // Waveform Animation
  const animateWaveform = () => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    const render = () => {
        if (!isPlaying) return;
        ctx.clearRect(0, 0, width, height);
        ctx.beginPath();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#06b6d4'; // Cyan-500
        
        // Simple sine wave simulation
        const time = Date.now() / 300;
        for (let x = 0; x < width; x++) {
            // Mix two sine waves to make it look a bit more "active" if user track is playing
            const userTrackFactor = userTrack ? 5 : 0;
            const y = Math.sin(x * 0.05 + time) * (10 + userTrackFactor) * (Math.sin(time * 0.5) + 1) + height / 2;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
        animationFrameRef.current = requestAnimationFrame(render);
    };
    render();
  };

  // --- Journal Saving Logic ---
  const handleOpenJournalModal = () => {
      if (!currentAudioData) {
          alert("No audio generated or uploaded to save.");
          return;
      }
      const saved = localStorage.getItem('journal_entries');
      const entries = saved ? JSON.parse(saved) : [];
      setJournalEntries(entries);
      setShowJournalModal(true);
  };

  const saveToEntry = (entryId: number | 'new') => {
      const saved = localStorage.getItem('journal_entries');
      let entries = saved ? JSON.parse(saved) : [];
      
      const duration = userTrack ? formatDuration(userTrack.buffer.duration) : 
                       audioBufferRef.current ? formatDuration(audioBufferRef.current.duration) : "0:00";

      if (entryId === 'new') {
          const newEntry = {
              id: Date.now(),
              date: new Date().toISOString(),
              text: `Audio Note: ${text.substring(0, 50)}...`,
              moodScore: 3,
              isExpanded: true,
              audioData: currentAudioData,
              audioDuration: duration
          };
          entries = [newEntry, ...entries];
      } else {
          entries = entries.map((e: any) => e.id === entryId ? {
              ...e,
              audioData: currentAudioData,
              audioDuration: duration,
              text: e.text || `Attached audio: ${text.substring(0, 30)}...`
          } : e);
      }
      
      localStorage.setItem('journal_entries', JSON.stringify(entries));
      setShowJournalModal(false);
      alert("Audio saved to Journal!");
  };

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-white/20 dark:bg-black/30 backdrop-blur-xl rounded-2xl p-6 shadow-2xl border border-white/10 w-full relative">
      <h3 className="text-lg font-bold text-white mb-4 flex items-center">
          Audio Studio
          <span className="ml-2 text-xs bg-cyan-500 px-2 py-0.5 rounded-full">New</span>
      </h3>

      {/* Input Section */}
      <div className="space-y-3 mb-6">
          <div className="relative">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="w-full bg-black/20 rounded-lg p-3 pr-10 text-white placeholder-white/50 text-sm focus:ring-2 focus:ring-cyan-400 outline-none resize-none h-24"
                placeholder="Type your affirmation here, or use the microphone..."
              />
              <button
                onClick={toggleListening}
                className={`absolute bottom-3 right-3 p-2 rounded-full transition-all duration-300 ${isListening ? 'bg-red-500 animate-pulse text-white shadow-red-500/50 shadow-lg' : 'bg-white/10 text-white/70 hover:bg-white/20 hover:text-cyan-400'}`}
                title={isListening ? "Stop Listening" : "Start Dictation"}
              >
                <MicrophoneIcon className="w-5 h-5" />
              </button>
          </div>
          
          <div className="flex items-center space-x-2">
              <select 
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(e.target.value)}
                className="bg-black/20 text-white text-sm rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-cyan-400"
              >
                  {VOICES.map(v => <option key={v} value={v} className="text-black">{v} (AI)</option>)}
              </select>
              
              <button
                onClick={handleGenerate}
                disabled={isGenerating || !text}
                className="flex-1 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white py-2 rounded-lg font-semibold text-sm transition-all shadow-lg disabled:opacity-50 flex justify-center items-center"
              >
                  {isGenerating ? (
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
                  ) : (
                      <span className="mr-1">⚡</span>
                  )}
                  Generate Audio
              </button>
          </div>
      </div>

      {/* Playback Controls Container */}
      <div className="flex flex-col space-y-4">
          
          {/* Visualizer */}
          <div className="h-16 bg-black/20 rounded-xl mb-2 overflow-hidden relative flex items-center justify-center">
              <canvas ref={canvasRef} width={300} height={64} className="w-full h-full" />
              {!isPlaying && canPlay && <div className="absolute text-xs text-white/50">Ready to play</div>}
              {!canPlay && <div className="absolute text-xs text-white/30">Generate or Upload to Play</div>}
          </div>

          {/* Main Controls (Play/Pause/Speed) */}
          <div className={`flex justify-between items-center transition-opacity duration-300 ${canPlay ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
              <button onClick={togglePlay} className="text-white hover:text-cyan-300 transition-colors transform hover:scale-110">
                  {isPlaying ? <PauseIcon className="w-12 h-12" /> : <PlayCircleIcon className="w-12 h-12" />}
              </button>
              
              <div className="flex items-center space-x-4">
                  <button 
                    onClick={handleOpenJournalModal}
                    className="flex flex-col items-center text-white/70 hover:text-white transition-colors group"
                    title="Save clip to Journal"
                  >
                     <div className="bg-white/10 p-2 rounded-full group-hover:bg-cyan-500/20 mb-1">
                        <BookIcon className="w-5 h-5" />
                     </div>
                     <span className="text-[10px] font-bold">SAVE</span>
                  </button>

                  <div className="flex flex-col items-end space-y-1">
                      <span className="text-xs text-white/70 uppercase tracking-wide font-bold">Speed: {speed}x</span>
                      <input 
                        type="range" 
                        min="0.5" 
                        max="2" 
                        step="0.25" 
                        value={speed}
                        onChange={(e) => setSpeed(parseFloat(e.target.value))}
                        className="w-24 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer range-sm"
                      />
                  </div>
              </div>
          </div>

          {/* Mixing Board - ALWAYS VISIBLE/INTERACTIVE */}
          <div className="bg-black/20 p-3 rounded-xl space-y-3">
              {/* Loop & Ambient Toggle Row */}
              <div className="flex justify-between items-center">
                  <button 
                    onClick={() => setLoop(!loop)}
                    className={`text-xs font-bold px-3 py-1.5 rounded-full transition-colors ${loop ? 'bg-cyan-500 text-white' : 'bg-white/10 text-white/60'}`}
                  >
                      Loop {loop ? 'ON' : 'OFF'}
                  </button>
                  
                  <button 
                    onClick={() => setAmbientEnabled(!ambientEnabled)}
                    className={`flex items-center space-x-1 text-xs font-bold px-3 py-1.5 rounded-full transition-colors ${ambientEnabled ? 'bg-blue-500 text-white' : 'bg-white/10 text-white/60'}`}
                  >
                      <RainIcon className="w-4 h-4 mr-1" />
                      <span>Ambient</span>
                  </button>
              </div>

              {/* Backing Track Upload */}
              <div className="border-t border-white/10 pt-3">
                  {userTrack ? (
                      <div className="space-y-2 animate-fade-in">
                          <div className="flex justify-between items-center text-white/90 text-sm">
                              <div className="flex items-center space-x-2 overflow-hidden">
                                  <MusicNoteIcon className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                                  <span className="truncate max-w-[150px]">{userTrack.name}</span>
                              </div>
                              <button onClick={() => {
                                  if(userTrackNodeRef.current) userTrackNodeRef.current.stop();
                                  setUserTrack(null);
                                  // Stop playing if it was the only thing playing
                                  if(!hasTTSAudio && isPlaying) {
                                      setIsPlaying(false);
                                      isPausedRef.current = false;
                                  }
                              }} className="text-red-400 hover:text-red-300">
                                  <TrashIcon className="w-4 h-4" />
                              </button>
                          </div>
                          <div className="flex items-center space-x-2">
                              <VolumeUpIcon className="w-4 h-4 text-white/50" />
                              <input 
                                 type="range"
                                 min="0"
                                 max="100"
                                 value={userTrackVolume}
                                 onChange={(e) => setUserTrackVolume(Number(e.target.value))}
                                 className="w-full h-1 bg-white/30 rounded-lg appearance-none cursor-pointer range-sm"
                              />
                          </div>
                      </div>
                  ) : (
                      <div className="flex items-center justify-center">
                          <input 
                              type="file" 
                              ref={fileInputRef}
                              accept="audio/*"
                              className="hidden"
                              onChange={handleFileUpload}
                          />
                          <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="flex items-center space-x-2 text-xs bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg text-white/80 transition-colors"
                          >
                              <UploadIcon className="w-4 h-4" />
                              <span>Upload Backing Track</span>
                          </button>
                      </div>
                  )}
              </div>
          </div>
      </div>

      {/* Journal Selection Modal */}
      {showJournalModal && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md rounded-2xl z-20 p-4 flex flex-col animate-fade-in">
              <div className="flex justify-between items-center mb-4">
                  <h3 className="text-white font-bold text-lg">Save to Journal</h3>
                  <button onClick={() => setShowJournalModal(false)} className="text-white/60 hover:text-white">
                      <CloseIcon className="w-6 h-6" />
                  </button>
              </div>
              
              <button 
                  onClick={() => saveToEntry('new')}
                  className="bg-cyan-500 hover:bg-cyan-400 text-white py-3 rounded-xl font-bold mb-4 flex items-center justify-center space-x-2 transition-colors"
              >
                  <CheckIcon className="w-5 h-5" />
                  <span>Create New Entry</span>
              </button>
              
              <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                   {journalEntries.length === 0 && <p className="text-white/40 text-center text-sm">No existing entries.</p>}
                   {journalEntries.map(entry => (
                       <button
                          key={entry.id}
                          onClick={() => saveToEntry(entry.id)}
                          className="w-full bg-white/10 hover:bg-white/20 p-3 rounded-lg text-left transition-colors flex flex-col"
                       >
                           <span className="text-white text-sm font-medium">{new Date(entry.date).toLocaleDateString()}</span>
                           <span className="text-white/60 text-xs truncate w-full">{entry.text}</span>
                       </button>
                   ))}
              </div>
          </div>
      )}
    </div>
  );
};

export default AudioPlayerWidget;
