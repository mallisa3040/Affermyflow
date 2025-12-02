
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import MicrophoneIcon from './icons/MicrophoneIcon';
import CloseIcon from './icons/CloseIcon';

interface LiveConversationWidgetProps {
    onClose: () => void;
}

// --- Audio Helpers based on System Instructions ---

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function createBlob(data: Float32Array): { data: string; mimeType: string } {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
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

const LiveConversationWidget: React.FC<LiveConversationWidgetProps> = ({ onClose }) => {
    const [isConnected, setIsConnected] = useState(false);
    const [status, setStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
    const [volumeLevel, setVolumeLevel] = useState(0); // For visualization
    
    const audioContextRef = useRef<AudioContext | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);
    const sessionRef = useRef<any>(null); // To hold the active session
    
    // Playback queue tracking
    const nextStartTimeRef = useRef<number>(0);
    const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

    useEffect(() => {
        return () => {
            disconnect();
        };
    }, []);

    const connect = async () => {
        if (!process.env.API_KEY) {
            alert("API Key missing");
            return;
        }

        setStatus('connecting');

        try {
            // 1. Setup Audio Input
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            inputAudioContextRef.current = inputCtx;
            
            const source = inputCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = scriptProcessor;

            // 2. Setup Audio Output
            const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            audioContextRef.current = outputCtx;
            nextStartTimeRef.current = outputCtx.currentTime;

            // 3. Connect to Gemini Live
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            
            const sessionPromise = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
                    },
                    systemInstruction: { parts: [{ text: "You are a helpful, calming, and empathetic wellness assistant named AffirmFlow. Keep your responses concise, soothing, and encouraging." }] }
                },
                callbacks: {
                    onopen: () => {
                        console.log("Gemini Live Connected");
                        setIsConnected(true);
                        setStatus('connected');
                        
                        // Start Input Streaming
                        scriptProcessor.onaudioprocess = (e) => {
                            const inputData = e.inputBuffer.getChannelData(0);
                            
                            // Visualization calculation (simple RMS)
                            let sum = 0;
                            for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
                            const rms = Math.sqrt(sum / inputData.length);
                            // Only update state occasionally to avoid lag, or use a ref for purely visual logic if complex
                            // Here we just set it for the React component
                            setVolumeLevel(Math.min(rms * 5, 1)); 

                            const pcmBlob = createBlob(inputData);
                            sessionPromise.then(session => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputCtx.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        // Handle Audio Output
                        const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                        if (base64Audio && audioContextRef.current) {
                            const ctx = audioContextRef.current;
                            try {
                                const audioBuffer = await decodeAudioData(
                                    decode(base64Audio),
                                    ctx,
                                    24000,
                                    1
                                );
                                
                                const source = ctx.createBufferSource();
                                source.buffer = audioBuffer;
                                source.connect(ctx.destination);
                                
                                // Schedule
                                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                                source.start(nextStartTimeRef.current);
                                nextStartTimeRef.current += audioBuffer.duration;
                                
                                sourcesRef.current.add(source);
                                source.onended = () => sourcesRef.current.delete(source);
                                
                            } catch(e) {
                                console.error("Decoding error", e);
                            }
                        }

                        // Handle Interruption
                        if (message.serverContent?.interrupted) {
                             console.log("Interrupted");
                             sourcesRef.current.forEach(s => {
                                 try { s.stop(); } catch(e){}
                             });
                             sourcesRef.current.clear();
                             if(audioContextRef.current) nextStartTimeRef.current = audioContextRef.current.currentTime;
                        }
                    },
                    onclose: () => {
                        console.log("Gemini Live Closed");
                        setIsConnected(false);
                        setStatus('idle');
                    },
                    onerror: (e) => {
                        console.error("Gemini Live Error", e);
                        setStatus('error');
                    }
                }
            });
            
            sessionRef.current = sessionPromise;

        } catch (error) {
            console.error("Connection failed", error);
            setStatus('error');
            disconnect();
        }
    };

    const disconnect = () => {
        // Stop Input
        if (processorRef.current) {
            processorRef.current.disconnect();
            processorRef.current.onaudioprocess = null;
            processorRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (inputAudioContextRef.current) {
            inputAudioContextRef.current.close();
            inputAudioContextRef.current = null;
        }

        // Stop Output
        sourcesRef.current.forEach(s => {
             try { s.stop(); } catch(e){}
        });
        sourcesRef.current.clear();
        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }

        // Close Session
        if (sessionRef.current) {
            sessionRef.current.then((session: any) => session.close());
            sessionRef.current = null;
        }

        setIsConnected(false);
        setStatus('idle');
        setVolumeLevel(0);
    };

    return (
        <div className="bg-white/10 dark:bg-black/40 backdrop-blur-2xl rounded-3xl p-8 shadow-2xl border border-white/20 w-full h-[500px] flex flex-col items-center justify-between relative animate-fade-in overflow-hidden">
            {/* Background Ambient Effect */}
            <div className={`absolute inset-0 bg-gradient-to-b from-cyan-500/10 to-blue-600/10 pointer-events-none transition-opacity duration-1000 ${isConnected ? 'opacity-100' : 'opacity-0'}`} />
            
            {/* Header */}
            <div className="w-full flex justify-between items-center z-10">
                <div className="flex items-center space-x-2">
                     <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-gray-400'}`} />
                     <span className="text-white/80 font-medium text-sm">
                         {status === 'connecting' ? 'Connecting...' : isConnected ? 'Live Conversation' : 'Ready'}
                     </span>
                </div>
                <button onClick={onClose} className="p-2 text-white/60 hover:text-white transition-colors">
                    <CloseIcon className="w-6 h-6" />
                </button>
            </div>

            {/* Visualizer Orb */}
            <div className="relative flex items-center justify-center flex-grow z-10">
                {/* Core Orb */}
                <div 
                    className={`w-32 h-32 rounded-full bg-gradient-to-tr from-cyan-400 to-blue-500 shadow-[0_0_50px_rgba(6,182,212,0.5)] transition-all duration-100 ease-out flex items-center justify-center`}
                    style={{ 
                        transform: `scale(${1 + volumeLevel * 0.5})`,
                        opacity: isConnected ? 1 : 0.5,
                        filter: isConnected ? 'brightness(1.2)' : 'grayscale(1)'
                    }}
                >
                    <MicrophoneIcon className="w-12 h-12 text-white" />
                </div>
                
                {/* Ripples */}
                {isConnected && (
                    <>
                        <div className="absolute w-32 h-32 rounded-full border border-cyan-400/30 animate-ping" style={{ animationDuration: '2s' }} />
                        <div className="absolute w-40 h-40 rounded-full border border-cyan-400/20 animate-ping" style={{ animationDuration: '2.5s', animationDelay: '0.2s' }} />
                    </>
                )}
            </div>

            {/* Instructions / Status Text */}
            <div className="text-center z-10 mb-8 h-8">
                {status === 'error' ? (
                    <p className="text-red-300 font-medium">Connection Failed. Please try again.</p>
                ) : isConnected ? (
                    <p className="text-white/70 animate-pulse">Listening...</p>
                ) : (
                    <p className="text-white/50">Tap microphone to start</p>
                )}
            </div>

            {/* Controls */}
            <div className="z-10 w-full flex justify-center">
                {isConnected ? (
                    <button
                        onClick={disconnect}
                        className="bg-red-500 hover:bg-red-600 text-white px-8 py-3 rounded-full font-bold shadow-lg shadow-red-500/30 transition-all transform hover:scale-105"
                    >
                        End Session
                    </button>
                ) : (
                    <button
                        onClick={connect}
                        disabled={status === 'connecting'}
                        className={`bg-white text-cyan-600 px-8 py-3 rounded-full font-bold shadow-lg hover:shadow-cyan-500/30 transition-all transform hover:scale-105 ${status === 'connecting' ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        Start Conversation
                    </button>
                )}
            </div>
            
            {/* Tech Badge */}
            <div className="absolute bottom-3 right-4 z-10">
                <span className="text-[10px] text-white/30 uppercase tracking-widest">Gemini Live API</span>
            </div>
        </div>
    );
};

export default LiveConversationWidget;
