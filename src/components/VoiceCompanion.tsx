import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Volume2, X } from 'lucide-react';
import { LiveGameStateContext } from '../types/game';

interface VoiceCompanionProps {
  gameState: LiveGameStateContext;
  ttsEnabled: boolean;
  onInteractionCounted: () => void;
}

interface SpeechRecInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const VoiceCompanion: React.FC<VoiceCompanionProps> = ({
  gameState,
  ttsEnabled,
  onInteractionCounted,
}) => {
  // Microphone is strictly OFF by default
  const [isListening, setIsListening] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [textInput, setTextInput] = useState('');
  const [replyText, setReplyText] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recRef = useRef<SpeechRecInstance | null>(null);
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  useEffect(() => {
    return () => {
      if (recRef.current) {
        try {
          recRef.current.stop();
        } catch {
          // ignore cleanup stop errors
        }
        recRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakResponse = (text: string) => {
    if (!ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.02;
      utter.pitch = 1.12;
      window.speechSynthesis.speak(utter);
    } catch {
      // Gracefully skip TTS if blocked
    }
  };

  const sendMessageToCompanion = async (message: string) => {
    const clean = message.trim();
    if (!clean) return;
    setErrorMsg(null);
    setIsThinking(true);
    setDrawerOpen(true);

    try {
      const res = await fetch('/api/companion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          gameState: gameStateRef.current,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Companion link was interrupted.');
      }
      setReplyText(data.reply);
      onInteractionCounted();
      speakResponse(data.reply);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach companion.');
    } finally {
      setIsThinking(false);
    }
  };

  const stopListening = () => {
    if (recRef.current) {
      try {
        recRef.current.stop();
      } catch {
        // ignore
      }
      recRef.current = null;
    }
    setIsListening(false);
  };

  const handleToggleTalk = () => {
    if (isListening) {
      stopListening();
      return;
    }

    setErrorMsg(null);
    setDrawerOpen(true);

    const SpeechCtor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecInstance }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecInstance })
        .webkitSpeechRecognition;

    if (!SpeechCtor) {
      setErrorMsg(
        'Voice recognition is not supported in this browser. Type your message below to talk with your unicorn.'
      );
      return;
    }

    try {
      const rec = new SpeechCtor();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onresult = (ev) => {
        const spoken = ev.results?.[0]?.[0]?.transcript || '';
        setTranscript(spoken);
        setIsListening(false);
        if (spoken.trim()) {
          void sendMessageToCompanion(spoken);
        }
      };

      rec.onerror = (ev) => {
        setIsListening(false);
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setErrorMsg('Microphone permission was denied. Enable mic access or type below.');
        } else if (ev.error === 'no-speech') {
          setErrorMsg('No speech detected. Click TALK and speak clearly, or type below.');
        } else {
          setErrorMsg(`Voice input error (${ev.error}). You can also type below.`);
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setErrorMsg('Could not access microphone. Please use the text box below.');
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim() || isThinking) return;
    const msg = textInput;
    setTranscript(msg);
    setTextInput('');
    void sendMessageToCompanion(msg);
  };

  return (
    <div className="fixed bottom-18 right-4 md:right-6 z-30 flex flex-col items-end gap-2 pointer-events-auto">
      {drawerOpen && (
        <div className="w-[min(340px,90vw)] p-4 rounded-xl bg-[#090d1a]/95 border border-white/14 shadow-2xl">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div>
              <div className="text-xs font-semibold text-cyan-300">
                {gameState.unicornName}
              </div>
              <div className="text-[11px] text-slate-400">
                Voice Companion · {gameState.worldName}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                stopListening();
                setDrawerOpen(false);
              }}
              aria-label="Close voice companion"
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {transcript && (
            <div className="mb-2 px-3 py-2 rounded-lg bg-white/5 text-xs text-slate-300">
              You: “{transcript}”
            </div>
          )}

          {isThinking && (
            <div className="mb-2 px-3 py-2 rounded-lg bg-cyan-500/10 border border-cyan-400/20 text-xs text-cyan-200">
              Channeling starlight reply...
            </div>
          )}

          {replyText && !isThinking && (
            <div className="mb-2.5 p-3 rounded-lg bg-cyan-950/50 border border-cyan-400/25 text-xs leading-relaxed text-slate-100">
              <div className="flex items-center justify-between gap-2 mb-1 text-[11px] text-cyan-300 font-medium">
                <span>Companion Reply</span>
                <button
                  type="button"
                  onClick={() => speakResponse(replyText)}
                  className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                  aria-label="Replay spoken response"
                >
                  <Volume2 className="w-3 h-3" />
                  Speak
                </button>
              </div>
              {replyText}
            </div>
          )}

          {errorMsg && (
            <div className="mb-2.5 px-3 py-2 rounded-lg bg-rose-950/60 border border-rose-400/30 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleTextSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Ask your unicorn..."
              className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-white/6 border border-white/10 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              disabled={isThinking || !textInput.trim()}
              aria-label="Send message"
              className="p-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Clearly Visible TALK Button — Mic OFF by default */}
      <div className="flex items-center gap-2">
        {!drawerOpen && (
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="px-3 py-2 rounded-lg bg-[#090d1a]/90 border border-white/12 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            Companion
          </button>
        )}
        <button
          type="button"
          onClick={handleToggleTalk}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border text-xs font-semibold tracking-wide transition-colors shadow-xl cursor-pointer whitespace-nowrap ${
            isListening
              ? 'bg-rose-500 border-rose-300 text-white'
              : 'bg-[#0b1224]/95 border-cyan-400/50 text-cyan-200 hover:bg-cyan-500 hover:text-slate-950'
          }`}
        >
          {isListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          {isListening ? 'LISTENING · STOP' : 'TALK'}
        </button>
      </div>
    </div>
  );
};
