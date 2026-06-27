import type { ITickerSuggestion } from "@/types";

/**
 * In-memory cache for ticker resolution results.
 * TTL: 24 hours (company tickers don't change often).
 */
interface ICacheEntry {
  data: ITickerSuggestion[];
  timestamp: number;
}

const cache = new Map<string, ICacheEntry>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Resolves a company name or partial query to a list of ticker suggestions.
 * Uses the FMP search endpoint for autocomplete.
 *
 * Returns up to 5 results, supporting both US (NYSE/NASDAQ)
 * and Indian (BSE/NSE) exchanges.
 */
export async function searchTickers(
  query: string
): Promise<ITickerSuggestion[]> {
  const normalizedQuery = query.trim().toLowerCase();
  if (normalizedQuery.length < 1) return [];

  const cached = cache.get(normalizedQuery);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  const apiKey = process.env.FMP_API_KEY;
  if (!apiKey || apiKey === "placeholder") {
    return [];
  }

  try {
    const encoded = encodeURIComponent(query.trim());
    
    const [nameRes, symbolRes] = await Promise.all([
      fetch(`https://financialmodelingprep.com/stable/search-name?query=${encoded}&limit=10&apikey=${apiKey}`, { signal: AbortSignal.timeout(8000), cache: 'no-store' }).catch(() => null),
      fetch(`https://financialmodelingprep.com/stable/search-symbol?query=${encoded}&limit=10&apikey=${apiKey}`, { signal: AbortSignal.timeout(8000), cache: 'no-store' }).catch(() => null)
    ]);

    const namePayload = nameRes?.ok ? await nameRes.json() : [];
    const symbolPayload = symbolRes?.ok ? await symbolRes.json() : [];
    
    const nameData = Array.isArray(namePayload) ? namePayload : [];
    const symbolData = Array.isArray(symbolPayload) ? symbolPayload : [];
    
    // Merge and deduplicate by symbol
    const combined = [...symbolData, ...nameData];
    const uniqueMap = new Map();
    for (const item of combined) {
      if (item.symbol && item.name && !uniqueMap.has(item.symbol)) {
        uniqueMap.set(item.symbol, item);
      }
    }

    let suggestions: ITickerSuggestion[] = Array.from(uniqueMap.values()).map((item: any) => ({
      symbol: item.symbol,
      name: item.name,
      exchange: item.exchangeFullName ?? item.exchange ?? "Unknown",
      type: "stock",
    }));

    // Sort priorities: Exact Symbol > Exact Name > Prefix Name > US Exchange
    suggestions.sort((a, b) => {
      const q = query.trim().toLowerCase();
      const aSym = a.symbol.toLowerCase();
      const bSym = b.symbol.toLowerCase();
      const aName = a.name.toLowerCase();
      const bName = b.name.toLowerCase();

      // 1. Exact Symbol
      if (aSym === q && bSym !== q) return -1;
      if (bSym === q && aSym !== q) return 1;

      // 2. Exact Name Match
      if (aName === q && bName !== q) return -1;
      if (bName === q && aName !== q) return 1;

      // 3. Name Starts With Query
      const aStarts = aName.startsWith(q);
      const bStarts = bName.startsWith(q);
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;

      // 4. US Exchanges
      const isUsA = a.exchange.includes("NASDAQ") || a.exchange.includes("NYSE");
      const isUsB = b.exchange.includes("NASDAQ") || b.exchange.includes("NYSE");
      if (isUsA && !isUsB) return -1;
      if (!isUsA && isUsB) return 1;

      return 0;
    });

    suggestions = suggestions.slice(0, 5);

    if (suggestions.length > 0) {
      cache.set(normalizedQuery, {
        data: suggestions,
        timestamp: Date.now(),
      });
    }

    return suggestions;
  } catch (error) {
    console.error("FMP Search Error:", error);
    return [];
  }
}

/**
 * Resolves a company name to its primary ticker symbol.
 * Returns the first match, or null if no match found.
 */
export async function resolveToTicker(
  companyName: string
): Promise<ITickerSuggestion | null> {
  const results = await searchTickers(companyName);
  return results[0] ?? null;
}

/**
 * Generates a URL-safe slug from a ticker symbol.
 */
export function tickerToSlug(ticker: string): string {
  return ticker
    .toLowerCase()
    .replace(/\./g, "-")
    .replace(/[^a-z0-9\-]/g, "");
}

/* ── FMP Search Response Type ──────────────────────── */

export interface IFMPSearchResult {
  symbol: string;
  name: string;
  currency: string;
  stockExchange: string | null;
  exchangeShortName: string | null;
  type: string | null;
}
