"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Loader2, Bot, User } from "lucide-react";
import clsx from "clsx";

interface ContextualChatProps {
  slug: string;
}

interface IMessage {
  role: "user" | "assistant";
  content: string;
}

export function ContextualChat({ slug }: ContextualChatProps) {
  const [messages, setMessages] = useState<IMessage[]>([
    {
      role: "assistant",
      content: "I'm Parallax. I generated this report. What would you like to know about the company?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setIsLoading(true);

    try {
      const res = await fetch(`/api/research/${slug}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: userMsg }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to fetch response");
      }

      setMessages((prev) => [...prev, { role: "assistant", content: data.response }]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, I encountered an error answering that." },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl flex flex-col h-[500px] overflow-hidden">
      <div className="p-4 border-b border-[var(--border-color)] flex items-center gap-2">
        <Bot className="w-5 h-5 text-[var(--accent-cyan)]" />
        <h3 className="font-semibold text-[var(--text-primary)]">Follow-up Q&A</h3>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={clsx(
              "flex max-w-[85%] gap-3",
              msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
            )}
          >
            <div className={clsx(
              "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center",
              msg.role === "user" ? "bg-[var(--accent-blue)]" : "bg-[var(--bg-tertiary)]"
            )}>
              {msg.role === "user" ? <User className="w-4 h-4 text-black" /> : <Bot className="w-4 h-4 text-[var(--accent-cyan)]" />}
            </div>
            
            <div className={clsx(
              "px-4 py-2 rounded-2xl text-sm leading-relaxed",
              msg.role === "user" 
                ? "bg-[var(--accent-blue)] text-black rounded-tr-none" 
                : "bg-[var(--bg-tertiary)] text-[var(--text-primary)] rounded-tl-none border border-[var(--border-color)]"
            )}>
              {/* Note: In a real app we'd use react-markdown here */}
              <div className="whitespace-pre-wrap">{msg.content}</div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex max-w-[85%] mr-auto gap-3">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center">
              <Bot className="w-4 h-4 text-[var(--accent-cyan)]" />
            </div>
            <div className="px-4 py-3 rounded-2xl bg-[var(--bg-tertiary)] rounded-tl-none border border-[var(--border-color)]">
              <Loader2 className="w-4 h-4 text-[var(--accent-cyan)] animate-spin" />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t border-[var(--border-color)] flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about this report..."
          className="flex-1 min-w-0 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl px-4 py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent-cyan)] transition-colors"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="p-2 bg-[var(--accent-cyan)] text-black rounded-xl disabled:opacity-50 transition-opacity hover:opacity-90"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
