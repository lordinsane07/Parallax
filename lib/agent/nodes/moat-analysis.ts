import { z } from "zod";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { ResearchState } from "@/lib/agent/state";
import { getLLM } from "@/lib/agent/llm";
import { buildMoatPrompt } from "@/lib/agent/prompts/fundamentals.prompt";

/**
 * Structured output schema for moat analysis.
 */
const MoatOutputSchema = z.object({
  score: z
    .number()
    .min(1)
    .max(10)
    .describe("Moat strength score from 1-10"),
  rationale: z
    .string()
    .describe("2-3 sentence explanation of the moat assessment"),
  moatType: z
    .enum([
      "brand",
      "network_effects",
      "cost_advantage",
      "switching_costs",
      "intangible_assets",
      "efficient_scale",
    ])
    .nullable()
    .describe("Primary moat type, or null if no moat"),
  moatStrength: z
    .enum(["none", "narrow", "wide"])
    .describe("Overall moat width"),
  competitiveAdvantages: z
    .array(z.string())
    .describe("List of specific competitive advantages"),
  threats: z
    .array(z.string())
    .describe("List of key threats to the moat"),
});

/**
 * Moat analysis research node.
 *
 * Uses the LLM's knowledge of the company to evaluate competitive
 * positioning using Morningstar's moat framework.
 * No external API call needed — this is pure LLM reasoning.
 */
export async function moatAnalysisNode(
  state: ResearchState
): Promise<Partial<ResearchState>> {
  try {
    const llm = getLLM();
    const structuredLLM = llm.withStructuredOutput(MoatOutputSchema);

    const context = buildContextFromState(state);

    const result = await structuredLLM.invoke([
      new SystemMessage(buildMoatPrompt(state.companyName, state.sector)),
      new HumanMessage(
        `Analyze the competitive moat of ${state.companyName} (${state.ticker}) in the ${state.sector} sector.\n\nAvailable context from other research:\n${context}`
      ),
    ]);

    return {
      moatAnalysis: {
        moatType: result.moatType,
        moatStrength: result.moatStrength,
        score: result.score,
        rationale: result.rationale,
        competitiveAdvantages: result.competitiveAdvantages,
        threats: result.threats,
      },
      streamEvents: [
        {
          node: "moat_analysis",
          status: "done",
          finding: result.rationale,
          score: result.score,
          timestamp: Date.now(),
        },
      ],
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown moat analysis error";
    return {
      errors: [message],
      streamEvents: [
        {
          node: "moat_analysis",
          status: "error",
          finding: `Moat analysis failed: ${message}`,
          score: null,
          timestamp: Date.now(),
        },
      ],
    };
  }
}

/**
 * Builds a concise context string from available state.
 * Since nodes run in parallel, some fields may still be null.
 */
function buildContextFromState(state: ResearchState): string {
  const parts: string[] = [];
  parts.push(`Company: ${state.companyName}`);
  parts.push(`Ticker: ${state.ticker}`);
  parts.push(`Sector: ${state.sector}`);

  if (state.fundamentals) {
    parts.push(
      `Fundamentals: Revenue TTM=${state.fundamentals.raw.revenueTTM}, P/E=${state.fundamentals.raw.peRatio}, Gross Margin=${state.fundamentals.raw.grossMargin}`
    );
  }

  return parts.join("\n");
}
