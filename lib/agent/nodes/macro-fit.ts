import { z } from "zod";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { ResearchState } from "@/lib/agent/state";
import { getLLM } from "@/lib/agent/llm";
import { buildMacroPrompt } from "@/lib/agent/prompts/fundamentals.prompt";

/**
 * Structured output schema for macro fit analysis.
 */
const MacroOutputSchema = z.object({
  score: z
    .number()
    .min(1)
    .max(10)
    .describe("Macro fit score from 1-10"),
  rationale: z
    .string()
    .describe("2-3 sentence explanation of the macro positioning"),
  sectorOutlook: z
    .enum(["bullish", "neutral", "bearish"])
    .describe("Overall sector macro outlook"),
  tailwinds: z
    .array(z.string())
    .describe("Specific macro factors helping this company"),
  headwinds: z
    .array(z.string())
    .describe("Specific macro factors hurting this company"),
});

/**
 * Macro fit research node.
 *
 * Pure LLM reasoning node — evaluates how well the company
 * is positioned relative to the current macroeconomic environment.
 * No external API call needed.
 */
export async function macroFitNode(
  state: ResearchState
): Promise<Partial<ResearchState>> {
  try {
    const llm = getLLM();
    const structuredLLM = llm.withStructuredOutput(MacroOutputSchema);

    const result = await structuredLLM.invoke([
      new SystemMessage(buildMacroPrompt(state.companyName, state.sector)),
      new HumanMessage(
        `Evaluate the macroeconomic positioning of ${state.companyName} (${state.ticker}) in the ${state.sector} sector.\n\nConsider the current global economic environment, interest rates, sector-specific trends, regulatory landscape, and geopolitical factors.`
      ),
    ]);

    return {
      macroFit: {
        sectorOutlook: result.sectorOutlook,
        tailwinds: result.tailwinds,
        headwinds: result.headwinds,
        score: result.score,
        rationale: result.rationale,
      },
      streamEvents: [
        {
          node: "macro_fit",
          status: "done",
          finding: result.rationale,
          score: result.score,
          timestamp: Date.now(),
        },
      ],
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown macro fit error";
    return {
      errors: [message],
      streamEvents: [
        {
          node: "macro_fit",
          status: "error",
          finding: `Macro fit analysis failed: ${message}`,
          score: null,
          timestamp: Date.now(),
        },
      ],
    };
  }
}
