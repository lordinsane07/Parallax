import { z } from "zod";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { ResearchState } from "@/lib/agent/state";
import { getLLM } from "@/lib/agent/llm";
import {
  fetchPeers,
  fetchPeerMetrics,
  fetchCompanyProfile,
} from "@/lib/data/fmp";
import { buildPeerBenchmarkPrompt } from "@/lib/agent/prompts/fundamentals.prompt";

/**
 * Structured output schema for peer benchmark analysis.
 */
const PeerBenchmarkOutputSchema = z.object({
  score: z
    .number()
    .min(1)
    .max(10)
    .describe("How well the company compares to peers, 1-10"),
  rationale: z
    .string()
    .describe(
      "2-3 sentence explanation of the peer comparison, highlighting where the company excels or lags"
    ),
});

/**
 * Peer benchmark research node.
 *
 * 1. Fetches peer company list from FMP
 * 2. Fetches financial metrics for each peer
 * 3. LLM compares target company against peers
 * 4. Returns structured comparison with radar chart data
 */
export async function peerBenchmarkNode(
  state: ResearchState
): Promise<Partial<ResearchState>> {
  try {
    const [peerTickers] = await Promise.all([
      fetchPeers(state.ticker),
      fetchCompanyProfile(state.ticker),
    ]);

    const targetMetrics = await fetchPeerMetrics(
      state.ticker,
      state.companyName
    );

    const peerMetricsPromises = peerTickers.map(async (ticker) => {
      const profile = await fetchCompanyProfile(ticker);
      return fetchPeerMetrics(ticker, profile?.companyName ?? ticker);
    });

    const peerMetrics = await Promise.all(peerMetricsPromises);

    const comparisonData = formatComparisonForLLM(
      targetMetrics,
      peerMetrics
    );

    const llm = getLLM();
    const structuredLLM = llm.withStructuredOutput(
      PeerBenchmarkOutputSchema
    );

    const result = await structuredLLM.invoke([
      new SystemMessage(
        buildPeerBenchmarkPrompt(state.companyName, state.ticker)
      ),
      new HumanMessage(comparisonData),
    ]);

    return {
      peerBenchmark: {
        peers: peerMetrics,
        targetMetrics,
        score: result.score,
        rationale: result.rationale,
      },
      streamEvents: [
        {
          node: "peer_benchmark",
          status: "done",
          finding: result.rationale,
          score: result.score,
          timestamp: Date.now(),
        },
      ],
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown peer benchmark error";
    return {
      errors: [message],
      streamEvents: [
        {
          node: "peer_benchmark",
          status: "error",
          finding: `Peer benchmark failed: ${message}`,
          score: null,
          timestamp: Date.now(),
        },
      ],
    };
  }
}

/**
 * Formats the comparison data into a readable string for LLM consumption.
 */
function formatComparisonForLLM(
  target: ReturnType<typeof import("@/lib/data/fmp").fetchPeerMetrics> extends Promise<infer T> ? T : never,
  peers: Array<typeof target>
): string {
  const formatMetric = (val: number | null): string =>
    val !== null ? val.toFixed(2) : "N/A";

  let output = `TARGET: ${target.companyName} (${target.ticker})\n`;
  output += `  P/E: ${formatMetric(target.peRatio)}\n`;
  output += `  Revenue Growth: ${formatMetric(target.revenueGrowth)}\n`;
  output += `  Gross Margin: ${formatMetric(target.grossMargin)}\n`;
  output += `  Debt/Equity: ${formatMetric(target.debtToEquity)}\n\n`;

  for (const peer of peers) {
    output += `PEER: ${peer.companyName} (${peer.ticker})\n`;
    output += `  P/E: ${formatMetric(peer.peRatio)}\n`;
    output += `  Revenue Growth: ${formatMetric(peer.revenueGrowth)}\n`;
    output += `  Gross Margin: ${formatMetric(peer.grossMargin)}\n`;
    output += `  Debt/Equity: ${formatMetric(peer.debtToEquity)}\n\n`;
  }

  return output;
}
