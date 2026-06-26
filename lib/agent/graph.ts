import { StateGraph, END } from "@langchain/langgraph";
import { ResearchStateAnnotation } from "./state";
import { fundamentalsNode } from "./nodes/fundamentals";
import { newsSentimentNode } from "./nodes/news-sentiment";
import { moatAnalysisNode } from "./nodes/moat-analysis";
import { managementNode } from "./nodes/management";
import { macroFitNode } from "./nodes/macro-fit";
import { peerBenchmarkNode } from "./nodes/peer-benchmark";
import { synthesisNode } from "./nodes/synthesis";
import { devilsAdvocateNode } from "./nodes/devils-advocate";

/**
 * Builds and compiles the Parallax research agent graph.
 *
 * Graph topology:
 *
 *   __start__
 *      │
 *      ├──→ fundamentals ──┐
 *      ├──→ news_sentiment ─┤
 *      ├──→ moat_analysis ──┤
 *      ├──→ management ─────┤──→ synthesis ──→ devils_advocate ──→ END
 *      ├──→ macro_fit ──────┤
 *      └──→ peer_benchmark ─┘
 *
 * The 6 research nodes run in PARALLEL (LangGraph handles this
 * automatically when multiple edges fan out from the same source).
 * Synthesis waits for ALL 6 to complete before running.
 * Devil's advocate runs sequentially after synthesis.
 */
function buildResearchGraph() {
  const graph = new StateGraph(ResearchStateAnnotation)
    /* ── Research Phase (parallel) ───────────────── */
    .addNode("fundamentals_analysis", fundamentalsNode)
    .addNode("news_sentiment", newsSentimentNode)
    .addNode("moat_analysis", moatAnalysisNode)
    .addNode("management", managementNode)
    .addNode("macro_fit", macroFitNode)
    .addNode("peer_benchmark", peerBenchmarkNode)

    /* ── Synthesis Phase (sequential) ────────────── */
    .addNode("synthesis", synthesisNode)

    /* ── Adversarial Phase (sequential) ──────────── */
    .addNode("devils_advocate", devilsAdvocateNode)

    /* ── Entry: fan out to all research nodes ─────── */
    .addEdge("__start__", "fundamentals_analysis")
    .addEdge("__start__", "news_sentiment")
    .addEdge("__start__", "moat_analysis")
    .addEdge("__start__", "management")
    .addEdge("__start__", "macro_fit")
    .addEdge("__start__", "peer_benchmark")

    /* ── All research nodes converge into synthesis ── */
    .addEdge("fundamentals_analysis", "synthesis")
    .addEdge("news_sentiment", "synthesis")
    .addEdge("moat_analysis", "synthesis")
    .addEdge("management", "synthesis")
    .addEdge("macro_fit", "synthesis")
    .addEdge("peer_benchmark", "synthesis")

    /* ── Devil's advocate runs after synthesis ──────── */
    .addEdge("synthesis", "devils_advocate")
    .addEdge("devils_advocate", END);

  return graph.compile();
}

/**
 * Compiled research agent — ready to invoke.
 *
 * Usage:
 * ```ts
 * const result = await researchAgent.invoke({
 *   companyName: "Apple Inc.",
 *   ticker: "AAPL",
 *   sector: "Technology",
 * });
 * ```
 */
export const researchAgent = buildResearchGraph();
