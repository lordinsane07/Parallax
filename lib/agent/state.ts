import { Annotation } from "@langchain/langgraph";
import type {
  IFundamentalsData,
  INewsSentimentData,
  IMoatData,
  IManagementData,
  IMacroData,
  IPeerData,
  IScorecardData,
  IThesisData,
  IBearCaseData,
  IStreamEvent,
  Verdict,
} from "@/types";

/**
 * LangGraph state annotation for the research agent.
 *
 * Channels define how concurrent node outputs are merged:
 * - Scalar values use "last write wins" (default)
 * - `errors` and `streamEvents` use reducer functions that
 *   concatenate arrays, so parallel nodes can all append
 *   without overwriting each other.
 */
export const ResearchStateAnnotation = Annotation.Root({
  /* ── Inputs (set once at start) ──────────────────── */
  companyName: Annotation<string>({
    reducer: (_prev, next) => next,
    default: () => "",
  }),
  ticker: Annotation<string>({
    reducer: (_prev, next) => next,
    default: () => "",
  }),
  sector: Annotation<string>({
    reducer: (_prev, next) => next,
    default: () => "",
  }),

  /* ── Node Outputs (each written by one node) ─────── */
  fundamentals: Annotation<IFundamentalsData | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  newsSentiment: Annotation<INewsSentimentData | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  moatAnalysis: Annotation<IMoatData | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  managementQuality: Annotation<IManagementData | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  macroFit: Annotation<IMacroData | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  peerBenchmark: Annotation<IPeerData | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),

  /* ── Synthesis Outputs ───────────────────────────── */
  scorecard: Annotation<IScorecardData | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  verdict: Annotation<Verdict | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  thesis: Annotation<IThesisData | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  bearCase: Annotation<IBearCaseData | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),

  /* ── Meta (append-only channels) ─────────────────── */
  errors: Annotation<string[]>({
    reducer: (prev, next) => [...prev, ...next],
    default: () => [],
  }),
  streamEvents: Annotation<IStreamEvent[]>({
    reducer: (prev, next) => [...prev, ...next],
    default: () => [],
  }),
});

/**
 * Inferred type of the full research state.
 * Use this throughout node functions and API handlers.
 */
export type ResearchState = typeof ResearchStateAnnotation.State;
