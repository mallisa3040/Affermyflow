
import React, { useState, useEffect, useRef } from 'react';
import { generateSpeech } from '../services/geminiService';
import PlayCircleIcon from './icons/PlayCircleIcon';
import PauseIcon from './icons/PauseIcon';
import VolumeUpIcon from './icons/VolumeUpIcon';
import RainIcon from './icons/RainIcon';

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

const AudioPlayerWidget: React.FC<AudioPlayerWidgetProps> = ({ initialText = "I am calm and at peace." }) => {
  const [text, setText] = useState(initialText);
  const [selectedVoice, setSelectedVoice] = useState('Kore');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1.0);
  const [loop, setLoop] = useState(false);
  const [ambientEnabled, setAmbientEnabled] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  
  // Audio Context Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const ambientNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const ambientGainNodeRef = useRef<GainNode | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const startTimeRef = useRef<number>(0);
  const pauseTimeRef = useRef<number>(0);
  const isPausedRef = useRef<boolean>(false);

  // Canvas Ref for Visualizer
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    // Init AudioContext
    const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext);
    // Ensure we only pass options if supported or standard AudioContext.
    // For safety with legacy webkitAudioContext which might not accept arguments:
    if (window.AudioContext) {
        audioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
    } else {
        audioContextRef.current = new AudioContextClass();
    }

    gainNodeRef.current = audioContextRef.current.createGain();
    gainNodeRef.current.connect(audioContextRef.current.destination);
    
    ambientGainNodeRef.current = audioContextRef.current.createGain();
    ambientGainNodeRef.current.connect(audioContextRef.current.destination);
    ambientGainNodeRef.current.gain.value = 0.15; // Low volume for background

    // Check cache for offline support
    const cached = localStorage.getItem(`audio_cache_${text.substring(0, 20)}`);
    if (cached) {
        loadAudioFromBase64(cached);
    }

    return () => {
        stopAudio();
        if (audioContextRef.current) {
            audioContextRef.current.close();
        }
        if (animationFrameRef.current !== null) {
             cancelAnimationFrame(animationFrameRef.current);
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
        // Ensure context is ready or use new one if closed (simplified here assuming single lifecycle)
        if (audioContextRef.current) {
             const buffer = await audioContextRef.current.decodeAudioData(bytes.buffer.slice(0));
             audioBufferRef.current = buffer;
             setHasAudio(true);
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
            await loadAudioFromBase64(base64);
        }
    } catch (e) {
        console.error("Generation failed", e);
    } finally {
        setIsGenerating(false);
    }
  };

  const playAudio = () => {
    if (!audioBufferRef.current || !audioContextRef.current) return;
    
    // Resume context if suspended (browser autoplay policy)
    if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume();
    }

    const source = audioContextRef.current.createBufferSource();
    source.buffer = audioBufferRef.current;
    source.playbackRate.value = speed;
    source.loop = loop;
    source.connect(gainNodeRef.current!);
    
    // Handle resume from pause vs start fresh
    const offset = isPausedRef.current ? pauseTimeRef.current : 0;
    startTimeRef.current = audioContextRef.current.currentTime - offset;
    
    source.start(0, offset);
    source.onended = () => {
       // If not looping and naturally ended
       if (!loop && Math.abs(audioContextRef.current!.currentTime - startTimeRef.current - (source.buffer!.duration / speed)) < 0.5) {
         setIsPlaying(false);
         pauseTimeRef.current = 0;
         isPausedRef.current = false;
       }
    };

    sourceNodeRef.current = source;
    setIsPlaying(true);
    isPausedRef.current = false;
    animateWaveform();
  };

  const pauseAudio = () => {
    if (sourceNodeRef.current) {
        sourceNodeRef.current.stop();
        pauseTimeRef.current = audioContextRef.current!.currentTime - startTimeRef.current;
        isPausedRef.current = true;
        sourceNodeRef.current = null;
    }
    setIsPlaying(false);
    if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
    }
  };

  const stopAudio = () => {
    if (sourceNodeRef.current) {
        sourceNodeRef.current.stop();
        sourceNodeRef.current = null;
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
    let phase = 0;

    const render = () => {
        if (!isPlaying) return;
        ctx.clearRect(0, 0, width, height);
        ctx.beginPath();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#06b6d4'; // Cyan-500
        
        // Simple sine wave simulation
        const time = Date.now() / 300;
        for (let x = 0; x < width; x++) {
            const y = Math.sin(x * 0.05 + time) * 10 * (Math.sin(time * 0.5) + 1) + height / 2;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
        animationFrameRef.current = requestAnimationFrame(render);
    };
    render();
  };

  return (
    <div className="bg-white/20 dark:bg-black/30 backdrop-blur-xl rounded-2xl p-6 shadow-2xl border border-white/10 w-full">
      <h3 className="text-lg font-bold text-white mb-4 flex items-center">
          Audio Studio
          <span className="ml-2 text-xs bg-cyan-500 px-2 py-0.5 rounded-full">New</span>
      </h3>

      {/* Input Section */}
      <div className="space-y-3 mb-6">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full bg-black/20 rounded-lg p-3 text-white placeholder-white/50 text-sm focus:ring-2 focus:ring-cyan-400 outline-none resize-none h-20"
            placeholder="Type your affirmation here..."
          />
          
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

      {/* Playback Controls */}
      <div className={`transition-opacity duration-500 ${hasAudio ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
          {/* Visualizer */}
          <div className="h-16 bg-black/20 rounded-xl mb-4 overflow-hidden relative flex items-center justify-center">
              <canvas ref={canvasRef} width={300} height={64} className="w-full h-full" />
              {!isPlaying && hasAudio && <div className="absolute text-xs text-white/50">Ready to play</div>}
          </div>

          <div className="flex flex-col space-y-4">
              {/* Main Controls */}
              <div className="flex justify-between items-center">
                  <button onClick={togglePlay} className="text-white hover:text-cyan-300 transition-colors transform hover:scale-110">
                      {isPlaying ? <PauseIcon className="w-12 h-12" /> : <PlayCircleIcon className="w-12 h-12" />}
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

              {/* Secondary Controls */}
              <div className="flex justify-between items-center bg-black/10 p-3 rounded-xl">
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
          </div>
      </div>
    </div>
  );
};

export default AudioPlayerWidget;
