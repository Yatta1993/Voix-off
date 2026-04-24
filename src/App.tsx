/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic2, 
  Play, 
  Pause, 
  RotateCcw, 
  Download, 
  Settings2, 
  Sparkles, 
  Volume2,
  Waves,
  Smile,
  Frown,
  Angry,
  HandMetal,
  Briefcase
} from 'lucide-react';
import { generateSpeech, VoiceName } from './services/geminiService';

const VOICES: { name: VoiceName; label: string; desc: string }[] = [
  { name: 'Kore', label: 'Kore', desc: 'Clair et chaleureux' },
  { name: 'Puck', label: 'Puck', desc: 'Énergique et vif' },
  { name: 'Charon', label: 'Charon', desc: 'Profond et narratif' },
  { name: 'Fenrir', label: 'Fenrir', desc: 'Calme et posé' },
  { name: 'Zephyr', label: 'Zephyr', desc: 'Doux et aérien' },
];

const EMOTIONS = [
  { id: 'neutral', label: 'Neutre', icon: Volume2, prompt: '' },
  { id: 'cheerful', label: 'Joyeux', icon: Smile, prompt: 'cheerful and happy' },
  { id: 'sad', label: 'Triste', icon: Frown, prompt: 'sad and soft' },
  { id: 'angry', label: 'Colérique', icon: Angry, prompt: 'angry and forceful' },
  { id: 'professional', label: 'Professionnel', icon: Briefcase, prompt: 'professional and authoritative' },
  { id: 'excited', label: 'Excité', icon: Sparkles, prompt: 'very excited and energetic' },
];

export default function App() {
  const [text, setText] = useState('');
  const [selectedVoice, setSelectedVoice] = useState<VoiceName>('Kore');
  const [selectedEmotion, setSelectedEmotion] = useState(EMOTIONS[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [history, setHistory] = useState<{ id: string, text: string, voice: string, emotion: string, buffer: AudioBuffer }[]>([]);

  const handleGenerate = async () => {
    if (!text.trim()) return;

    setIsGenerating(true);
    try {
      const base64Data = await generateSpeech({
        text,
        voice: selectedVoice,
        emotion: selectedEmotion.prompt
      });

      if (base64Data) {
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const audioBuffer = audioContext.createBuffer(1, byteArray.length / 2, 24000);
        
        const nowBuffering = audioBuffer.getChannelData(0);
        const dataview = new DataView(byteArray.buffer);
        for (let i = 0; i < byteArray.length / 2; i++) {
          nowBuffering[i] = dataview.getInt16(i * 2, true) / 32768;
        }

        const newEntry = {
          id: Math.random().toString(36).substr(2, 9),
          text: text.slice(0, 40) + (text.length > 40 ? '...' : ''),
          voice: selectedVoice,
          emotion: selectedEmotion.label,
          buffer: audioBuffer
        };

        setHistory(prev => [newEntry, ...prev].slice(0, 5));
        playBuffer(audioBuffer);
      }
    } catch (error) {
      console.error("Transcription failed", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const playBuffer = (buffer: AudioBuffer) => {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContext.destination);
    
    setIsPlaying(true);
    source.start();
    source.onended = () => setIsPlaying(false);
  };

  const downloadBlob = (buffer: AudioBuffer, filename: string) => {
    // Helper to create WAV from AudioBuffer
    const wavHeader = (length: number) => {
      const buf = new ArrayBuffer(44);
      const view = new DataView(buf);
      view.setUint32(0, 0x46464952, false); // "RIFF"
      view.setUint32(4, 36 + length, true);
      view.setUint32(8, 0x45564157, false); // "WAVE"
      view.setUint32(12, 0x20746d66, false); // "fmt "
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true); // PCM
      view.setUint16(22, 1, true); // Mono
      view.setUint32(24, 24000, true); // Sample rate
      view.setUint32(28, 24000 * 2, true); // Byte rate
      view.setUint16(32, 2, true); // Block align
      view.setUint16(34, 16, true); // Bits per sample
      view.setUint32(36, 0x61746164, false); // "data"
      view.setUint32(40, length, true);
      return buf;
    };

    const floatData = buffer.getChannelData(0);
    const intData = new Int16Array(floatData.length);
    for (let i = 0; i < floatData.length; i++) {
      intData[i] = Math.max(-1, Math.min(1, floatData[i])) * 32767;
    }

    const blob = new Blob([wavHeader(intData.byteLength), intData], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen px-4 py-12 md:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex flex-col items-center text-center space-y-4 mb-12">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-16 h-16 bg-brand-accent rounded-2xl flex items-center justify-center shadow-lg shadow-brand-accent/20"
          >
            <Mic2 className="text-white w-8 h-8" />
          </motion.div>
          <div className="space-y-2">
            <h1 className="text-4xl md:text-5xl font-serif italic tracking-tight text-white">VoxEmote AI</h1>
            <p className="text-gray-400 font-mono text-sm uppercase tracking-widest">Synthèse Vocale Emotionnelle Professionnelle</p>
          </div>
        </header>

        {/* Main Interface */}
        <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Controls Column */}
          <div className="lg:col-span-1 space-y-6">
            <section className="glass-panel p-6 space-y-6">
              <div className="flex items-center gap-2 text-brand-accent">
                <Settings2 size={18} />
                <h2 className="text-xs uppercase font-bold tracking-wider">Paramètres de Voix</h2>
              </div>

              {/* Voice Selection */}
              <div className="space-y-3">
                <label className="text-[10px] text-gray-500 uppercase font-bold tracking-[0.2em]">Choisir la Voix</label>
                <div className="grid grid-cols-1 gap-2">
                  {VOICES.map((voice) => (
                    <button
                      key={voice.name}
                      onClick={() => setSelectedVoice(voice.name)}
                      className={`flex flex-col items-start p-3 rounded-xl border transition-all ${
                        selectedVoice === voice.name 
                        ? 'border-brand-accent bg-brand-accent/10' 
                        : 'border-white/5 hover:border-white/20 hover:bg-white/5'
                      }`}
                    >
                      <span className="text-sm font-medium">{voice.label}</span>
                      <span className="text-[10px] text-gray-500">{voice.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Emotion Selection */}
              <div className="space-y-3">
                <label className="text-[10px] text-gray-500 uppercase font-bold tracking-[0.2em]">Émotion & Ton</label>
                <div className="grid grid-cols-2 gap-2">
                  {EMOTIONS.map((emotion) => (
                    <button
                      key={emotion.id}
                      onClick={() => setSelectedEmotion(emotion)}
                      className={`flex items-center gap-2 p-3 rounded-lg border text-xs transition-all ${
                        selectedEmotion.id === emotion.id 
                        ? 'border-brand-accent bg-brand-accent/10 text-brand-accent' 
                        : 'border-white/5 hover:border-white/20'
                      }`}
                    >
                      <emotion.icon size={14} />
                      {emotion.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Input & Output Column */}
          <div className="lg:col-span-2 space-y-6">
            <section className="glass-panel p-6 space-y-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-brand-accent">
                  <Waves size={18} />
                  <h2 className="text-xs uppercase font-bold tracking-wider">Script & Génération</h2>
                </div>
                <div className="text-[10px] text-gray-500 font-mono">
                  {text.length} / 1000 chars
                </div>
              </div>

              <textarea
                id="script-input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Tapez le texte que vous souhaitez convertir ici..."
                className="w-full h-64 input-area text-lg leading-relaxed placeholder:text-gray-700 font-serif italic"
                maxLength={1000}
              />

              <div className="flex items-center gap-4">
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating || !text.trim()}
                  className="flex-1 bg-white text-brand-bg font-bold py-4 rounded-xl hover:bg-brand-accent hover:text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed group relative overflow-hidden"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {isGenerating ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, ease: 'linear', duration: 1 }}
                      >
                        <RotateCcw size={20} />
                      </motion.div>
                    ) : (
                      <Play size={20} className="fill-current" />
                    )}
                    {isGenerating ? 'Génération en cours...' : 'Générer la Voix'}
                  </span>
                </button>
              </div>
            </section>

            {/* Status Panel */}
            <AnimatePresence>
              {isGenerating && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="glass-panel p-8 flex flex-col items-center justify-center text-center space-y-4 border-dashed"
                >
                  <div className="flex gap-1 items-end h-8">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <motion.div
                        key={i}
                        animate={{ height: [12, 32, 12] }}
                        transition={{ 
                          repeat: Infinity, 
                          duration: 1, 
                          delay: i * 0.1,
                          ease: "easeInOut"
                        }}
                        className="w-1.5 bg-brand-accent rounded-full"
                      />
                    ))}
                  </div>
                  <p className="text-sm font-medium text-gray-400">Analyse de l'émotion {selectedEmotion.label}...</p>
                </motion.div>
              )}
            </AnimatePresence>
            {/* History Panel */}
            <AnimatePresence>
              {history.length > 0 && (
                <motion.section
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-panel p-6 space-y-4"
                >
                  <div className="flex items-center gap-2 text-gray-400">
                    <RotateCcw size={16} />
                    <h2 className="text-xs uppercase font-bold tracking-wider">Générations Récentes</h2>
                  </div>
                  <div className="space-y-2">
                    {history.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5 hover:border-white/10 transition-all group">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium line-clamp-1">{item.text}</span>
                          <span className="text-[10px] text-gray-500 uppercase tracking-tighter">
                            {item.voice} • {item.emotion}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => playBuffer(item.buffer)}
                            className="p-2 rounded-full hover:bg-brand-accent/20 text-brand-accent transition-colors"
                          >
                            <Play size={16} fill="currentColor" />
                          </button>
                          <button 
                            onClick={() => downloadBlob(item.buffer, `voxemote-${item.id}.wav`)}
                            className="p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                          >
                            <Download size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.section>
              )}
            </AnimatePresence>
          </div>
        </main>

        {/* Footer info */}
        <footer className="text-center pt-8 border-t border-white/5 opacity-30">
          <p className="text-[10px] font-mono tracking-widest uppercase">Powered by Gemini 3.1 Flash TTS • Pro Grade Audio Engine</p>
        </footer>
      </div>

      <style>{`
        ::-webkit-scrollbar {
          width: 6px;
        }
        ::-webkit-scrollbar-track {
          background: transparent;
        }
        ::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
}

