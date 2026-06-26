import { z } from "zod";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { ResearchState } from "@/lib/agent/state";
import { getLLM } from "@/lib/agent/llm";
import { fetchCompanyProfile } from "@/lib/data/fmp";
import { buildManagementPrompt } from "@/lib/agent/prompts/fundamentals.prompt";

/**
 * Structured output schema for management quality analysis.
 */
const ManagementOutputSchema = z.object({
  score: z
    .number()
    .min(1)
    .max(10)
    .describe("Management quality score from 1-10"),
  rationale: z
    .string()
    .describe("2-3 sentence explanation of the management assessment"),
  ceoName: z
    .string()
    .describe("Name of the current CEO"),
  ceoTenureYears: z
    .number()
    .nullable()
    .describe("Estimated years the current CEO has been in the role"),
  capitalAllocationScore: z
    .number()
    .min(1)
    .max(10)
    .describe("How well management allocates capital, 1-10"),
  keyDecisions: z
    .array(z.string())
    .describe("2-3 notable recent strategic decisions by management"),
});

/**
 * Management quality research node.
 *
 * 1. Fetches CEO info from company profile (FMP)
 * 2. LLM evaluates management based on public knowledge + available data
 * 3. Returns structured management quality assessment
 */
export async function managementNode(
  state: ResearchState
): Promise<Partial<ResearchState>> {
  try {
    const profile = await fetchCompanyProfile(state.ticker);
    const ceoFromProfile = profile?.ceo ?? "Unknown";

    const llm = getLLM();
    const structuredLLM = llm.withStructuredOutput(ManagementOutputSchema);

    const result = await structuredLLM.invoke([
      new SystemMessage(buildManagementPrompt(state.companyName)),
      new HumanMessage(
        `Evaluate the management quality of ${state.companyName} (${state.ticker}).\n\nKnown CEO: ${ceoFromProfile}\nSector: ${state.sector}\n\nBase your assessment on publicly available information about leadership, capital allocation decisions, and corporate governance.`
      ),
    ]);

    return {
      managementQuality: {
        ceoName: result.ceoName,
        ceoTenureYears: result.ceoTenureYears,
        capitalAllocationScore: result.capitalAllocationScore,
        score: result.score,
        rationale: result.rationale,
        keyDecisions: result.keyDecisions,
      },
      streamEvents: [
        {
          node: "management",
          status: "done",
          finding: result.rationale,
          score: result.score,
          timestamp: Date.now(),
        },
      ],
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown management error";
    return {
      errors: [message],
      streamEvents: [
        {
          node: "management",
          status: "error",
          finding: `Management analysis failed: ${message}`,
          score: null,
          timestamp: Date.now(),
        },
      ],
    };
  }
}
