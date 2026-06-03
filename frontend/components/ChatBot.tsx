'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { isAuthenticated } from '@/lib/auth';
import {
  MessageCircle, X, Send, Sparkles, Loader2,
  Mic, MicOff, Volume2, VolumeX, Stethoscope, ChevronRight,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────
interface Product {
  _id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  image: string;
  brand: string;
  rating: number;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  products?: Product[];
  reasoning?: string;
  followUpQuestion?: string;
  confidenceScore?: number;
  isSymptom?: boolean;
}

type RecordingState = 'idle' | 'recording' | 'transcribing';
type ChatMode = 'chat' | 'symptom';

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<ChatMode>('chat');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Hi! I'm your health assistant. Ask me about any health concerns and I'll recommend the right products for you.",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [recordingState, setRecordingState] = useState<RecordingState>('idle');
  const [voiceMode, setVoiceMode] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);

  const bottomRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  // ── TTS ───────────────────────────────────────────────────────────────────
  const requireAuth = useCallback(() => {
    if (isAuthenticated()) return true;
    setMessages((prev) => [
      ...prev,
      { role: 'assistant', content: 'Please sign in to use the health assistant.' },
    ]);
    return false;
  }, []);

  const speak = useCallback((text: string) => {
    if (!ttsEnabled || typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  }, [ttsEnabled]);

  // ── Send chat message ─────────────────────────────────────────────────────
  const sendChat = useCallback(async (text: string) => {
    if (!requireAuth()) return;
    const history = messages.slice(1).map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setLoading(true);
    try {
      const { data } = await api.post('/chat', { message: text, history });
      const msg: Message = {
        role: 'assistant',
        content: data.reply,
        products: data.products?.length ? data.products : undefined,
      };
      setMessages((prev) => [...prev, msg]);
      speak(data.reply);
    } catch (err: any) {
      if (err?.response?.status === 401) {
        setMessages((prev) => [...prev, { role: 'assistant', content: 'Please sign in to continue.' }]);
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', content: 'Sorry, something went wrong. Please try again.' }]);
      }
    } finally {
      setLoading(false);
    }
  }, [messages, requireAuth, speak]);

  // ── Send symptom check ────────────────────────────────────────────────────
  const sendSymptom = useCallback(async (text: string, inputType: 'text' | 'voice' = 'text') => {
    if (!requireAuth()) return;
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setLoading(true);
    try {
      const { data } = await api.post('/symptom-checker', { symptomText: text, inputType });

      let content = '';
      if (data.confidenceScore < 0.5 && data.followUpQuestion) {
        content = data.followUpQuestion;
      } else if (data.products?.length) {
        content = data.reasoning || 'Based on your symptoms, here are some supplements that may help:';
      } else {
        content = "I couldn't find specific products for those symptoms. Try describing them differently or switch to chat mode.";
      }

      const msg: Message = {
        role: 'assistant',
        content,
        products: data.products?.length ? data.products : undefined,
        reasoning: data.reasoning,
        followUpQuestion: data.followUpQuestion,
        confidenceScore: data.confidenceScore,
        isSymptom: true,
      };
      setMessages((prev) => [...prev, msg]);
      speak(content);
    } catch (err: any) {
      if (err?.response?.status === 401) {
        setMessages((prev) => [...prev, { role: 'assistant', content: 'Please sign in to use Symptom Check.' }]);
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', content: 'Symptom analysis failed. Please try again.' }]);
      }
    } finally {
      setLoading(false);
    }
  }, [requireAuth, speak]);

  // ── Unified send ──────────────────────────────────────────────────────────
  const send = useCallback(async (textOverride?: string, inputType: 'text' | 'voice' = 'text') => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;
    setInput('');
    if (mode === 'symptom') {
      await sendSymptom(text, inputType);
    } else {
      await sendChat(text);
    }
  }, [input, loading, mode, sendChat, sendSymptom]);

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  // ── Recording ─────────────────────────────────────────────────────────────
  const stopAndTranscribe = useCallback(async () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;
    recorder.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    setRecordingState('transcribing');

    await new Promise<void>((resolve) => {
      recorder.addEventListener('stop', async () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        audioChunksRef.current = [];
        const formData = new FormData();
        formData.append('file', blob, 'voice.webm');
        try {
          const { data } = await api.post('/speech/transcribe', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          if (data.text) {
            setInput(data.text);
            if (voiceMode) await send(data.text, 'voice');
          }
        } catch {
          setMessages((prev) => [...prev, { role: 'assistant', content: 'Could not transcribe audio. Please try again.' }]);
        } finally {
          setRecordingState('idle');
          resolve();
        }
      }, { once: true });
    });
  }, [send, voiceMode]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      recorder.start(250);
      setRecordingState('recording');
    } catch {
      alert('Microphone access denied. Please allow microphone permissions.');
    }
  }, []);

  const toggleRecording = () => {
    if (recordingState === 'recording') stopAndTranscribe();
    else if (recordingState === 'idle') startRecording();
  };

  useEffect(() => {
    if (!voiceMode || loading || recordingState !== 'idle') return;
    const last = messages[messages.length - 1];
    if (last?.role === 'assistant' && messages.length > 1) {
      const timer = setTimeout(() => startRecording(), 1200);
      return () => clearTimeout(timer);
    }
  }, [messages, voiceMode, loading, recordingState, startRecording]);

  // ── Switch mode ───────────────────────────────────────────────────────────
  const switchMode = (newMode: ChatMode) => {
    setMode(newMode);
    const greeting = newMode === 'symptom'
      ? "Describe your symptoms and I'll suggest the right supplements. Example: \"I feel tired and my hair is falling out.\""
      : "Hi! I'm your health assistant. Ask me about any health concerns and I'll recommend the right products for you.";
    setMessages([{ role: 'assistant', content: greeting }]);
    setInput('');
  };

  return (
    <>
      {/* Floating button */}
      <div className="fixed bottom-4 right-6 z-50 flex flex-col items-center gap-2">
        {!open && (
          <span
            className="text-white text-xs font-semibold px-3 py-1 rounded-full shadow-md animate-bounce"
            style={{ background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))', whiteSpace: 'nowrap' }}
          >
            Health Assistant
          </span>
        )}
        <div className="relative">
          {!open && <span className="absolute inset-0 rounded-full animate-ping" style={{ background: 'rgba(16,185,129,0.4)' }} />}
          <button
            onClick={() => setOpen((v) => !v)}
            className="relative w-16 h-16 rounded-full text-white flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95"
            style={{ background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))', boxShadow: '0 8px 32px rgba(16,185,129,0.6)' }}
            aria-label="Open chat assistant"
          >
            {open ? <X size={26} /> : <MessageCircle size={26} />}
          </button>
        </div>
      </div>

      {/* Chat window */}
      {open && (
        <div
          className="fixed bottom-24 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-80 md:w-96 rounded-3xl overflow-hidden flex flex-col"
          style={{ height: 'min(520px, calc(100dvh - 12rem))', background: 'var(--bg-surface)', border: '1px solid rgba(16,185,129,0.2)', boxShadow: '0 24px 64px rgba(16,185,129,0.2)' }}
        >
          {/* Header */}
          <div className="px-4 py-3 flex items-center gap-2" style={{ background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))' }}>
            <div className="w-8 h-8 flex-shrink-0 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.2)' }}>
              <Sparkles size={15} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-bold text-sm truncate">Health Assistant</p>
              <p className="text-white/70 text-xs">Powered by AI</p>
            </div>
            <button
              onClick={() => { setTtsEnabled((v) => !v); window.speechSynthesis?.cancel(); }}
              className="flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center transition-all hover:bg-white/20"
              aria-label="Toggle text-to-speech"
            >
              {ttsEnabled ? <Volume2 size={16} className="text-white" /> : <VolumeX size={16} className="text-white/50" />}
            </button>
            <button
              onClick={() => setVoiceMode((v) => !v)}
              className="flex-shrink-0 px-2 py-1 rounded-xl text-xs font-semibold transition-all"
              style={{ background: voiceMode ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.2)', color: voiceMode ? 'var(--accent-2)' : 'white' }}
              aria-label="Toggle voice mode"
            >
              {voiceMode ? '🎙' : '⌨'}
            </button>
          </div>

          {/* Mode tabs */}
          <div className="flex border-b" style={{ borderColor: 'rgba(16,185,129,0.15)', background: 'var(--bg-main)' }}>
            <button
              onClick={() => switchMode('chat')}
              className="flex-1 py-2 text-xs font-semibold flex items-center justify-center gap-1 transition-all"
              style={{
                color: mode === 'chat' ? 'var(--accent-2)' : '#64748B',
                borderBottom: mode === 'chat' ? '2px solid var(--accent-1)' : '2px solid transparent',
              }}
            >
              <MessageCircle size={13} /> Chat
            </button>
            <button
              onClick={() => switchMode('symptom')}
              className="flex-1 py-2 text-xs font-semibold flex items-center justify-center gap-1 transition-all"
              style={{
                color: mode === 'symptom' ? 'var(--accent-2)' : '#64748B',
                borderBottom: mode === 'symptom' ? '2px solid var(--accent-1)' : '2px solid transparent',
              }}
            >
              <Stethoscope size={13} /> Symptom Check
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3" style={{ background: 'var(--bg-main)' }}>
            {mode === 'symptom' && messages.length === 1 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold" style={{ color: 'var(--accent-2)' }}>Try saying:</p>
                {[
                  'I feel tired and weak',
                  'My hair is falling out',
                  'I have weak bones and joint pain',
                  'I feel stressed and can\'t sleep',
                ].map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="w-full text-left text-xs px-3 py-2 rounded-xl flex items-center gap-2 transition-all hover:opacity-80"
                    style={{ background: 'white', border: '1px solid rgba(16,185,129,0.25)', color: '#CBD5E1' }}
                  >
                    <ChevronRight size={12} style={{ color: 'var(--accent-1)', flexShrink: 0 }} />
                    {s}
                  </button>
                ))}
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className="max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed"
                  style={msg.role === 'user'
                    ? { background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))', color: '#F8FAFC', borderBottomRightRadius: '6px' }
                    : { background: 'var(--bg-surface)', color: '#F8FAFC', borderBottomLeftRadius: '6px', border: '1px solid rgba(16,185,129,0.15)' }
                  }
                >
                  {msg.content}
                </div>

                {/* Product cards */}
                {msg.products && msg.products.length > 0 && (
                  <div className="mt-2 w-full space-y-2">
                    {msg.products.slice(0, 3).map((p) => (
                      <ProductCard key={p._id} product={p} />
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="px-4 py-2.5 rounded-2xl flex items-center gap-2"
                  style={{ background: 'var(--bg-surface)', border: '1px solid rgba(16,185,129,0.15)', borderBottomLeftRadius: '6px' }}>
                  <Loader2 size={14} className="animate-spin" style={{ color: 'var(--accent-1)' }} />
                  <span className="text-xs" style={{ color: 'var(--accent-2)' }}>
                    {mode === 'symptom' ? 'Analyzing symptoms...' : 'Thinking...'}
                  </span>
                </div>
              </div>
            )}
            {recordingState === 'recording' && (
              <div className="flex justify-center">
                <span className="text-xs px-3 py-1 rounded-full animate-pulse" style={{ background: '#fee2e2', color: '#ef4444' }}>
                  🎤 Listening...
                </span>
              </div>
            )}
            {recordingState === 'transcribing' && (
              <div className="flex justify-center">
                <span className="text-xs px-3 py-1 rounded-full animate-pulse" style={{ background: '#fef3c7', color: '#d97706' }}>
                  ✨ Transcribing...
                </span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="px-4 py-3 border-t bg-white" style={{ borderColor: 'rgba(16,185,129,0.15)' }}>
            <div className="flex gap-2 items-end">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder={
                  recordingState === 'recording'
                    ? 'Listening...'
                    : mode === 'symptom'
                    ? 'Describe your symptoms...'
                    : 'Ask about health products...'
                }
                rows={1}
                disabled={recordingState !== 'idle'}
                className="flex-1 resize-none rounded-2xl px-4 py-2.5 text-sm focus:outline-none disabled:opacity-60"
                style={{
                  border: '1.5px solid rgba(16,185,129,0.25)',
                  maxHeight: '80px',
                  color: '#F8FAFC',
                  background: 'var(--bg-main)',
                }}
                onFocus={(e) => { e.target.style.borderColor = 'var(--accent-1)'; e.target.style.boxShadow = '0 0 0 3px rgba(16,185,129,0.12)'; }}
                onBlur={(e) => { e.target.style.borderColor = 'rgba(16,185,129,0.25)'; e.target.style.boxShadow = 'none'; }}
              />
              <button
                onClick={toggleRecording}
                disabled={loading || recordingState === 'transcribing'}
                className="w-10 h-10 rounded-2xl flex items-center justify-center text-white transition-all hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
                style={{
                  background: recordingState === 'recording'
                    ? 'linear-gradient(135deg, #ef4444, #dc2626)'
                    : 'linear-gradient(135deg, var(--accent-1), var(--accent-2))',
                  boxShadow: recordingState === 'recording' ? '0 0 0 4px rgba(239,68,68,0.25)' : 'none',
                }}
                aria-label={recordingState === 'recording' ? 'Stop recording' : 'Start voice input'}
              >
                {recordingState === 'transcribing'
                  ? <Loader2 size={15} className="animate-spin" />
                  : recordingState === 'recording'
                  ? <MicOff size={15} />
                  : <Mic size={15} />}
              </button>
              <button
                onClick={() => send()}
                disabled={!input.trim() || loading || recordingState !== 'idle'}
                className="w-10 h-10 rounded-2xl flex items-center justify-center text-white transition-all hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))' }}
                aria-label="Send message"
              >
                <Send size={15} />
              </button>
            </div>
            <p className="text-center text-xs mt-1.5" style={{ color: '#64748B' }}>
              {voiceMode
                ? '🎙 Voice mode on — auto-listens after each reply'
                : mode === 'symptom'
                ? '🩺 Describe symptoms to get supplement suggestions'
                : 'Press 🎤 to speak or type your question'}
            </p>
          </div>
        </div>
      )}
    </>
  );
}

// ── Product Card Component ────────────────────────────────────────────────────
function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const handleClick = () => {
    router.push(`/products?highlight=${product._id}`);
  };
  return (
    <div
      className="flex gap-3 p-3 rounded-2xl cursor-pointer transition-all hover:shadow-md"
      style={{ background: 'var(--bg-surface)', border: '1px solid rgba(16,185,129,0.2)' }}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter') handleClick(); }}
      aria-label={`View ${product.name}`}
    >
      {product.image && (
        <img
          src={product.image}
          alt={product.name}
          className="w-14 h-14 rounded-xl object-cover flex-shrink-0"
        />
      )}
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold truncate" style={{ color: '#F8FAFC' }}>{product.name}</p>
        <p className="text-xs truncate" style={{ color: '#94A3B8' }}>{product.brand} · {product.category}</p>
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs font-bold" style={{ color: 'var(--accent-2)' }}>${product.price?.toFixed(2)}</span>
          {product.rating && (
            <span className="text-xs" style={{ color: '#f59e0b' }}>★ {product.rating}</span>
          )}
        </div>
      </div>
    </div>
  );
}
