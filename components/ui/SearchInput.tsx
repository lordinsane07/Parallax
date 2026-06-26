"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, Loader2 } from "lucide-react";
import clsx from "clsx";
import type { ITickerSuggestion } from "@/types";

export function SearchInput() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<ITickerSuggestion[]>([]);
  const [isFocused, setIsFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const router = useRouter();
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced autocomplete
  useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/autocomplete?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data.results || []);
        }
      } catch (err) {
        // Ignore autocomplete errors
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const handleStartResearch = async (companyName: string) => {
    if (!companyName.trim()) return;
    
    setIsStarting(true);
    setQuery(companyName);
    setIsFocused(false);

    try {
      const res = await fetch("/api/research/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company: companyName }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Failed to start research");
        setIsStarting(false);
        return;
      }

      router.push(`/research/${data.slug}`);
    } catch (err) {
      alert("Network error starting research");
      setIsStarting(false);
    }
  };

  return (
    <div className="relative w-full max-w-2xl mx-auto" ref={wrapperRef}>
      <div
        className={clsx(
          "relative flex items-center w-full h-14 px-4 rounded-xl border bg-[var(--bg-secondary)] transition-all duration-300",
          isFocused ? "border-[var(--accent-cyan)] shadow-[0_0_15px_rgba(0,255,204,0.2)]" : "border-[var(--border-color)]",
          isStarting && "opacity-50 pointer-events-none"
        )}
      >
        <Search className="w-5 h-5 text-[var(--text-muted)] mr-3" />
        <input
          type="text"
          className="flex-1 bg-transparent border-none outline-none text-[var(--text-primary)] placeholder-[var(--text-muted)] text-lg"
          placeholder="Enter a company name or ticker (e.g., Apple, RELIANCE.NS)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && query.trim()) {
              handleStartResearch(query);
            }
          }}
          disabled={isStarting}
        />
        {isStarting ? (
          <Loader2 className="w-5 h-5 text-[var(--accent-cyan)] animate-spin ml-3" />
        ) : (
          <button
            onClick={() => handleStartResearch(query)}
            disabled={!query.trim()}
            className="p-2 ml-2 rounded-lg bg-[var(--accent-cyan)] text-black font-semibold disabled:opacity-50 transition-opacity hover:opacity-90"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {isFocused && query.trim().length >= 2 && (
        <div className="mt-2 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl shadow-2xl overflow-y-auto max-h-[300px] z-50 relative w-full">
          {isLoading && suggestions.length === 0 ? (
            <div className="p-4 text-[var(--text-muted)] text-sm flex items-center">
              <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Searching...
            </div>
          ) : suggestions.length > 0 ? (
            <ul className="py-2">
              {suggestions.map((suggestion) => (
                <li key={`${suggestion.exchange}-${suggestion.symbol}`}>
                  <button
                    className="w-full text-left px-4 py-3 hover:bg-[var(--bg-tertiary)] transition-colors flex items-center justify-between"
                    onClick={() => handleStartResearch(suggestion.symbol)}
                  >
                    <div>
                      <span className="block font-medium text-[var(--text-primary)]">
                        {suggestion.name}
                      </span>
                      <span className="block text-xs text-[var(--text-muted)] mt-0.5">
                        {suggestion.exchange}
                      </span>
                    </div>
                    <span className="text-sm font-mono text-[var(--accent-cyan)] bg-[var(--accent-cyan)]/10 px-2 py-1 rounded">
                      {suggestion.symbol}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4 text-[var(--text-muted)] text-sm">
              Press Enter to search for &quot;{query}&quot;
            </div>
          )}
        </div>
      )}
    </div>
  );
}
