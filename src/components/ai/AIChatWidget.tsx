import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, X, Send, Sparkles, PlusCircle, Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { MenuItem, MenuModifier } from '../../types/menu';
import { formatNaira } from '../../lib/payments';

type LangMode = 'auto' | 'en' | 'ha';

interface AIChatWidgetProps {
  menuItems: MenuItem[];
  onAddToCart: (item: MenuItem, quantity: number, modifiers: MenuModifier[]) => void;
}

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  lang: 'en' | 'ha';
  suggestions?: MenuItem[];
}

declare global {
  interface Window {
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    SpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const HAUSA_MARKERS = [
  'ina', 'sannu', 'nawa', 'akwai', 'naira', 'kudi', 'biya', 'kawo', 'ci',
  'abinci', 'shinkafa', 'tuwo', 'miya', 'don', 'allah', 'yau', 'gobe', 'na gode', 'dan',
];

function detectHausa(input: string): boolean {
  const lower = input.toLowerCase();
  return HAUSA_MARKERS.some((word) => new RegExp(`\\b${word}\\b`, 'i').test(lower));
}

function formatNairaHausa(amount: number): string {
  const map: Record<number, string> = {
    700: 'dari bakwai',
    800: 'dari takwas',
    1500: 'dubu daya da dari biyar',
    2200: 'dubu biyu da dari biyu',
    2500: 'dubu biyu da dari biyar',
    2800: 'dubu biyu da dari takwas',
    3500: 'dubu uku da dari biyar',
  };
  return map[amount] ?? `Naira ${amount.toLocaleString()}`;
}

export const AIChatWidget: React.FC<AIChatWidgetProps> = ({
  menuItems,
  onAddToCart,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [langMode, setLangMode] = useState<LangMode>('auto');
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      lang: 'ha',
      text: "Sannu! Ni mataimakin 7080 Foods & Bakery. Fadi abin da kake so ko kasafinka (misali ₦3,000) da Hausa ko Turanci.",
    },
  ]);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const availableToday = menuItems.filter(
    (item) => item.isAvailableToday && (item.stockRemaining === null || item.stockRemaining > 0)
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      recognitionRef.current?.stop();
      audioRef.current?.pause();
      window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const stopAudio = () => {
    audioRef.current?.pause();
    audioRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const speak = (text: string, lang: 'en' | 'ha', audioUrl?: string) => {
    if (!voiceEnabled) return;
    stopAudio();

    if (audioUrl) {
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      setIsSpeaking(true);
      audio.onended = () => setIsSpeaking(false);
      audio.onerror = () => setIsSpeaking(false);
      void audio.play().catch(() => setIsSpeaking(false));
      return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = voicesRef.current.length ? voicesRef.current : window.speechSynthesis.getVoices();
    const targetCode = lang === 'ha' ? 'ha' : 'en-NG';
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith(targetCode)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (matchedVoice) utterance.voice = matchedVoice;
    utterance.lang = lang === 'ha' ? 'ha-NG' : 'en-NG';
    utterance.rate = 0.96;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const buildLocalReply = (query: string, lang: 'en' | 'ha'): { text: string; suggestions: MenuItem[] } => {
    const q = query.toLowerCase();
    const budgetMatch = q.replace(/,/g, '').match(/\b(\d{3,6})\b/);
    const budget = budgetMatch ? Number(budgetMatch[1]) : null;

    let matches = availableToday.filter((item) => {
      const words = q.split(/\s+/).filter((w) => w.length > 2);
      const textMatch = words.some(
        (w) =>
          item.name.toLowerCase().includes(w) ||
          item.category.toLowerCase().includes(w) ||
          item.description.toLowerCase().includes(w)
      );
      const budgetOk = budget ? item.price <= budget : true;
      return textMatch && budgetOk;
    });

    if (matches.length === 0 && budget) {
      matches = availableToday.filter((item) => item.price <= budget).slice(0, 3);
    }

    if (matches.length === 0) {
      const fallback = availableToday.slice(0, 3);
      return {
        suggestions: fallback,
        text:
          lang === 'ha'
            ? 'Ga wasu abubuwa masu zafi da ke akwai yau. Danna Add don sawa a kwando:'
            : "Here are some fresh meals currently available today. Tap 'Add' to place them in your cart:",
      };
    }

    const topMatches = matches.slice(0, 3);
    return {
      suggestions: topMatches,
      text: budget
        ? lang === 'ha'
          ? `A karkashin ${formatNairaHausa(budget)}, wadannan abubuwa na nan yau:`
          : `Within ${formatNaira(budget)}, these items are available today:`
        : lang === 'ha'
          ? 'Wadannan abubuwa na nan yau kuma a shirye suke:'
          : 'These items are available today and ready for your order:',
    };
  };

  const submitQuery = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    const resolvedLang: 'en' | 'ha' =
      langMode === 'auto' ? (detectHausa(trimmed) ? 'ha' : 'en') : langMode;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      lang: resolvedLang,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    const local = buildLocalReply(trimmed, resolvedLang);
    let replyText = local.text;
    let audioUrl: string | undefined;

    const tokenAiUrl = import.meta.env.VITE_TOKEN_AI_URL as string | undefined;
    if (tokenAiUrl) {
      try {
        const res = await fetch(tokenAiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: resolvedLang,
            prompt: trimmed,
            brand: '7080 Foods & Bakery',
            contact: '09153284938',
            menu: availableToday.map((m) => ({
              id: m.id,
              name: m.name,
              price: m.price,
              stock: m.stockRemaining,
            })),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.reply) replyText = String(data.reply);
          if (typeof data?.audioUrl === 'string') audioUrl = data.audioUrl;
          else if (typeof data?.audioBase64 === 'string') {
            audioUrl = `data:audio/mpeg;base64,${data.audioBase64}`;
          }
        }
      } catch {
        // Keep grounded local reply
      }
    }

    const aiMsg: ChatMessage = {
      id: `ai-${Date.now()}`,
      sender: 'ai',
      text: replyText,
      lang: resolvedLang,
      suggestions: local.suggestions,
    };

    setMessages((prev) => [...prev, aiMsg]);
    speak(replyText, resolvedLang, audioUrl);

    if (local.suggestions[0] && /\b(add|order|kawo|sayi|biyu|two)\b/i.test(trimmed)) {
      const qty = /\b(biyu|two|2)\b/i.test(trimmed) ? 2 : 1;
      onAddToCart(local.suggestions[0], qty, []);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    void submitQuery(input);
  };

  const toggleMic = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'ai',
          lang: 'en',
          text: 'Voice input is not supported in this browser; please type your request below.',
        },
      ]);
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    stopAudio();
    const rec = new SpeechRec();
    rec.lang = langMode === 'en' ? 'en-NG' : 'ha-NG';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      setIsListening(false);
      if (transcript) void submitQuery(transcript);
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);

    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#F2B705] px-4 py-3 text-sm font-extrabold text-[#1E2528] shadow-xl transition hover:-translate-y-0.5 hover:bg-[#A61C28] hover:text-white"
        >
          <Sparkles className="h-4 w-4" />
          Order with AI
        </button>
      ) : (
        <div className="flex h-[480px] w-[340px] flex-col overflow-hidden rounded-2xl border border-amber-900/15 bg-[#FFFDF9] shadow-2xl dark:border-white/15 dark:bg-[#1C2226] sm:w-[375px]">
          <div className="flex items-center justify-between bg-[#1E2528] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-[#F2B705]" />
              <div>
                <p className="text-xs font-extrabold">
                  7080 AI Order Assistant {isSpeaking ? '• Speaking' : ''}
                </p>
                <p className="text-[10px] text-amber-200">
                  {availableToday.length} items • 09153284938
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <select
                aria-label="Language mode"
                value={langMode}
                onChange={(e) => setLangMode(e.target.value as LangMode)}
                className="rounded bg-white/10 px-1.5 py-1 text-[11px] text-white outline-none"
              >
                <option value="auto" className="text-black">Auto</option>
                <option value="ha" className="text-black">Hausa</option>
                <option value="en" className="text-black">EN</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (voiceEnabled) stopAudio();
                  setVoiceEnabled((v) => !v);
                }}
                className="rounded p-1 text-gray-300 hover:bg-white/10"
                aria-label={voiceEnabled ? 'Mute AI voice' : 'Unmute AI voice'}
              >
                {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAudio();
                  setIsOpen(false);
                }}
                className="rounded p-1 text-gray-300 hover:bg-white/10"
                aria-label="Close AI Chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAF6EE] p-3 dark:bg-[#14191C]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-[#A61C28] text-white'
                      : 'border border-amber-900/10 bg-[#FFFDF9] text-[#1E2528] dark:border-white/10 dark:bg-[#242C30] dark:text-[#F8F5EE]'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="mt-2 w-full space-y-1.5">
                    {msg.suggestions.map((item) => (
                      <div
                        key={item.id}
                        className="card-hover flex items-center justify-between rounded-xl border border-amber-900/10 bg-[#FFFDF9] px-3 py-2 dark:border-white/10 dark:bg-[#242C30]"
                      >
                        <div className="pr-2">
                          <p className="text-xs font-bold text-[#1E2528] dark:text-[#F8F5EE]">
                            {item.name}
                          </p>
                          <p className="text-[11px] font-semibold text-[#A61C28] dark:text-[#F2B705]">
                            {formatNaira(item.price)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAddToCart(item, 1, [])}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#A61C28] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#F2B705] hover:text-[#1E2528]"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Add
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSend}
            className="flex items-center gap-1.5 border-t border-amber-900/10 bg-[#FFFDF9] p-2.5 dark:border-white/10 dark:bg-[#1C2226]"
          >
            <button
              type="button"
              onClick={toggleMic}
              className={`rounded-xl p-2 transition ${
                isListening
                  ? 'bg-[#A61C28] text-white'
                  : 'bg-amber-100 text-[#1E2528] hover:bg-[#F2B705]/40 dark:bg-[#242C30] dark:text-[#F8F5EE]'
              }`}
              aria-label={isListening ? 'Stop listening' : 'Start voice input'}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Ina son Jollof ko ₦3000..."
              className="flex-1 rounded-xl border border-amber-900/15 bg-white px-3 py-2 text-xs text-[#1E2528] outline-none focus:border-[#F2B705] dark:border-white/15 dark:bg-[#14191C] dark:text-[#F8F5EE]"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#A61C28] p-2 text-white transition hover:bg-[#F2B705] hover:text-[#1E2528]"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
