import type { IKeyMetrics, ITimeSeriesPoint, IPeerMetrics } from "@/types";

const FMP_BASE_URL = "https://financialmodelingprep.com/stable";

/**
 * In-memory cache for FMP responses.
 * TTL: 24 hours for fundamentals data.
 */
interface ICacheEntry<T> {
  data: T;
  timestamp: number;
}

const cache = new Map<string, ICacheEntry<unknown>>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCache<T>(key: string, data: T): void {
  cache.set(key, { data, timestamp: Date.now() });
}

function getApiKey(): string {
  const key = process.env.FMP_API_KEY;
  if (!key || key === "placeholder") {
    throw new Error("FMP_API_KEY is not configured");
  }
  return key;
}

/**
 * Makes a typed request to the FMP API with error handling.
 */
async function fmpFetch<T>(endpoint: string, ticker: string): Promise<T> {
  const cacheKey = `${endpoint}:${ticker}`;
  const cached = getCached<T>(cacheKey);
  if (cached) return cached;

  const url = `${FMP_BASE_URL}/${endpoint}?symbol=${ticker}&apikey=${getApiKey()}`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(
      `FMP API error: ${response.status} ${response.statusText} for ${endpoint}/${ticker}`
    );
  }

  const data = (await response.json()) as T;
  setCache(cacheKey, data);
  return data;
}

/* ── Raw FMP Response Types ────────────────────────── */

interface IFMPProfile {
  symbol: string;
  companyName: string;
  sector: string;
  mktCap: number;
  price: number;
  industry: string;
  exchange: string;
  description: string;
  ceo: string;
}


interface IFMPIncomeStatement {
  date: string;
  revenue: number;
  eps: number;
  grossProfit: number;
  netIncome: number;
}

interface IFMPRatios {
  peRatio: number | null;
  priceToSalesRatio: number | null;
  debtEquityRatio: number | null;
  grossProfitMargin: number | null;
  netProfitMargin: number | null;
  freeCashFlowOperatingCashFlowRatio: number | null;
}

/* ── Exported Functions ────────────────────────────── */

/**
 * Fetches the company profile from FMP.
 */
export async function fetchCompanyProfile(
  ticker: string
): Promise<IFMPProfile | null> {
  try {
    const data = await fmpFetch<IFMPProfile[]>("profile", ticker);
    return data[0] ?? null;
  } catch {
    return null;
  }
}

/**
 * Fetches key metrics and income statements, then normalizes
 * into our internal IKeyMetrics shape.
 */
export async function fetchFundamentals(
  ticker: string
): Promise<IKeyMetrics> {
  const [ratiosRaw, incomeRaw] = await Promise.all([
    fmpFetch<IFMPRatios[]>("ratios", ticker).catch(() => []),
    fmpFetch<IFMPIncomeStatement[]>(
      "income-statement",
      ticker
    ).catch(() => []),
  ]);

  const ratios = ratiosRaw[0];
  const latestIncome = incomeRaw[0];

  const revenueTTM = latestIncome?.revenue ?? null;
  const eps = latestIncome?.eps ?? null;

  const revenueCAGR3Y = computeCAGR(
    incomeRaw.map((i) => i.revenue).reverse(),
    3
  );

  return {
    revenueTTM,
    revenueCAGR3Y,
    eps,
    peRatio: ratios?.peRatio ?? null,
    psRatio: ratios?.priceToSalesRatio ?? null,
    grossMargin: ratios?.grossProfitMargin ?? null,
    netMargin: ratios?.netProfitMargin ?? null,
    debtToEquity: ratios?.debtEquityRatio ?? null,
    freeCashFlow: null,
    marketCap: null,
  };
}

/**
 * Fetches historical revenue data points for sparkline charts.
 */
export async function fetchRevenueHistory(
  ticker: string
): Promise<ITimeSeriesPoint[]> {
  try {
    const data = await fmpFetch<IFMPIncomeStatement[]>(
      "income-statement",
      ticker
    );
    return data
      .slice(0, 5)
      .reverse()
      .map((item) => ({
        date: item.date,
        value: item.revenue,
      }));
  } catch {
    return [];
  }
}

/**
 * Fetches historical EPS data points for sparkline charts.
 */
export async function fetchEPSHistory(
  ticker: string
): Promise<ITimeSeriesPoint[]> {
  try {
    const data = await fmpFetch<IFMPIncomeStatement[]>(
      "income-statement",
      ticker
    );
    return data
      .slice(0, 5)
      .reverse()
      .map((item) => ({
        date: item.date,
        value: item.eps,
      }));
  } catch {
    return [];
  }
}

/**
 * Fetches peer/competitor companies for the given ticker.
 * Returns up to 3 peers.
 */
export async function fetchPeers(
  ticker: string
): Promise<string[]> {
  try {
    const data = await fmpFetch<string[]>(
      "stock_peers",
      ticker
    );
    if (Array.isArray(data) && data.length > 0) {
      const peerList = Array.isArray(data[0])
        ? (data[0] as unknown as string[])
        : data;
      return peerList
        .filter((p): p is string => typeof p === "string" && p !== ticker)
        .slice(0, 3);
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Fetches peer metrics for a single ticker.
 * Used to build the radar chart comparison.
 */
export async function fetchPeerMetrics(
  ticker: string,
  companyName: string
): Promise<IPeerMetrics> {
  const [ratiosRaw, incomeRaw] = await Promise.all([
    fmpFetch<IFMPRatios[]>("ratios", ticker).catch(() => []),
    fmpFetch<IFMPIncomeStatement[]>(
      "income-statement",
      ticker
    ).catch(() => []),
  ]);

  const ratios = ratiosRaw[0];
  const incomeStatements = incomeRaw;

  const revenueGrowth = computeCAGR(
    incomeStatements.map((i) => i.revenue).reverse(),
    3
  );

  return {
    ticker,
    companyName,
    peRatio: ratios?.peRatio ?? null,
    revenueGrowth,
    grossMargin: ratios?.grossProfitMargin ?? null,
    debtToEquity: ratios?.debtEquityRatio ?? null,
    sentiment: null,
    momentum: null,
  };
}

/**
 * Computes Compound Annual Growth Rate over the specified number of years.
 */
function computeCAGR(
  values: number[],
  years: number
): number | null {
  if (values.length < 2) return null;
  const startIdx = Math.max(0, values.length - years - 1);
  const startValue = values[startIdx];
  const endValue = values[values.length - 1];

  if (!startValue || startValue <= 0 || !endValue || endValue <= 0) {
    return null;
  }

  const periodsCount = values.length - 1 - startIdx;
  if (periodsCount <= 0) return null;

  return Math.pow(endValue / startValue, 1 / periodsCount) - 1;
}
