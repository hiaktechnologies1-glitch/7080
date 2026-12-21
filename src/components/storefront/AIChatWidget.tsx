import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Mic,
  MicOff,
  PlusCircle,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { MenuItem, MenuModifier } from '../../types/menu';
import { formatNaira } from '../../lib/payments';

type LangMode = 'auto' | 'en' | 'ha';
type OrderStage = 'idle' | 'awaiting_protein' | 'awaiting_payment' | 'awaiting_confirm';
type PaymentChoice = 'paystack' | 'flutterwave' | 'bank_transfer' | 'cash';

interface AIChatWidgetProps {
  menuItems: MenuItem[];
  onAddToCart: (item: MenuItem, quantity: number, modifiers: MenuModifier[]) => void;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  lang: 'en' | 'ha';
  suggestions?: MenuItem[];
}

interface DraftOrder {
  item?: MenuItem;
  quantity: number;
  modifiers: MenuModifier[];
  paymentMethod?: PaymentChoice;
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
  'abinci', 'shinkafa', 'tuwo', 'miya', 'don', 'allah', 'yau', 'gobe', 'na gode',
  'dan', 'nama', 'kifi', 'kwai', 'kaza', 'ee', 'a a',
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

function extractQuantity(input: string): number {
  const lower = input.toLowerCase();
  if (/\b(biyu|two|2)\b/.test(lower)) return 2;
  if (/\b(uku|three|3)\b/.test(lower)) return 3;
  if (/\b(hudu|four|4)\b/.test(lower)) return 4;
  if (/\b(biyar|five|5)\b/.test(lower)) return 5;
  const match = lower.match(/\b(\d+)\b/);
  return match ? Math.max(1, Math.min(20, Number(match[1]))) : 1;
}

function parsePaymentChoice(input: string): PaymentChoice | undefined {
  const lower = input.toLowerCase();
  if (/\b(paystack|card|kati)\b/.test(lower)) return 'paystack';
  if (/\b(flutterwave|flw)\b/.test(lower)) return 'flutterwave';
  if (/\b(transfer|bank|canja wuri|asusun)\b/.test(lower)) return 'bank_transfer';
  if (/\b(cash|tsabar|kudi hannu)\b/.test(lower)) return 'cash';
  return undefined;
}

function isNegative(input: string): boolean {
  return /\b(no|nope|none|nothing|skip|a'a|a a|ba komai|babu|cancel)\b/i.test(input.toLowerCase());
}

function isAffirmative(input: string): boolean {
  return /\b(yes|yeah|yep|ok|okay|confirm|proceed|ee|na yarda|yi|kawo|add)\b/i.test(
    input.toLowerCase()
  );
}

function matchModifiersFromMenu(input: string, item?: MenuItem): MenuModifier[] {
  if (!item?.modifiers?.length) return [];
  const lower = input.toLowerCase();
  const picked: MenuModifier[] = [];

  for (const mod of item.modifiers) {
    const modName = mod.name.toLowerCase();
    const direct = modName
      .split(/\s+/)
      .filter((w) => w.length >= 3)
      .some((w) => lower.includes(w));
    const alias =
      (/\b(nama|beef|meat|kaza|chicken)\b/.test(lower) && /chicken|beef|meat/i.test(modName)) ||
      (/\b(kifi|fish)\b/.test(lower) && /fish/i.test(modName)) ||
      (/\b(kwai|egg)\b/.test(lower) && /egg/i.test(modName)) ||
      (/\b(plantain|doya)\b/.test(lower) && /plantain/i.test(modName));

    if (direct || alias) picked.push(mod);
  }
  return picked;
}

function formatPaymentLabel(method: PaymentChoice, lang: 'en' | 'ha'): string {
  const map: Record<PaymentChoice, { en: string; ha: string }> = {
    paystack: { en: 'Paystack', ha: 'Paystack' },
    flutterwave: { en: 'Flutterwave', ha: 'Flutterwave' },
    bank_transfer: { en: 'Bank Transfer', ha: 'Canja wuri (Bank Transfer)' },
    cash: { en: 'Cash', ha: 'Tsabar kudi' },
  };
  return map[method][lang];
}

export const AIChatWidget: React.FC<AIChatWidgetProps> = ({
  menuItems,
  onAddToCart,
  isOpen: controlledOpen,
  onOpenChange,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => {
    if (onOpenChange) onOpenChange(next);
    else setInternalOpen(next);
  };

  const [langMode, setLangMode] = useState<LangMode>('auto');
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [stage, setStage] = useState<OrderStage>('idle');
  const [draft, setDraft] = useState<DraftOrder>({ quantity: 1, modifiers: [] });
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      lang: 'ha',
      text: 'Sannu! Ni mataimakin 7080 Foods & Bakery. Fadi abin da kake so (misali Jollof rice ko kasafin ₦3,000) da Hausa ko Turanci.',
    },
  ]);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const availableToday = useMemo(
    () =>
      menuItems.filter(
        (item) =>
          item.isAvailableToday && (item.stockRemaining === null || item.stockRemaining > 0)
      ),
    [menuItems]
  );

  const draftTotal = useMemo(() => {
    if (!draft.item) return 0;
    const modSum = draft.modifiers.reduce((s, m) => s + m.price, 0);
    return (draft.item.price + modSum) * draft.quantity;
  }, [draft]);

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

    const spokenText = text.replace(/₦/g, 'Naira ').replace(/[•*]/g, ' ').trim();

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
    window.speechSynthesis.resume();
    const utterance = new SpeechSynthesisUtterance(spokenText);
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
    window.setTimeout(() => {
      window.speechSynthesis.speak(utterance);
    }, 50);
  };

  const findMatches = (query: string): { matches: MenuItem[]; budget: number | null } => {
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

    return { matches: matches.slice(0, 3), budget };
  };

  const buildSummaryText = (orderDraft: DraftOrder, lang: 'en' | 'ha'): string => {
    if (!orderDraft.item) return '';
    const modSum = orderDraft.modifiers.reduce((s, m) => s + m.price, 0);
    const total = (orderDraft.item.price + modSum) * orderDraft.quantity;
    const extras =
      orderDraft.modifiers.length > 0
        ? orderDraft.modifiers.map((m) => m.name).join(', ')
        : lang === 'ha'
          ? 'Babu kari'
          : 'No extra protein';
    const payment = orderDraft.paymentMethod
      ? formatPaymentLabel(orderDraft.paymentMethod, lang)
      : 'Paystack';

    if (lang === 'ha') {
      return `Takaitaccen oda: ${orderDraft.quantity}x ${orderDraft.item.name} • Kari: ${extras} • Biya: ${payment} • Jimilla: ${formatNaira(total)}. Ku danna Confirm & Add.`;
    }
    return `Order summary: ${orderDraft.quantity}x ${orderDraft.item.name} • Add-ons: ${extras} • Payment: ${payment} • Total: ${formatNaira(total)}. Tap Confirm & Add to place in your cart.`;
  };

  const selectItemForDraft = (item: MenuItem, lang: 'en' | 'ha', qty = 1) => {
    const mods = item.modifiers ?? [];
    setDraft({ item, quantity: qty, modifiers: [] });
    if (mods.length > 0) {
      setStage('awaiting_protein');
      const optionList = mods.map((m) => `${m.name} (+${formatNaira(m.price)})`).join(', ');
      const reply =
        lang === 'ha'
          ? `Madalla, ${qty}x ${item.name}. Kana son kari kamar ${optionList}, ko babu kari?`
          : `Great, ${qty}x ${item.name}. Would you like any protein or add-on—like ${optionList}—or no extra?`;
      setMessages((prev) => [
        ...prev,
        { id: `ai-${Date.now()}`, sender: 'ai', text: reply, lang },
      ]);
      speak(reply, lang);
    } else {
      setStage('awaiting_payment');
      const reply =
        lang === 'ha'
          ? `Yaya za ka biya? Paystack, Flutterwave, Bank Transfer, ko Cash?`
          : `How would you like to pay—Paystack, Flutterwave, Bank Transfer, or Cash?`;
      setMessages((prev) => [
        ...prev,
        { id: `ai-${Date.now()}`, sender: 'ai', text: reply, lang },
      ]);
      speak(reply, lang);
    }
  };

  const submitQuery = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    const resolvedLang: 'en' | 'ha' =
      langMode === 'auto' ? (detectHausa(trimmed) ? 'ha' : 'en') : langMode;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: trimmed, lang: resolvedLang },
    ]);
    setInput('');

    let replyText = '';
    let suggestions: MenuItem[] | undefined;
    let nextStage = stage;
    let nextDraft: DraftOrder = { ...draft };

    if (stage === 'idle') {
      const { matches, budget } = findMatches(trimmed);
      if (matches.length === 0) {
        suggestions = availableToday.slice(0, 3);
        replyText =
          resolvedLang === 'ha'
            ? 'Ga abubuwan da ke akwai yau. Zabi daya ko fadi sunan abincin:'
            : 'Here are fresh items available today. Pick one or tell me what you want:';
      } else if (matches.length === 1 && !budget) {
        const picked = matches[0];
        const qty = extractQuantity(trimmed);
        const inlineMods = matchModifiersFromMenu(trimmed, picked);
        nextDraft = { item: picked, quantity: qty, modifiers: inlineMods };

        if (inlineMods.length === 0 && picked.modifiers?.length) {
          const opts = picked.modifiers.map((m) => `${m.name} (+${formatNaira(m.price)})`).join(', ');
          nextStage = 'awaiting_protein';
          replyText =
            resolvedLang === 'ha'
              ? `Madalla, ${qty}x ${picked.name}. Kana son kari kamar ${opts}, ko babu kari?`
              : `Great, ${qty}x ${picked.name}. Would you like a protein/add-on—like ${opts}—or no extra?`;
        } else {
          nextStage = 'awaiting_payment';
          replyText =
            resolvedLang === 'ha'
              ? 'Yaya za ka biya? Paystack, Flutterwave, Bank Transfer, ko Cash?'
              : 'How would you like to pay—Paystack, Flutterwave, Bank Transfer, or Cash?';
        }
      } else {
        suggestions = matches;
        replyText = budget
          ? resolvedLang === 'ha'
            ? `A karkashin ${formatNairaHausa(budget)}, wadannan na nan yau:`
            : `Within ${formatNaira(budget)}, these items are available today:`
          : resolvedLang === 'ha'
            ? 'Wadannan abubuwa na nan yau. Danna Add ko zabi daya:'
            : 'These items are available today. Tap Add or pick one:';
      }
    } else if (stage === 'awaiting_protein') {
      const pickedMods = matchModifiersFromMenu(trimmed, draft.item);
      if (pickedMods.length > 0) {
        nextDraft.modifiers = pickedMods;
        nextStage = 'awaiting_payment';
        replyText =
          resolvedLang === 'ha'
            ? 'Na rubuta. Yaya za ka biya? Paystack, Flutterwave, Bank Transfer, ko Cash?'
            : 'Got it. How would you like to pay—Paystack, Flutterwave, Bank Transfer, or Cash?';
      } else if (isNegative(trimmed) || isAffirmative(trimmed)) {
        nextStage = 'awaiting_payment';
        replyText =
          resolvedLang === 'ha'
            ? 'Babu matsala. Yaya za ka biya? Paystack, Flutterwave, Bank Transfer, ko Cash?'
            : 'No extra added. How would you like to pay—Paystack, Flutterwave, Bank Transfer, or Cash?';
      } else {
        const opts = (draft.item?.modifiers ?? [])
          .map((m) => `${m.name} (+${formatNaira(m.price)})`)
          .join(', ');
        replyText =
          resolvedLang === 'ha'
            ? `Kari da ke akwai yau: ${opts}. Zabi daya ko ce "babu kari".`
            : `Available add-ons today: ${opts}. Pick one or say "no extra".`;
      }
    } else if (stage === 'awaiting_payment') {
      nextDraft.paymentMethod = parsePaymentChoice(trimmed) ?? 'paystack';
      nextStage = 'awaiting_confirm';
      replyText = buildSummaryText(nextDraft, resolvedLang);
    } else if (stage === 'awaiting_confirm') {
      if (isNegative(trimmed)) {
        nextStage = 'idle';
        nextDraft = { quantity: 1, modifiers: [] };
        replyText =
          resolvedLang === 'ha'
            ? 'An soke odar. Me kake son farawa da shi?'
            : 'Order cleared. Which meal would you like to start with?';
      } else if (nextDraft.item) {
        onAddToCart(nextDraft.item, nextDraft.quantity, nextDraft.modifiers);
        replyText =
          resolvedLang === 'ha'
            ? `An saka ${nextDraft.quantity}x ${nextDraft.item.name} (${formatNaira(draftTotal)}) a kwando.`
            : `Added ${nextDraft.quantity}x ${nextDraft.item.name} (${formatNaira(draftTotal)}) to your cart.`;
        nextStage = 'idle';
        nextDraft = { quantity: 1, modifiers: [] };
      }
    }

    setStage(nextStage);
    setDraft(nextDraft);
    setMessages((prev) => [
      ...prev,
      { id: `ai-${Date.now()}`, sender: 'ai', text: replyText, lang: resolvedLang, suggestions },
    ]);
    speak(replyText, resolvedLang);
  };

  const handleConfirmDraft = () => {
    if (!draft.item) return;
    const lang: 'en' | 'ha' = langMode === 'ha' ? 'ha' : 'en';
    onAddToCart(draft.item, draft.quantity, draft.modifiers);
    const msg =
      lang === 'ha'
        ? `An saka ${draft.quantity}x ${draft.item.name} (${formatNaira(draftTotal)}) a kwando.`
        : `Added ${draft.quantity}x ${draft.item.name} (${formatNaira(draftTotal)}) to your cart.`;
    setMessages((prev) => [...prev, { id: `ai-${Date.now()}`, sender: 'ai', text: msg, lang }]);
    speak(msg, lang);
    setStage('idle');
    setDraft({ quantity: 1, modifiers: [] });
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
    <div className="fixed bottom-5 right-5 z-50">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#A61C28] px-4 py-3 text-sm font-bold text-white shadow-xl transition hover:bg-[#F2B705] hover:text-[#1E2528]"
        >
          <Sparkles className="h-4 w-4 text-[#F2B705]" />
          Order with AI
        </button>
      ) : (
        <div className="flex h-[500px] w-[345px] flex-col overflow-hidden rounded-3xl border border-amber-900/15 bg-[#FFFDF9] shadow-2xl dark:border-white/15 dark:bg-[#242C30] sm:w-[380px]">
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#A61C28] to-[#87141E] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-[#F2B705]" />
              <div>
                <p className="text-xs font-extrabold">
                  7080 AI Order Assistant {isSpeaking ? '• Speaking' : ''}
                </p>
                <p className="text-[10px] text-amber-100/90">
                  {availableToday.length} items • Hausa &amp; English
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <select
                aria-label="Language mode"
                value={langMode}
                onChange={(e) => setLangMode(e.target.value as LangMode)}
                className="rounded-lg bg-white/15 px-1.5 py-1 text-[11px] font-semibold text-white outline-none"
              >
                <option value="auto" className="text-[#1E2528]">Auto</option>
                <option value="ha" className="text-[#1E2528]">Hausa</option>
                <option value="en" className="text-[#1E2528]">EN</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (voiceEnabled) stopAudio();
                  setVoiceEnabled((v) => !v);
                }}
                className="rounded-lg p-1 text-white/90 hover:bg-white/15"
                aria-label={voiceEnabled ? 'Mute AI voice' : 'Unmute AI voice'}
              >
                {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAudio();
                  setOpen(false);
                }}
                className="rounded-lg p-1 text-white/90 hover:bg-white/15"
                aria-label="Close AI Chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAF6EE] p-3 dark:bg-[#1B2124]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[86%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-[#A61C28] text-white'
                      : 'border border-amber-900/10 bg-white text-[#1E2528] dark:border-white/10 dark:bg-[#242C30] dark:text-[#F8F5EE]'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="mt-2 w-full space-y-1.5">
                    {msg.suggestions.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-xl border border-amber-900/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-[#242C30]"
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
                          onClick={() => selectItemForDraft(item, msg.lang, 1)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#A61C28] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#F2B705] hover:text-[#1E2528]"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Select
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Confirm Draft Bar */}
          {stage === 'awaiting_confirm' && draft.item && (
            <div className="flex items-center justify-between gap-2 border-t border-amber-900/10 bg-[#FFF4DF] px-3 py-2 dark:border-white/10 dark:bg-[#1B2124]">
              <span className="truncate text-[11px] font-bold text-[#1E2528] dark:text-[#F8F5EE]">
                {draft.quantity}x {draft.item.name} • {formatNaira(draftTotal)}
              </span>
              <button
                type="button"
                onClick={handleConfirmDraft}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#A61C28] px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#F2B705] hover:text-[#1E2528]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Confirm &amp; Add
              </button>
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitQuery(input);
            }}
            className="flex items-center gap-1.5 border-t border-amber-900/10 bg-[#FFFDF9] p-2.5 dark:border-white/10 dark:bg-[#242C30]"
          >
            <button
              type="button"
              onClick={toggleMic}
              className={`rounded-xl p-2 ${
                isListening
                  ? 'bg-[#A61C28] text-white'
                  : 'bg-[#FAF6EE] text-[#1E2528] hover:bg-[#F2B705]/25 dark:bg-[#1B2124] dark:text-[#F8F5EE]'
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
              className="rounded-xl bg-[#F2B705] p-2 text-[#1E2528] transition hover:brightness-95"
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
