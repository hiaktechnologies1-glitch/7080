import React, { useState } from 'react';
import { MessageCircle, X, Send, Sparkles, PlusCircle } from 'lucide-react';
import { MenuItem, MenuModifier } from '../../types/menu';
import { formatNaira } from '../../lib/payments';

interface AIChatWidgetProps {
  menuItems: MenuItem[];
  onAddToCart: (item: MenuItem, quantity: number, modifiers: MenuModifier[]) => void;
}

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  suggestions?: MenuItem[];
}

export const AIChatWidget: React.FC<AIChatWidgetProps> = ({
  menuItems,
  onAddToCart,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: "Sannu! I'm the 7080 Ordering Assistant. Tell me your budget (e.g. ₦3,000) or craving, and I'll only suggest meals available today.",
    },
  ]);

  const availableToday = menuItems.filter(
    (item) => item.isAvailableToday && (item.stockRemaining === null || item.stockRemaining > 0)
  );

  const generateReply = (query: string): ChatMessage => {
    const q = query.toLowerCase();

    // Extract budget if user mentions a number like 3000 or ₦5,000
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
      matches = availableToday.slice(0, 3);
      return {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: "Here are some fresh meals currently available today. Tap 'Add' to place them in your cart:",
        suggestions: matches,
      };
    }

    return {
      id: `ai-${Date.now()}`,
      sender: 'ai',
      text: budget
        ? `Within ${formatNaira(budget)}, these items are available today:`
        : 'These items are available today and ready for your order:',
      suggestions: matches.slice(0, 3),
    };
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };

    const aiMsg = generateReply(trimmed);
    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setInput('');
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#1E2528] px-4 py-3 text-sm font-bold text-white shadow-xl transition hover:bg-[#A61C28]"
        >
          <Sparkles className="h-4 w-4 text-[#F2B705]" />
          Order with AI
        </button>
      ) : (
        <div className="flex h-[460px] w-[340px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl sm:w-[370px]">
          {/* Header */}
          <div className="flex items-center justify-between bg-[#1E2528] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-[#F2B705]" />
              <div>
                <p className="text-xs font-extrabold">7080 AI Order Assistant</p>
                <p className="text-[10px] text-gray-300">
                  {availableToday.length} items available today
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded p-1 text-gray-300 hover:bg-white/10"
              aria-label="Close AI Chat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#F9FAFB] p-3">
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
                      : 'border border-gray-200 bg-white text-[#1E2528]'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="mt-2 w-full space-y-1.5">
                    {msg.suggestions.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-3 py-2"
                      >
                        <div className="pr-2">
                          <p className="text-xs font-bold text-[#1E2528]">{item.name}</p>
                          <p className="text-[11px] font-semibold text-[#A61C28]">
                            {formatNaira(item.price)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAddToCart(item, 1, [])}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1E2528] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#F2B705] hover:text-[#1E2528]"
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
          </div>

          {/* Input */}
          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-gray-200 bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Jollof under ₦3000 or meat pie..."
              className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-xs outline-none focus:border-[#F2B705]"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#A61C28] p-2 text-white hover:bg-[#1E2528]"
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
