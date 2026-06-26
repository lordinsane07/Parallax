import { z } from "zod";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { ResearchState } from "@/lib/agent/state";
import { getLLM } from "@/lib/agent/llm";
import {
  fetchFundamentals,
  fetchRevenueHistory,
  fetchEPSHistory,
} from "@/lib/data/fmp";
import { buildFundamentalsPrompt } from "@/lib/agent/prompts/fundamentals.prompt";

/**
 * Structured output schema for the fundamentals LLM call.
 * Guarantees valid JSON — no regex parsing needed.
 */
const FundamentalsOutputSchema = z.object({
  score: z
    .number()
    .min(1)
    .max(10)
    .describe("Fundamentals score from 1-10"),
  rationale: z
    .string()
    .describe("2-3 sentence explanation of the score, referencing specific metrics"),
  confidence: z
    .number()
    .min(0.5)
    .max(1.0)
    .describe("Confidence in this score from 0.5 to 1.0"),
});

/**
 * Fundamentals research node.
 *
 * 1. Fetches live financial data from FMP
 * 2. Passes raw data to LLM for interpretation and scoring
 * 3. Returns structured fundamentals analysis
 */
export async function fundamentalsNode(
  state: ResearchState
): Promise<Partial<ResearchState>> {
  try {
    const [keyMetrics, revenueHistory, epsHistory] = await Promise.all([
      fetchFundamentals(state.ticker),
      fetchRevenueHistory(state.ticker),
      fetchEPSHistory(state.ticker),
    ]);

    const llm = getLLM();
    const structuredLLM = llm.withStructuredOutput(FundamentalsOutputSchema);

    const result = await structuredLLM.invoke([
      new SystemMessage(
        buildFundamentalsPrompt(state.companyName, state.ticker)
      ),
      new HumanMessage(
        `Here are the raw financial metrics for ${state.companyName} (${state.ticker}):\n\n${JSON.stringify(keyMetrics, null, 2)}\n\nRevenue history (last 5 years): ${JSON.stringify(revenueHistory)}\nEPS history (last 5 years): ${JSON.stringify(epsHistory)}`
      ),
    ]);

    return {
      fundamentals: {
        raw: keyMetrics,
        score: result.score,
        rationale: result.rationale,
        keyMetrics,
        historicalRevenue: revenueHistory,
        historicalEPS: epsHistory,
      },
      streamEvents: [
        {
          node: "fundamentals_analysis",
          status: "done",
          finding: result.rationale,
          score: result.score,
          timestamp: Date.now(),
        },
      ],
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown fundamentals error";
    return {
      errors: [message],
      streamEvents: [
        {
          node: "fundamentals_analysis",
          status: "error",
          finding: `Fundamentals analysis failed: ${message}`,
          score: null,
          timestamp: Date.now(),
        },
      ],
    };
  }
}
