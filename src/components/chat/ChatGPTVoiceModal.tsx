import React, { useState, useEffect } from 'react';
import { X, Mic, MicOff, Volume2, Sparkles } from 'lucide-react';

interface ChatGPTVoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTranscript?: (text: string) => void;
}

export const ChatGPTVoiceModal: React.FC<ChatGPTVoiceModalProps> = ({
  isOpen,
  onClose,
  onTranscript,
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const [status, setStatus] = useState<'Listening...' | 'Thinking...' | 'Responding...'>('Listening...');
  const [transcript, setTranscript] = useState('How should we structure the shared project context between the two AI panels?');

  useEffect(() => {
    if (!isOpen) return;

    const timer1 = setTimeout(() => {
      setStatus('Thinking...');
    }, 3000);

    const timer2 = setTimeout(() => {
      setStatus('Responding...');
      setTranscript('I recommend maintaining a 4-state matrix: user original requests, actual coding implementations, pending tasks, and research recommendations.');
    }, 5500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-[#171717] border border-[#2f2f2f] rounded-3xl p-8 flex flex-col items-center justify-between min-h-[460px] text-white shadow-2xl">
        {/* Top Header */}
        <div className="w-full flex items-center justify-between text-xs text-[#a0a0a0]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-semibold text-white">ChatGPT Voice Mode</span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-[#2f2f2f] flex items-center justify-center text-[#a0a0a0] hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Central Fluid Sound Wave Sphere */}
        <div className="relative flex items-center justify-center my-6">
          <div className="w-44 h-44 rounded-full bg-gradient-to-tr from-[#1b5cb8] via-[#6366f1] to-[#38bdf8] flex items-center justify-center shadow-[0_0_80px_rgba(37,99,235,0.4)] animate-pulse">
            <div className="w-36 h-36 rounded-full bg-[#171717] flex items-center justify-center">
              {/* Animated Sound Bars */}
              <div className="flex items-center gap-1.5 h-16">
                {[40, 75, 100, 85, 60, 95, 45, 80, 50].map((h, i) => (
                  <span
                    key={i}
                    style={{
                      height: isMuted ? '6px' : `${h}%`,
                      animationDuration: `${0.6 + (i % 3) * 0.2}s`,
                    }}
                    className="w-1.5 bg-gradient-to-t from-blue-400 to-indigo-400 rounded-full transition-all duration-300 animate-pulse"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Status & Real-time Transcript */}
        <div className="w-full text-center space-y-2">
          <div className="text-xs font-medium text-blue-400 tracking-wide uppercase">
            {isMuted ? 'Microphone Muted' : status}
          </div>
          <p className="text-sm text-[#e0e0e0] font-sans leading-relaxed px-4 line-clamp-3">
            "{transcript}"
          </p>
        </div>

        {/* Bottom Interactive Controls */}
        <div className="w-full pt-4 flex items-center justify-center gap-6">
          <button
            onClick={() => setIsMuted(!isMuted)}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors shadow-lg ${
              isMuted ? 'bg-rose-600 text-white' : 'bg-[#2f2f2f] hover:bg-[#3f3f3f] text-white'
            }`}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <button
            onClick={() => {
              if (onTranscript && transcript) {
                onTranscript(transcript);
              }
              onClose();
            }}
            className="px-6 py-2.5 bg-white hover:bg-gray-200 text-black rounded-full text-xs font-semibold transition-all shadow-md"
          >
            End Voice &amp; Send to Chat
          </button>
        </div>
      </div>
    </div>
  );
};
