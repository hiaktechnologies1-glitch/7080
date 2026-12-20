import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX, X } from 'lucide-react';
import { BRAND, MOCK_MENU_ITEMS } from '../lib/mockData';
import type { MenuItem } from '../types/menu';

type LangMode = 'auto' | 'en' | 'ha';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  lang: 'en' | 'ha';
}

interface VoiceOrderAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  menuItems?: MenuItem[];
  onAddItemToCart?: (item: MenuItem, quantity: number) => void;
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

function detectHausa(input: string): boolean {
  const lower = input.toLowerCase();
  const hausaMarkers = [
    'ina', 'sannu', 'nawa', 'akwai', 'naira', 'kudi', 'biya', 'kawo', 'ci',
    'abinci', 'shinkafa', 'tuwo', 'miya', 'don', 'allah', 'yau', 'gobe', 'na gode',
  ];
  return hausaMarkers.some((word) => new RegExp(`\\b${word}\\b`, 'i').test(lower));
}

function formatNairaHausa(amount: number): string {
  if (amount === 2500) return 'dubu biyu da dari biyar';
  if (amount === 2800) return 'dubu biyu da dari takwas';
  if (amount === 2200) return 'dubu biyu da dari biyu';
  if (amount === 800) return 'dari takwas';
  if (amount === 1500) return 'dubu daya da dari biyar';
  if (amount === 3500) return 'dubu uku da dari biyar';
  if (amount === 700) return 'dari bakwai';
  return `Naira ${amount.toLocaleString()}`;
}

async function generateAssistantReply(
  prompt: string,
  langMode: LangMode,
  menu: MenuItem[]
): Promise<{ text: string; lang: 'en' | 'ha'; matchedItem?: MenuItem }> {
  const resolvedLang: 'en' | 'ha' =
    langMode === 'auto' ? (detectHausa(prompt) ? 'ha' : 'en') : langMode;

  const lower = prompt.toLowerCase();
  const matchedItem = menu.find((item) =>
    item.name
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 4)
      .some((token) => lower.includes(token))
  );

  // Optional TokenAI endpoint hook (configure VITE_TOKEN_AI_URL in Vercel if used)
  const tokenAiUrl = import.meta.env.VITE_TOKEN_AI_URL as string | undefined;
  if (tokenAiUrl) {
    try {
      const res = await fetch(tokenAiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: resolvedLang,
          prompt,
          brand: BRAND.name,
          contact: '09153284938',
          menu: menu.map((m) => ({
            id: m.id,
            name: m.name,
            price: m.price,
            available: m.isAvailableToday,
            stock: m.stockRemaining,
          })),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.reply) {
          return { text: String(data.reply), lang: resolvedLang, matchedItem };
        }
      }
    } catch {
      // Fall back to grounded local response below
    }
  }

  if (matchedItem) {
    if (!matchedItem.isAvailableToday || matchedItem.stockRemaining <= 0) {
      return {
        lang: resolvedLang,
        matchedItem,
        text:
          resolvedLang === 'ha'
            ? `Yi hakuri, ${matchedItem.name} ya kare yau. Za ka iya gwada Smoky Party Jollof Rice ko Fresh Meat Pie.`
            : `Sorry, ${matchedItem.name} is sold out today. You can try Smoky Party Jollof Rice or Fresh Meat Pie.`,
      };
    }

    return {
      lang: resolvedLang,
      matchedItem,
      text:
        resolvedLang === 'ha'
          ? `Akwai ${matchedItem.name} yau (${matchedItem.stockRemaining} ya rage), farashinsa ${formatNairaHausa(matchedItem.price)}. Ana biyan kudi kafin a aika da odar isarwa.`
          : `${matchedItem.name} is available today (${matchedItem.stockRemaining} left) at ₦${matchedItem.price.toLocaleString()}. Prepaid dispatch applies to online delivery.`,
    };
  }

  return {
    lang: resolvedLang,
    text:
      resolvedLang === 'ha'
        ? `Sannu! Ni mataimakin ${BRAND.name}. Ina da Jollof, Fried Rice, Tuwo, da Meat Pie. Idan kana bukatar taimako, kira 09153284938.`
        : `Hello! I am the ${BRAND.name} assistant. Ask me about today's menu, prices, or prepaid delivery, or call 09153284938.`,
  };
}

export const VoiceOrderAssistant: React.FC<VoiceOrderAssistantProps> = ({
  isOpen,
  onClose,
  menuItems = MOCK_MENU_ITEMS,
  onAddItemToCart,
}) => {
  const [langMode, setLangMode] = useState<LangMode>('auto');
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'ai',
      lang: 'ha',
      text: `Sannu! Barka da zuwa ${BRAND.name} ("${BRAND.tagline}"). Za ka iya magana da Hausa ko Turanci.`,
    },
  ]);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (!isOpen) return null;

  const speak = (text: string, lang: 'en' | 'ha') => {
    if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const targetCode = lang === 'ha' ? 'ha' : 'en-NG';
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith(targetCode)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(lang === 'ha' ? 'en' : 'en'));
    if (matchedVoice) utterance.voice = matchedVoice;
    utterance.lang = lang === 'ha' ? 'ha-NG' : 'en-NG';
    utterance.rate = 0.98;
    window.speechSynthesis.speak(utterance);
  };

  const handleSend = async (rawText?: string) => {
    const query = (rawText ?? input).trim();
    if (!query) return;

    const userLang: 'en' | 'ha' = langMode === 'auto' ? (detectHausa(query) ? 'ha' : 'en') : langMode;
    setMessages((prev) => [...prev, { id: `${Date.now()}-u`, sender: 'user', text: query, lang: userLang }]);
    if (!rawText) setInput('');

    const reply = await generateAssistantReply(query, langMode, menuItems);
    setMessages((prev) => [...prev, { id: `${Date.now()}-a`, sender: 'ai', text: reply.text, lang: reply.lang }]);
    speak(reply.text, reply.lang);

    if (reply.matchedItem && reply.matchedItem.isAvailableToday && onAddItemToCart) {
      if (/\b(add|order|kawo|sayi|biyu|two)\b/i.test(query)) {
        const qty = /\b(biyu|two|2)\b/i.test(query) ? 2 : 1;
        onAddItemToCart(reply.matchedItem, qty);
      }
    }
  };

  const toggleMic = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-err`,
          sender: 'ai',
          lang: 'en',
          text: 'Microphone speech recognition is not supported in this browser; please type your order above.',
        },
      ]);
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = langMode === 'en' ? 'en-NG' : 'ha-NG';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      setIsListening(false);
      if (transcript) void handleSend(transcript);
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);

    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 w-[360px] max-w-[92vw] rounded-2xl border border-neutral-200 bg-white shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between bg-[#1E2528] px-4 py-3 text-white">
        <div>
          <p className="text-sm font-semibold">7080 Voice AI</p>
          <p className="text-[11px] text-[#F2B705]">Hausa & English • 09153284938</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Language mode"
            value={langMode}
            onChange={(e) => setLangMode(e.target.value as LangMode)}
            className="rounded bg-white/10 px-2 py-1 text-xs text-white outline-none"
          >
            <option value="auto" className="text-black">Auto</option>
            <option value="ha" className="text-black">Hausa</option>
            <option value="en" className="text-black">English</option>
          </select>
          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            className="rounded p-1.5 hover:bg-white/10"
            title={voiceEnabled ? 'Mute AI voice' : 'Enable AI voice'}
          >
            {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button type="button" onClick={onClose} className="rounded p-1.5 hover:bg-white/10" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="max-h-72 space-y-2.5 overflow-y-auto p-3.5 text-sm">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`rounded-xl px-3 py-2 ${
              m.sender === 'ai'
                ? 'bg-neutral-100 text-neutral-900'
                : 'ml-auto max-w-[85%] bg-[#A61C28] text-white'
            }`}
          >
            {m.text}
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="flex items-center gap-2 border-t border-neutral-200 p-2.5"
      >
        <button
          type="button"
          onClick={toggleMic}
          className={`rounded-xl p-2.5 ${
            isListening ? 'bg-[#A61C28] text-white' : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
          }`}
          title={isListening ? 'Stop listening' : 'Speak in Hausa or English'}
        >
          {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Say or type: Ina son Jollof..."
          className="flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-[#1E2528]"
        />
        <button
          type="submit"
          className="rounded-xl bg-[#F2B705] p-2.5 text-[#1E2528] hover:brightness-95"
          aria-label="Send"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
};
