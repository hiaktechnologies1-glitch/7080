import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { MenuItem, MenuModifier } from '../../types/menu';
import { formatNaira } from '../../lib/payments';

type LangMode = 'auto' | 'en' | 'ha';
type OrderStage =
  | 'idle'
  | 'awaiting_rice_type'
  | 'awaiting_protein'
  | 'awaiting_drink'
  | 'awaiting_payment'
  | 'awaiting_confirm';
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
  isSummary?: boolean;
  audioSrc?: string;
}

interface DraftOrder {
  mainItem?: MenuItem;
  quantity: number;
  modifiers: MenuModifier[];
  drinkItem?: MenuItem;
  drinkLabel?: string;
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
  'dan', 'nama', 'kifi', 'kwai', 'kaza', 'ruwa', 'lemun', 'ee', 'a a',
];

function detectHausa(input: string): boolean {
  const lower = input.toLowerCase();
  return HAUSA_MARKERS.some((word) => new RegExp(`\\b${word}\\b`, 'i').test(lower));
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

function isGenericRiceRequest(input: string): boolean {
  const lower = input.toLowerCase();
  const hasRice = /\b(rice|shinkafa)\b/.test(lower);
  const specific = /\b(jollof|fried|coconut|ofada|white\s*rice|beans)\b/.test(lower);
  return hasRice && !specific;
}

function isNegative(input: string): boolean {
  return /\b(no|nope|none|nothing|skip|a'a|a a|ba komai|babu|cancel)\b/i.test(
    input.toLowerCase()
  );
}

function isAffirmative(input: string): boolean {
  return /\b(yes|yeah|yep|ok|okay|confirm|proceed|ee|na yarda|yi|kawo|add)\b/i.test(
    input.toLowerCase()
  );
}

function parsePaymentChoice(input: string): PaymentChoice | undefined {
  const lower = input.toLowerCase();
  if (/\b(paystack|card|kati)\b/.test(lower)) return 'paystack';
  if (/\b(flutterwave|flw)\b/.test(lower)) return 'flutterwave';
  if (/\b(transfer|bank|canja wuri|asusun)\b/.test(lower)) return 'bank_transfer';
  if (/\b(cash|tsabar|kudi hannu)\b/.test(lower)) return 'cash';
  return undefined;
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
      (/\b(nama|beef|meat|kaza|chicken)\b/.test(lower) &&
        /chicken|beef|meat/i.test(modName)) ||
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
      text: 'Sannu! Ni mataimakin murya na 7080 Foods & Bakery. Fadi abin da kake son ci yau.',
    },
  ]);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef>(new Map());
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

  const riceItems = useMemo(
    () => availableToday.filter((item) => /rice|jollof|shinkafa/i.test(item.name)),
    [availableToday]
  );

  const drinkItems = useMemo(
    () =>
      availableToday.filter((item) =>
        /drink|soda|water|juice|malt|coke|fanta|pepsi|beverage|lemun|ruwa/i.test(
          `${item.category} ${item.name}`
        )
      ),
    [availableToday]
  );

  const computeTotal = (orderDraft: DraftOrder): number => {
    if (!orderDraft.mainItem) return 0;
    const modSum = orderDraft.modifiers.reduce((s, m) => s + m.price, 0);
    const mealTotal = (orderDraft.mainItem.price + modSum) * orderDraft.quantity;
    const drinkTotal = orderDraft.drinkItem ? orderDraft.drinkItem.price : 0;
    return mealTotal + drinkTotal;
  };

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
      audioRef.current = null;
      window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const playAudioSrc = async (src: string): Promise<boolean> => {
    const audio = new Audio(src);
    audioRef.current = audio;
    setIsSpeaking(true);
    audio.onended = () => setIsSpeaking(false);
    audio.onerror = () => setIsSpeaking(false);
    try {
      await audio.play();
      return true;
    } catch {
      setIsSpeaking(false);
      return false;
    }
  };

  const speakBrowserFallback = (text: string, lang: 'en' | 'ha') => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const spokenText = text.replace(/₦/g, 'Naira ').replace(/[•*]/g, ' ').trim();
    window.speechSynthesis.resume();

    const utterance = new SpeechSynthesisUtterance(spokenText);
    const voices = voicesRef.current.length ? voicesRef.current : window.speechSynthesis.getVoices();
    const matched =
      voices.find((v) => v.lang.toLowerCase().startsWith(lang === 'ha' ? 'ha' : 'en-ng')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));

    if (matched) {
      utterance.voice = matched;
      utterance.lang = matched.lang;
    } else {
      utterance.lang = lang === 'ha' ? 'en-NG' : 'en-US';
    }

    utterance.rate = 0.96;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.setTimeout(() => {
      window.speechSynthesis.speak(utterance);
    }, 50);
  };

  const speak = async (
    text: string,
    lang: 'en' | 'ha',
    existingAudioSrc?: string
  ): Promise<string | undefined> => {
    if (!voiceEnabled) return existingAudioSrc;
    stopAudio();

    const cacheKey = `${lang}:${text}`;
    const cached = existingAudioSrc || audioCacheRef.current.get(cacheKey);
    if (cached && (await playAudioSrc(cached))) {
      return cached;
    }

    const proxyUrl =
      (import.meta.env.VITE_TTS_PROXY_URL as string | undefined) || '/api/tts';
    try {
      const res = await fetch(proxyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, lang }),
      });
      if (res.ok) {
        const data = await res.json();
        const src =
          typeof data?.audioUrl === 'string'
            ? data.audioUrl
            : typeof data?.audioBase64 === 'string'
              ? `data:${data.mimeType || 'audio/mpeg'};base64,${data.audioBase64}`
              : undefined;
        if (src) {
          audioCacheRef.current.set(cacheKey, src);
          if (await playAudioSrc(src)) return src;
        }
      }
    } catch {
      // Fallback to browser TTS if proxy is offline or unconfigured
    }

    speakBrowserFallback(text, lang);
    return undefined;
  };

  const matchSpecificDish = (query: string): MenuItem | undefined => {
    const q = query.toLowerCase();
    return availableToday.find((item) => {
      const tokens = item.name
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length >= 4);
      return tokens.some((t) => q.includes(t));
    });
  };

  const buildProteinPrompt = (item: MenuItem, lang: 'en' | 'ha'): string => {
    const mods = item.modifiers ?? [];
    if (mods.length === 0) {
      return lang === 'ha'
        ? `Na dauki ${item.name}. Kana bukatar ruwa ko abin sha (kamar Coke, Fanta, ko Malt)?`
        : `Got ${item.name}. Would you like water or a soft drink to go with it?`;
    }
    const modNames = mods.map((m) => m.name).join(', ');
    return lang === 'ha'
      ? `Na rubuta ${item.name}. Kana son kari kamar ${modNames}, ko ba tare da kari ba?`
      : `Noted: ${item.name}. Would you like any protein—such as ${modNames}—or no extra?`;
  };

  const buildDrinkPrompt = (lang: 'en' | 'ha'): string => {
    const names =
      drinkItems.length > 0
        ? drinkItems.map((d) => d.name).join(', ')
        : 'bottled water, Coke, Fanta, or Malt';
    return lang === 'ha'
      ? `Kana kuma bukatar ruwa ko lemu mai sanyi kamar ${names}?`
      : `Would you also like water or a soft drink—such as ${names}?`;
  };

  const buildFinalSummary = (orderDraft: DraftOrder, lang: 'en' | 'ha'): string => {
    if (!orderDraft.mainItem) return '';
    const proteinLine =
      orderDraft.modifiers.length > 0
        ? orderDraft.modifiers.map((m) => m.name).join(', ')
        : lang === 'ha'
          ? 'Babu kari'
          : 'No protein add-on';
    const drinkLine = orderDraft.drinkItem
      ? orderDraft.drinkItem.name
      : orderDraft.drinkLabel || (lang === 'ha' ? 'Babu abin sha' : 'No drink');
    const paymentLine = orderDraft.paymentMethod
      ? formatPaymentLabel(orderDraft.paymentMethod, lang)
      : 'Paystack';
    const total = computeTotal(orderDraft);

    if (lang === 'ha') {
      return `Ga takaitaccen odar ku: ${orderDraft.quantity}x ${orderDraft.mainItem.name} • Kari: ${proteinLine} • Abin sha: ${drinkLine} • Biya: ${paymentLine} • Jimilla: ${formatNaira(total)}. Ku ce "Ee" ko danna Confirm don saka a kwando.`;
    }
    return `Final order summary: ${orderDraft.quantity}x ${orderDraft.mainItem.name} • Protein: ${proteinLine} • Drink: ${drinkLine} • Payment: ${paymentLine} • Total: ${formatNaira(total)}. Say "Yes" or tap Confirm to add to your cart.`;
  };

  const appendAndSpeakAi = async (
    text: string,
    lang: 'en' | 'ha',
    isSummary = false
  ) => {
    const msgId = `ai-${Date.now()}`;
    setMessages((prev) => [...prev, { id: msgId, sender: 'ai', text, lang, isSummary }]);
    const audioSrc = await speak(text, lang);
    if (audioSrc) {
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, audioSrc } : m))
      );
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

    let nextStage = stage;
    let nextDraft: DraftOrder = { ...draft };
    let replyText = '';
    let isSummary = false;

    if (stage === 'idle') {
      const qty = extractQuantity(trimmed);
      if (isGenericRiceRequest(trimmed) && riceItems.length > 1) {
        nextDraft = { quantity: qty, modifiers: [] };
        nextStage = 'awaiting_rice_type';
        const names = riceItems.map((r) => r.name).join(', ');
        replyText =
          resolvedLang === 'ha'
            ? `Wane irin shinkafa kake so yau? Muna da ${names}.`
            : `Which kind of rice would you like today? We have ${names}.`;
      } else {
        const picked = matchSpecificDish(trimmed) ?? riceItems[0] ?? availableToday[0];
        if (!picked) {
          replyText =
            resolvedLang === 'ha'
              ? 'Yi hakuri, babu abinci a shirye yau. Kira 09153284938.'
              : 'Sorry, no kitchen items are marked available right now. Call 09153284938.';
        } else {
          const inlineMods = matchModifiersFromMenu(trimmed, picked);
          nextDraft = { mainItem: picked, quantity: qty, modifiers: inlineMods };
          if (inlineMods.length > 0 || !(picked.modifiers?.length)) {
            nextStage = 'awaiting_drink';
            replyText = buildDrinkPrompt(resolvedLang);
          } else {
            nextStage = 'awaiting_protein';
            replyText = buildProteinPrompt(picked, resolvedLang);
          }
        }
      }
    } else if (stage === 'awaiting_rice_type') {
      const picked = matchSpecificDish(trimmed) ?? riceItems[0];
      if (!picked) {
        replyText =
          resolvedLang === 'ha'
            ? 'Ba ni da tabbas. Ku fadi Jollof rice ko Fried rice.'
            : 'Please say Jollof rice or Fried rice so I can match today’s batch.';
      } else {
        nextDraft = { ...draft, mainItem: picked, modifiers: [] };
        nextStage = picked.modifiers?.length ? 'awaiting_protein' : 'awaiting_drink';
        replyText = picked.modifiers?.length
          ? buildProteinPrompt(picked, resolvedLang)
          : buildDrinkPrompt(resolvedLang);
      }
    } else if (stage === 'awaiting_protein') {
      const pickedMods = matchModifiersFromMenu(trimmed, draft.mainItem);
      if (pickedMods.length > 0) {
        nextDraft.modifiers = pickedMods;
        nextStage = 'awaiting_drink';
        replyText = buildDrinkPrompt(resolvedLang);
      } else if (isNegative(trimmed) || isAffirmative(trimmed)) {
        nextStage = 'awaiting_drink';
        replyText = buildDrinkPrompt(resolvedLang);
      } else {
        const opts = (draft.mainItem?.modifiers ?? []).map((m) => m.name).join(', ');
        replyText =
          resolvedLang === 'ha'
            ? `Kari da ke akwai: ${opts}. Zabi daya ko ce "babu kari".`
            : `Available proteins: ${opts}. Pick one or say "no extra".`;
      }
    } else if (stage === 'awaiting_drink') {
      if (!isNegative(trimmed)) {
        const matchedDrink = drinkItems.find((d) =>
          d.name
            .toLowerCase()
            .split(/\s+/)
            .filter((w) => w.length >= 3)
            .some((t) => trimmed.toLowerCase().includes(t))
        );
        if (matchedDrink) {
          nextDraft.drinkItem = matchedDrink;
          nextDraft.drinkLabel = matchedDrink.name;
        } else if (/\b(water|ruwa|coke|fanta|pepsi|malt|drink|lemu)\b/i.test(trimmed)) {
          nextDraft.drinkLabel = trimmed;
        }
      }
      nextStage = 'awaiting_payment';
      replyText =
        resolvedLang === 'ha'
          ? 'Yaya za ka biya? Paystack, Flutterwave, Bank Transfer, ko Cash?'
          : 'How would you like to pay—Paystack, Flutterwave, Bank Transfer, or Cash?';
    } else if (stage === 'awaiting_payment') {
      nextDraft.paymentMethod = parsePaymentChoice(trimmed) ?? 'paystack';
      nextStage = 'awaiting_confirm';
      replyText = buildFinalSummary(nextDraft, resolvedLang);
      isSummary = true;
    } else if (stage === 'awaiting_confirm') {
      if (isNegative(trimmed)) {
        nextStage = 'idle';
        nextDraft = { quantity: 1, modifiers: [] };
        replyText =
          resolvedLang === 'ha'
            ? 'An soke odar. Me kake son farawa da shi?'
            : 'Order cancelled. What would you like to start with?';
      } else if (nextDraft.mainItem) {
        onAddToCart(nextDraft.mainItem, nextDraft.quantity, nextDraft.modifiers);
        if (nextDraft.drinkItem) {
          onAddToCart(nextDraft.drinkItem, 1, []);
        }
        const total = computeTotal(nextDraft);
        replyText =
          resolvedLang === 'ha'
            ? `An tabbatar da oda (${formatNaira(total)}) kuma an saka a kwando.`
            : `Order confirmed (${formatNaira(total)}) and added to your cart.`;
        nextStage = 'idle';
        nextDraft = { quantity: 1, modifiers: [] };
      }
    }

    setStage(nextStage);
    setDraft(nextDraft);
    await appendAndSpeakAi(replyText, resolvedLang, isSummary);
  };

  const handleConfirmSummary = async () => {
    if (!draft.mainItem) return;
    const lang: 'en' | 'ha' = langMode === 'ha' ? 'ha' : 'en';
    onAddToCart(draft.mainItem, draft.quantity, draft.modifiers);
    if (draft.drinkItem) {
      onAddToCart(draft.drinkItem, 1, []);
    }
    const total = computeTotal(draft);
    const doneText =
      lang === 'ha'
        ? `An tabbatar da oda (${formatNaira(total)}) kuma an saka a kwando.`
        : `Order confirmed (${formatNaira(total)}) and added to your cart.`;
    setStage('idle');
    setDraft({ quantity: 1, modifiers: [] });
    await appendAndSpeakAi(doneText, lang);
  };

  const toggleMic = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      void appendAndSpeakAi(
        'Voice input is not supported in this browser; please type your request below.',
        'en'
      );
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
          className="inline-flex items-center gap-2 rounded-full bg-[#F2B705] px-4 py-3 text-sm font-extrabold text-[#1E2528] shadow-xl transition hover:-translate-y-0.5 hover:bg-[#A61C28] hover:text-white"
        >
          <Sparkles className="h-4 w-4" />
          Order with AI
        </button>
      ) : (
        <div className="flex h-[490px] w-[340px] flex-col overflow-hidden rounded-2xl border border-amber-900/15 bg-[#FFFDF9] shadow-2xl dark:border-white/15 dark:bg-[#1C2226] sm:w-[375px]">
          <div className="flex items-center justify-between bg-[#1E2528] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-[#F2B705]" />
              <div>
                <p className="text-xs font-extrabold">
                  7080 Voice AI {isSpeaking ? '• Speaking' : ''}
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
                  setOpen(false);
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
                  className={`max-w-[86%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-[#A61C28] text-white'
                      : msg.isSummary
                        ? 'border-2 border-[#F2B705] bg-[#FFFDF9] font-semibold text-[#1E2528] shadow-sm dark:bg-[#242C30] dark:text-[#F8F5EE]'
                        : 'border border-amber-900/10 bg-[#FFFDF9] text-[#1E2528] dark:border-white/10 dark:bg-[#242C30] dark:text-[#F8F5EE]'
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.sender === 'ai' && (
                    <button
                      type="button"
                      onClick={() => void speak(msg.text, msg.lang, msg.audioSrc)}
                      className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-[#A61C28] hover:underline dark:text-[#F2B705]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Replay voice
                    </button>
                  )}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {stage === 'awaiting_confirm' && draft.mainItem && (
            <div className="flex items-center justify-between gap-2 border-t border-amber-900/10 bg-[#FFF4DF] px-3 py-2 dark:border-white/10 dark:bg-[#1B2124]">
              <span className="truncate text-[11px] font-bold text-[#1E2528] dark:text-[#F8F5EE]">
                Total: {formatNaira(computeTotal(draft))}
              </span>
              <button
                type="button"
                onClick={() => void handleConfirmSummary()}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#A61C28] px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#F2B705] hover:text-[#1E2528]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Confirm Order
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitQuery(input);
            }}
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
