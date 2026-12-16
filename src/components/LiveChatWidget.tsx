import { MessageSquare, Send, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useLanguage } from '../context/LanguageContext.tsx';
import type { ChatMessage } from '../types/ecommerce.ts';

const CHAT_CONV_KEY = 'mq_chat_conversation_id';

export function LiveChatWidget() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(CHAT_CONV_KEY);
    } catch {
      return null;
    }
  });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open || !conversationId) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/chat/${conversationId}`);
        if (res.ok && !cancelled) {
          const json = await res.json();
          setMessages(json.messages || []);
        }
      } catch {
        // ignore transient network errors
      }
    };
    void load();
    const timer = setInterval(load, 5000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [open, conversationId]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || (!conversationId && !name.trim())) return;
    setSending(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: conversationId || undefined,
          customerName: name.trim() || 'Client',
          customerEmail: email.trim(),
          text: text.trim(),
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setConversationId(json.conversation.id);
        try {
          localStorage.setItem(CHAT_CONV_KEY, json.conversation.id);
        } catch {
          // ignore
        }
        setMessages((prev) => [...prev, json.message]);
        setText('');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-4 end-4 z-40 sm:bottom-5 sm:end-5">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.chat.title}
          className="flex h-12 items-center gap-2 bg-[#171717] px-4 text-xs font-medium text-white shadow-lg transition-transform hover:-translate-y-0.5"
        >
          <MessageSquare className="h-4 w-4 text-[#B69A75]" />
          <span className="hidden sm:inline">{t.chat.title}</span>
        </button>
      ) : (
        <div className="flex h-[420px] w-[min(340px,calc(100vw-2rem))] flex-col border border-[#E8E5E0] bg-[#FAF9F6] shadow-2xl">
          <div className="flex items-center justify-between bg-[#171717] px-4 py-3 text-white">
            <div>
              <h3 className="text-sm font-medium">{t.chat.title}</h3>
              <p className="text-[11px] text-[#CCCCCC]">{t.chat.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.common.close}
              className="text-[#CCCCCC] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 && (
              <p className="text-xs leading-relaxed text-[#777777]">
                {t.chat.subtitle}
              </p>
            )}
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.sender === 'customer' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] px-3 py-2 text-xs leading-relaxed ${
                    m.sender === 'customer'
                      ? 'bg-[#171717] text-white'
                      : 'border border-[#E8E5E0] bg-white text-[#171717]'
                  }`}
                >
                  {m.text}
                </div>
                <span className="mt-1 text-[10px] text-[#888888]">
                  {m.senderName}
                </span>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className="border-t border-[#E8E5E0] bg-white p-3 space-y-2"
          >
            {!conversationId && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.chat.namePlaceholder}
                  className="border border-[#E8E5E0] px-2.5 py-1.5 text-xs focus:border-[#171717] focus:outline-none"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.chat.emailPlaceholder}
                  className="border border-[#E8E5E0] px-2.5 py-1.5 text-xs focus:border-[#171717] focus:outline-none"
                />
              </div>
            )}
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t.chat.messagePlaceholder}
                className="flex-1 border border-[#E8E5E0] px-2.5 py-1.5 text-xs focus:border-[#171717] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending}
                className="flex items-center justify-center bg-[#171717] px-3 py-1.5 text-white hover:bg-[#2a2a2a] disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
