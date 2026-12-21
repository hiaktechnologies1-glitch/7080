import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Mic,
  MicOff,
  Send,
  ShoppingBag,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BRAND, MOCK_MENU_ITEMS } from '../lib/mockData';
import type { MenuItem, MenuModifier } from '../types/menu';
import { formatNaira } from '../lib/payments';

type LangMode = 'auto' | 'en' | 'ha';
type OrderStage = 'idle' | 'awaiting_protein' | 'awaiting_payment' | 'awaiting_confirm';
type PaymentChoice = 'paystack' | 'flutterwave' | 'bank_transfer' | 'cash';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  lang: 'en' | 'ha';
}

interface DraftOrder {
  item?: MenuItem;
  quantity: number;
  modifiers: MenuModifier[];
  paymentMethod?: PaymentChoice;
}

export interface OrderSummaryPayload {
  item: MenuItem;
  quantity: number;
  modifiers: MenuModifier[];
  paymentMethod: PaymentChoice;
  total: number;
}

interface VoiceOrderAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  menuItems?: MenuItem[];
  onAddItemToCart?: (item: MenuItem, quantity: number, modifiers?: MenuModifier[]) => void;
  onConfirmOrderSummary?: (summary: OrderSummaryPayload) => void;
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
    'nama', 'kifi', 'kwai', 'kaza', 'canja', 'ee', 'a a', 'yarda',
  ];
  return hausaMarkers.some((word) => new RegExp(`\\b${word}\\b`, 'i').test(lower));
}

function extractQuantity(input: string): number {
  const lower = input.toLowerCase();
  if (/\b(biyu|two|2)\b/.test(lower)) return 2;
  if (/\b(uku|three|3)\b/.test(lower)) return 3;
  if (/\b(hudu|four|4)\b/.test(lower)) return 4;
  if (/\b(biyar|five|5)\b/.test(lower)) return 5;
  const numMatch = lower.match(/\b(\d+)\b/);
  return numMatch ? Math.max(1, Math.min(20, Number(numMatch[1]))) : 1;
}

function parsePaymentChoice(input: string): PaymentChoice | undefined {
  const lower = input.toLowerCase();
  if (/\b(paystack|card|kati)\b/.test(lower)) return 'paystack';
  if (/\b(flutterwave|flw)\b/.test(lower)) return 'flutterwave';
  if (/\b(transfer|bank|canja wuri|asusun)\b/.test(lower)) return 'bank_transfer';
  if (/\b(cash|tsabar|kudi hannu)\b/.test(lower)) return 'cash';
  return undefined;
}

function isAffirmative(input: string): boolean {
  return /\b(yes|yeah|yep|ok|okay|confirm|proceed|ee|i|na yarda|yi|kawo|add)\b/i.test(
    input.toLowerCase()
  );
}

function isNegative(input: string): boolean {
  return /\b(no|nope|none|nothing|skip|a'a|a a|ba komai|babu|cancel)\b/i.test(
    input.toLowerCase()
  );
}

function matchMenuItem(input: string, menu: MenuItem[]): MenuItem | undefined {
  const lower = input.toLowerCase();
  const direct = menu.find((item) => {
    const tokens = item.name
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 4);
    return tokens.some((token) => lower.includes(token));
  });
  if (direct) return direct;

  if (/\b(rice|shinkafa|jollof|fried)\b/.test(lower)) {
    return (
      menu.find((m) => /jollof|rice/i.test(m.name) && m.isAvailableToday) ||
      menu.find((m) => /jollof|rice/i.test(m.name))
    );
  }
  if (/\b(tuwo|miya|swallow)\b/.test(lower)) {
    return menu.find((m) => /tuwo|swallow/i.test(m.name));
  }
  if (/\b(bread|burodi|pie|meat pie|bakery)\b/.test(lower)) {
    return menu.find((m) => /bread|pie/i.test(m.name));
  }
  return undefined;
}

function matchModifiersFromMenu(input: string, item?: MenuItem): MenuModifier[] {
  if (!item?.modifiers?.length) return [];
  const lower = input.toLowerCase();
  const picked: MenuModifier[] = [];

  for (const mod of item.modifiers) {
    const modName = mod.name.toLowerCase();
    const matchesDirect = modName
      .split(/\s+/)
      .filter((w) => w.length >= 3)
      .some((w) => lower.includes(w));
    const matchesHausaAlias =
      (/\b(nama|beef|meat|kaza|chicken)\b/.test(lower) &&
        /chicken|beef|meat/i.test(modName)) ||
      (/\b(kifi|fish)\b/.test(lower) && /fish/i.test(modName)) ||
      (/\b(kwai|egg)\b/.test(lower) && /egg/i.test(modName)) ||
      (/\b(plantain|plantain|doya)\b/.test(lower) && /plantain/i.test(modName));

    if (matchesDirect || matchesHausaAlias) {
      picked.push(mod);
    }
  }
  return picked;
}

function formatPaymentLabel(method: PaymentChoice, lang: 'en' | 'ha'): string {
  const map: Record<PaymentChoice, { en: string; ha: string }> = {
    paystack: { en: 'Paystack (Card/Online)', ha: 'Paystack (Kati/Yanar gizo)' },
    flutterwave: { en: 'Flutterwave', ha: 'Flutterwave' },
    bank_transfer: { en: 'Bank Transfer', ha: 'Canja wuri (Bank Transfer)' },
    cash: { en: 'Cash at Counter', ha: 'Tsabar kudi a kantin' },
  };
  return map[method][lang];
}

export const VoiceOrderAssistant: React.FC<VoiceOrderAssistantProps> = ({
  isOpen,
  onClose,
  menuItems = MOCK_MENU_ITEMS,
  onAddItemToCart,
  onConfirmOrderSummary,
}) => {
  const [langMode, setLangMode] = useState<LangMode>('auto');
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [stage, setStage] = useState<OrderStage>('idle');
  const [draft, setDraft] = useState<DraftOrder>({ quantity: 1, modifiers: [] });
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'ai',
      lang: 'ha',
      text: `Sannu! Barka da zuwa ${BRAND.name}. Me kake son ci yau? (e.g., "Ina son Jollof rice" or "I want fried rice")`,
    },
  ]);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length) setAvailableVoices(voices);
    };
    syncVoices();
    window.speechSynthesis.addEventListener('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', syncVoices);
      recognitionRef.current?.stop();
      window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const draftTotal = useMemo(() => {
    if (!draft.item) return 0;
    const modSum = draft.modifiers.reduce((s, m) => s + m.price, 0);
    return (draft.item.price + modSum) * draft.quantity;
  }, [draft]);

  if (!isOpen) return null;

  const speak = (text: string, lang: 'en' | 'ha') => {
    if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    const cleanText = text
      .replace(/₦/g, 'Naira ')
      .replace(/[•*]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      const voices =
        availableVoices.length > 0 ? availableVoices : window.speechSynthesis.getVoices();

      const preferred =
        voices.find((v) => v.lang.toLowerCase().startsWith(lang === 'ha' ? 'ha' : 'en-ng')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));

      if (preferred) {
        utterance.voice = preferred;
        utterance.lang = preferred.lang;
      } else {
        utterance.lang = lang === 'ha' ? 'en-NG' : 'en-US';
      }

      utterance.rate = 0.96;
      utterance.pitch = 1;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      // Small delay avoids Chromium dropping speech right after cancel()
      window.setTimeout(() => {
        window.speechSynthesis.speak(utterance);
      }, 60);
    } catch {
      setIsSpeaking(false);
    }
  };

  const buildSummaryText = (orderDraft: DraftOrder, lang: 'en' | 'ha'): string => {
    if (!orderDraft.item) return '';
    const modSum = orderDraft.modifiers.reduce((s, m) => s + m.price, 0);
    const total = (orderDraft.item.price + modSum) * orderDraft.quantity;
    const extrasText =
      orderDraft.modifiers.length > 0
        ? orderDraft.modifiers.map((m) => m.name).join(', ')
        : lang === 'ha'
          ? 'Babu kari'
          : 'No extra protein';
    const paymentText = orderDraft.paymentMethod
      ? formatPaymentLabel(orderDraft.paymentMethod, lang)
      : lang === 'ha'
        ? 'Ba a zaba ba'
        : 'Not selected';

    if (lang === 'ha') {
      return `Ga takaitaccen odar ku: ${orderDraft.quantity}x ${orderDraft.item.name} • Kari: ${extrasText} • Biya: ${paymentText} • Jimilla: ${formatNaira(total)}. Ku ce "Ee" ko "Confirm" don na saka a kwando.`;
    }
    return `Order summary: ${orderDraft.quantity}x ${orderDraft.item.name} • Add-ons: ${extrasText} • Payment: ${paymentText} • Total: ${formatNaira(total)}. Say or tap "Confirm" to add to your cart.`;
  };

  const handleSend = async (rawText?: string) => {
    const query = (rawText ?? input).trim();
    if (!query) return;

    const resolvedLang: 'en' | 'ha' =
      langMode === 'auto' ? (detectHausa(query) ? 'ha' : 'en') : langMode;

    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-u`, sender: 'user', text: query, lang: resolvedLang },
    ]);
    if (!rawText) setInput('');

    let aiReply = '';
    let nextStage: OrderStage = stage;
    let nextDraft: DraftOrder = { ...draft };

    if (stage === 'idle') {
      const matched = matchMenuItem(query, menuItems);
      if (!matched) {
        aiReply =
          resolvedLang === 'ha'
            ? `Ina jinka. Wane abinci kake so? Misali: Jollof rice, Fried rice, Tuwo, ko Meat pie. Ko kira 09153284938.`
            : `I'd love to help build your order. Which meal would you like—for example, Jollof rice, Fried rice, Tuwo, or Meat pie?`;
      } else if (!matched.isAvailableToday || matched.stockRemaining <= 0) {
        const fallback = menuItems.find((m) => m.isAvailableToday && m.stockRemaining > 0);
        aiReply =
          resolvedLang === 'ha'
            ? `Yi hakuri, ${matched.name} ya kare yau. Za ka iya gwada ${fallback?.name ?? 'Smoky Party Jollof Rice'}.`
            : `Sorry, ${matched.name} is sold out today. Would you like ${fallback?.name ?? 'Smoky Party Jollof Rice'} instead?`;
      } else {
        const qty = extractQuantity(query);
        const inlineMods = matchModifiersFromMenu(query, matched);
        nextDraft = { item: matched, quantity: qty, modifiers: inlineMods };

        const modOptions = matched.modifiers ?? [];
        if (inlineMods.length === 0 && modOptions.length > 0) {
          const optionList = modOptions
            .map((m) => `${m.name} (+${formatNaira(m.price)})`)
            .join(', ');
          nextStage = 'awaiting_protein';
          aiReply =
            resolvedLang === 'ha'
              ? `Madalla, ${qty}x ${matched.name}. Kana son kari kamar ${optionList}, ko babu kari?`
              : `Great, ${qty}x ${matched.name}. Would you like any protein or extra—like ${optionList}—or no extra?`;
        } else {
          nextStage = 'awaiting_payment';
          aiReply =
            resolvedLang === 'ha'
              ? `Yaya za ka biya? Paystack, Flutterwave, Bank Transfer, ko Cash?`
              : `How would you like to pay—Paystack, Flutterwave, Bank Transfer, or Cash?`;
        }
      }
    } else if (stage === 'awaiting_protein') {
      const pickedMods = matchModifiersFromMenu(query, draft.item);
      if (pickedMods.length > 0) {
        nextDraft.modifiers = pickedMods;
      } else if (!isNegative(query) && !isAffirmative(query)) {
        // Keep conversational if user typed an unrecognized add-on
        const optionList = (draft.item?.modifiers ?? [])
          .map((m) => `${m.name} (+${formatNaira(m.price)})`)
          .join(', ');
        aiReply =
          resolvedLang === 'ha'
            ? `Akwai ${optionList} kadai yau. Za ka zabi daya ko "Babu kari"?`
            : `Today's available add-ons are ${optionList}. Pick one or say "No extra".`;
        setMessages((prev) => [
          ...prev,
          { id: `${Date.now()}-a`, sender: 'ai', text: aiReply, lang: resolvedLang },
        ]);
        speak(aiReply, resolvedLang);
        return;
      }

      nextStage = 'awaiting_payment';
      aiReply =
        resolvedLang === 'ha'
          ? `Na rubuta. Yaya za ka biya? Paystack, Flutterwave, Bank Transfer, ko Cash?`
          : `Got it. How would you like to pay—Paystack, Flutterwave, Bank Transfer, or Cash?`;
    } else if (stage === 'awaiting_payment') {
      const payment = parsePaymentChoice(query) ?? 'paystack';
      nextDraft.paymentMethod = payment;
      nextStage = 'awaiting_confirm';
      aiReply = buildSummaryText(nextDraft, resolvedLang);
    } else if (stage === 'awaiting_confirm') {
      if (isNegative(query)) {
        nextStage = 'idle';
        nextDraft = { quantity: 1, modifiers: [] };
        aiReply =
          resolvedLang === 'ha'
            ? `An soke odar. Wane abinci kake son farawa da shi?`
            : `Order cleared. Which meal would you like to start with?`;
      } else if (nextDraft.item) {
        onAddItemToCart?.(nextDraft.item, nextDraft.quantity, nextDraft.modifiers);
        onConfirmOrderSummary?.({
          item: nextDraft.item,
          quantity: nextDraft.quantity,
          modifiers: nextDraft.modifiers,
          paymentMethod: nextDraft.paymentMethod ?? 'paystack',
          total:
            (nextDraft.item.price +
              nextDraft.modifiers.reduce((s, m) => s + m.price, 0)) *
            nextDraft.quantity,
        });

        const total =
          (nextDraft.item.price +
            nextDraft.modifiers.reduce((s, m) => s + m.price, 0)) *
          nextDraft.quantity;

        aiReply =
          resolvedLang === 'ha'
            ? `An saka ${nextDraft.quantity}x ${nextDraft.item.name} (${formatNaira(total)}) a kwando. Za ka iya karasa biya a Checkout.`
            : `Added ${nextDraft.quantity}x ${nextDraft.item.name} (${formatNaira(total)}) to your cart. Ready whenever you head to Checkout.`;

        nextStage = 'idle';
        nextDraft = { quantity: 1, modifiers: [] };
      }
    }

    setStage(nextStage);
    setDraft(nextDraft);
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-a`, sender: 'ai', text: aiReply, lang: resolvedLang },
    ]);
    speak(aiReply, resolvedLang);
  };

  const toggleMic = () => {
    // Unlock browser TTS inside user click
    if (voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      const msg =
        langMode === 'ha'
          ? 'Na’urar magana ba ta goyon bayan wannan burauza; rubuta odar ka a kasa.'
          : 'Microphone recognition is not supported here; please type your order below.';
      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}-err`, sender: 'ai', lang: 'en', text: msg },
      ]);
      speak(msg, langMode === 'ha' ? 'ha' : 'en');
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

  const handleQuickConfirm = () => {
    void handleSend('Confirm order');
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 w-[375px] max-w-[92vw] overflow-hidden rounded-3xl border border-amber-900/15 bg-[#FFFDF9] shadow-2xl dark:border-white/15 dark:bg-[#242C30]">
      {/* Warm Crimson/Gold Header */}
      <div className="flex items-center justify-between bg-gradient-to-r from-[#A61C28] to-[#87141E] px-4 py-3 text-white">
        <div>
          <p className="text-sm font-extrabold tracking-tight">7080 Voice AI</p>
          <p className="text-[11px] font-medium text-[#F2B705]">
            {isSpeaking ? 'Speaking...' : 'Hausa & English • 09153284938'}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <select
            aria-label="Language mode"
            value={langMode}
            onChange={(e) => setLangMode(e.target.value as LangMode)}
            className="rounded-lg bg-white/15 px-2 py-1 text-xs font-semibold text-white outline-none"
          >
            <option value="auto" className="text-[#1E2528]">Auto</option>
            <option value="ha" className="text-[#1E2528]">Hausa</option>
            <option value="en" className="text-[#1E2528]">English</option>
          </select>
          <button
            type="button"
            onClick={() => {
              const next = !voiceEnabled;
              setVoiceEnabled(next);
              if (next) {
                const lastAi = [...messages].reverse().find((m) => m.sender === 'ai');
                if (lastAi) speak(lastAi.text, lastAi.lang);
              } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel();
                setIsSpeaking(false);
              }
            }}
            className="rounded-lg p-1.5 hover:bg-white/15"
            title={voiceEnabled ? 'Mute AI voice' : 'Enable & replay AI voice'}
          >
            {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-white/15"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Live Order Draft Strip */}
      {draft.item && (
        <div className="flex items-center justify-between border-b border-amber-900/10 bg-[#FAF6EE] px-4 py-2 text-[11px] dark:border-white/10 dark:bg-[#1B2124]">
          <span className="flex items-center gap-1.5 font-bold text-[#1E2528] dark:text-[#F8F5EE]">
            <ShoppingBag className="h-3.5 w-3.5 text-[#A61C28] dark:text-[#F2B705]" />
            {draft.quantity}x {draft.item.name}
            {draft.modifiers.length > 0 &&
              ` + ${draft.modifiers.map((m) => m.name).join(', ')}`}
          </span>
          <span className="font-extrabold text-[#A61C28] dark:text-[#F2B705]">
            {formatNaira(draftTotal)}
          </span>
        </div>
      )}

      {/* Conversation */}
      <div className="max-h-72 space-y-2.5 overflow-y-auto p-3.5 text-sm">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`rounded-2xl px-3.5 py-2.5 leading-relaxed ${
              m.sender === 'ai'
                ? 'border border-amber-900/10 bg-[#FAF6EE] text-[#1E2528] dark:border-white/10 dark:bg-[#1B2124] dark:text-[#F8F5EE]'
                : 'ml-auto max-w-[85%] bg-[#A61C28] text-white shadow-sm'
            }`}
          >
            {m.text}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Summary Confirmation Bar */}
      {stage === 'awaiting_confirm' && draft.item && (
        <div className="flex items-center justify-between gap-2 border-t border-amber-900/10 bg-[#FFF4DF] px-3.5 py-2 dark:border-white/10 dark:bg-[#1B2124]">
          <span className="text-[11px] font-bold text-[#1E2528] dark:text-[#F8F5EE]">
            Ready to add {formatNaira(draftTotal)}?
          </span>
          <button
            type="button"
            onClick={handleQuickConfirm}
            className="inline-flex items-center gap-1 rounded-xl bg-[#A61C28] px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-[#F2B705] hover:text-[#1E2528]"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Confirm &amp; Add
          </button>
        </div>
      )}

      {/* Input Row */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="flex items-center gap-2 border-t border-amber-900/10 bg-[#FFFDF9] p-2.5 dark:border-white/10 dark:bg-[#242C30]"
      >
        <button
          type="button"
          onClick={toggleMic}
          className={`rounded-xl p-2.5 transition ${
            isListening
              ? 'bg-[#A61C28] text-white'
              : 'bg-[#FAF6EE] text-[#1E2528] hover:bg-[#F2B705]/25 dark:bg-[#1B2124] dark:text-[#F8F5EE]'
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
          className="flex-1 rounded-xl border border-amber-900/15 bg-white px-3 py-2 text-sm text-[#1E2528] outline-none focus:border-[#F2B705] dark:border-white/15 dark:bg-[#14191C] dark:text-[#F8F5EE]"
        />
        <button
          type="submit"
          className="rounded-xl bg-[#F2B705] p-2.5 text-[#1E2528] transition hover:brightness-95"
          aria-label="Send"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
};
