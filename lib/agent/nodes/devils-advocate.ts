import { z } from "zod";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { ResearchState } from "@/lib/agent/state";
import { getLLM } from "@/lib/agent/llm";
import { buildDevilsAdvocatePrompt } from "@/lib/agent/prompts/synthesis.prompt";
import { VERDICT_LABELS } from "@/types";

/**
 * Structured output schema for the devil's advocate node.
 */
const DevilsAdvocateOutputSchema = z.object({
  primaryRisk: z
    .string()
    .describe(
      "The single biggest risk to the investment thesis — specific, not generic"
    ),
  scenarioWhereWrong: z
    .string()
    .describe(
      "The specific scenario where the recommendation turns out to be wrong"
    ),
  citations: z
    .array(
      z.object({
        claim: z.string(),
        source: z.string(),
        url: z.string().nullable(),
      })
    )
    .optional()
    .default([])
    .describe("Source citations for bear case claims. ALWAYS include this field. If none, return an empty array []"),
});

/**
 * Devil's advocate research node.
 *
 * Runs AFTER synthesis — deliberately constructs the strongest
 * bear case against the recommendation. This is what a real
 * investment committee does.
 *
 * Takes the full research context + bull case thesis and
 * argues against it with specific, company-level risks.
 */
export async function devilsAdvocateNode(
  state: ResearchState
): Promise<Partial<ResearchState>> {
  try {
    const verdictLabel = state.verdict
      ? VERDICT_LABELS[state.verdict]
      : "Hold";

    const llm = getLLM();
    const structuredLLM = llm.withStructuredOutput(
      DevilsAdvocateOutputSchema
    );

    const context = buildBearCaseContext(state);

    const result = await structuredLLM.invoke([
      new SystemMessage(
        buildDevilsAdvocatePrompt(state.companyName, verdictLabel)
      ),
      new HumanMessage(context),
    ]);

    return {
      bearCase: {
        primaryRisk: result.primaryRisk,
        scenarioWhereWrong: result.scenarioWhereWrong,
        citations: result.citations ?? [],
      },
      streamEvents: [
        {
          node: "devils_advocate",
          status: "done",
          finding: `Bear case: ${result.primaryRisk.slice(0, 120)}...`,
          score: null,
          timestamp: Date.now(),
        },
      ],
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unknown devil's advocate error";
    return {
      errors: [message],
      streamEvents: [
        {
          node: "devils_advocate",
          status: "error",
          finding: `Devil's advocate failed: ${message}`,
          score: null,
          timestamp: Date.now(),
        },
      ],
    };
  }
}

/**
 * Builds the full context for the bear case analysis.
 * Includes all research findings plus the bull case thesis.
 */
function buildBearCaseContext(state: ResearchState): string {
  const parts: string[] = [];

  parts.push(`Company: ${state.companyName} (${state.ticker})`);
  parts.push(`Sector: ${state.sector}`);

  if (state.verdict) {
    parts.push(`Current Recommendation: ${VERDICT_LABELS[state.verdict]}`);
  }

  if (state.scorecard) {
    parts.push(
      `Overall Score: ${state.scorecard.overallScore.toFixed(1)}/10`
    );
    parts.push("Scorecard:");
    for (const score of state.scorecard.scores) {
      parts.push(`  ${score.axis}: ${score.score}/10 — ${score.rationale}`);
    }
  }

  if (state.thesis) {
    parts.push(`\n--- BULL CASE THESIS ---`);
    parts.push(`Opportunity: ${state.thesis.opportunity}`);
    parts.push(`Evidence: ${state.thesis.evidence}`);
    parts.push(`Catalyst: ${state.thesis.catalyst}`);
  }

  if (state.moatAnalysis) {
    parts.push(`\nMoat Threats: ${state.moatAnalysis.threats.join(", ")}`);
  }

  if (state.macroFit) {
    parts.push(`Headwinds: ${state.macroFit.headwinds.join(", ")}`);
  }

  if (state.fundamentals) {
    parts.push(
      `D/E Ratio: ${state.fundamentals.raw.debtToEquity ?? "N/A"}`
    );
  }

  return parts.join("\n");
}
