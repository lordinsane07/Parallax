/* ============================================================
   PARALLAX — Shared TypeScript Types
   All type definitions used across the application
   ============================================================ */

// ── Verdict ──────────────────────────────────────────────────

export type Verdict =
  | "STRONG_BUY"
  | "BUY"
  | "HOLD"
  | "PASS"
  | "STRONG_PASS";

export const VERDICT_LABELS: Record<Verdict, string> = {
  STRONG_BUY: "Strong Buy",
  BUY: "Buy",
  HOLD: "Hold",
  PASS: "Pass",
  STRONG_PASS: "Strong Pass",
};

export const VERDICT_COLORS: Record<Verdict, string> = {
  STRONG_BUY: "var(--accent-green)",
  BUY: "#44ee55",
  HOLD: "var(--accent-amber)",
  PASS: "#ff7033",
  STRONG_PASS: "var(--accent-red)",
};

// ── Score Axes ───────────────────────────────────────────────

export type ScoreAxis =
  | "fundamentals"
  | "growth"
  | "moat"
  | "sentiment"
  | "management"
  | "macroFit";

export const SCORE_AXIS_LABELS: Record<ScoreAxis, string> = {
  fundamentals: "Fundamentals",
  growth: "Growth",
  moat: "Competitive Moat",
  sentiment: "Market Sentiment",
  management: "Management Quality",
  macroFit: "Macro Fit",
};

export const DEFAULT_WEIGHTS: Record<ScoreAxis, number> = {
  fundamentals: 0.3,
  growth: 0.25,
  moat: 0.2,
  sentiment: 0.1,
  management: 0.1,
  macroFit: 0.05,
};

// ── Score Data ───────────────────────────────────────────────

export interface IScoreEntry {
  axis: ScoreAxis;
  score: number;
  rationale: string;
  confidence: number;
}

export interface IScorecardData {
  scores: IScoreEntry[];
  overallScore: number;
  overallConfidence: number;
}

// ── Fundamentals ─────────────────────────────────────────────

export interface IKeyMetrics {
  revenueTTM: number | null;
  revenueCAGR3Y: number | null;
  eps: number | null;
  peRatio: number | null;
  psRatio: number | null;
  grossMargin: number | null;
  netMargin: number | null;
  debtToEquity: number | null;
  freeCashFlow: number | null;
  marketCap: number | null;
}

export interface IFundamentalsData {
  raw: IKeyMetrics;
  score: number;
  rationale: string;
  keyMetrics: IKeyMetrics;
  historicalRevenue: ITimeSeriesPoint[];
  historicalEPS: ITimeSeriesPoint[];
}

export interface ITimeSeriesPoint {
  date: string;
  value: number;
}

// ── News Sentiment ───────────────────────────────────────────

export type SentimentLabel = "positive" | "neutral" | "negative";

export interface INewsArticle {
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  sentiment: SentimentLabel;
  relevanceScore: number;
}

export interface INewsSentimentData {
  articles: INewsArticle[];
  overallSentiment: SentimentLabel;
  score: number;
  rationale: string;
}

// ── Moat Analysis ────────────────────────────────────────────

export type MoatType =
  | "brand"
  | "network_effects"
  | "cost_advantage"
  | "switching_costs"
  | "intangible_assets"
  | "efficient_scale";

export interface IMoatData {
  moatType: MoatType | null;
  moatStrength: "none" | "narrow" | "wide";
  score: number;
  rationale: string;
  competitiveAdvantages: string[];
  threats: string[];
}

// ── Management Quality ───────────────────────────────────────

export interface IManagementData {
  ceoName: string;
  ceoTenureYears: number | null;
  capitalAllocationScore: number;
  score: number;
  rationale: string;
  keyDecisions: string[];
}

// ── Macro Fit ────────────────────────────────────────────────

export interface IMacroData {
  sectorOutlook: "bullish" | "neutral" | "bearish";
  tailwinds: string[];
  headwinds: string[];
  score: number;
  rationale: string;
}

// ── Peer Benchmark ───────────────────────────────────────────

export interface IPeerMetrics {
  ticker: string;
  companyName: string;
  peRatio: number | null;
  revenueGrowth: number | null;
  grossMargin: number | null;
  debtToEquity: number | null;
  sentiment: number | null;
  momentum: number | null;
}

export interface IPeerData {
  peers: IPeerMetrics[];
  targetMetrics: IPeerMetrics;
  score: number;
  rationale: string;
}

// ── Thesis ───────────────────────────────────────────────────

export interface IThesisData {
  opportunity: string;
  evidence: string;
  catalyst: string;
  citations: ICitation[];
}

export interface ICitation {
  claim: string;
  source: string;
  url: string | null;
}

// ── Bear Case ────────────────────────────────────────────────

export interface IBearCaseData {
  primaryRisk: string;
  scenarioWhereWrong: string;
  citations: ICitation[];
}

// ── Stream Events ────────────────────────────────────────────

export type NodeName =
  | "fundamentals_analysis"
  | "news_sentiment"
  | "moat_analysis"
  | "management"
  | "macro_fit"
  | "peer_benchmark"
  | "synthesis"
  | "devils_advocate";

export type NodeStatus =
  | "queued"
  | "running"
  | "done"
  | "error";

export interface IStreamEvent {
  node: NodeName;
  status: NodeStatus;
  finding: string;
  score: number | null;
  timestamp: number;
}

// ── Research State ───────────────────────────────────────────

export interface IResearchState {
  companyName: string;
  ticker: string;
  sector: string;

  fundamentals: IFundamentalsData | null;
  newsSentiment: INewsSentimentData | null;
  moatAnalysis: IMoatData | null;
  managementQuality: IManagementData | null;
  macroFit: IMacroData | null;
  peerBenchmark: IPeerData | null;

  scorecard: IScorecardData | null;
  verdict: Verdict | null;
  thesis: IThesisData | null;
  bearCase: IBearCaseData | null;

  errors: string[];
  streamEvents: IStreamEvent[];
}

// ── API Request/Response Types ───────────────────────────────

export interface IResearchStartRequest {
  company: string;
}

export interface IResearchStartResponse {
  slug: string;
  ticker: string;
  companyName: string;
}

export interface IChatRequest {
  message: string;
  history: IChatMessage[];
}

export interface IChatMessage {
  role: "user" | "assistant";
  content: string;
}

// ── Autocomplete ─────────────────────────────────────────────

export interface ITickerSuggestion {
  symbol: string;
  name: string;
  exchange: string;
  type: string;
}

// ── Research Run (in-memory store) ───────────────────────────

export type ResearchRunStatus =
  | "running"
  | "completed"
  | "failed";

export interface IResearchRun {
  slug: string;
  status: ResearchRunStatus;
  state: IResearchState;
  createdAt: number;
  completedAt: number | null;
}
