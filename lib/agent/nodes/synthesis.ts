import { z } from "zod";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { ResearchState } from "@/lib/agent/state";
import { getLLM } from "@/lib/agent/llm";
import { buildSynthesisPrompt } from "@/lib/agent/prompts/synthesis.prompt";
import type { Verdict, IScoreEntry, ScoreAxis } from "@/types";
import { DEFAULT_WEIGHTS } from "@/types";

/**
 * Structured output schema for the synthesis node.
 */
const SynthesisOutputSchema = z.object({
  scores: z
    .array(
      z.object({
        axis: z.enum([
          "fundamentals",
          "growth",
          "moat",
          "sentiment",
          "management",
          "macroFit",
        ]),
        score: z.number().min(1).max(10),
        rationale: z.string(),
        confidence: z.number().min(0.5).max(1.0),
      })
    )
    .describe("Scores for each of the 6 axes"),
  thesis: z.object({
    opportunity: z
      .string()
      .describe("What makes this an attractive investment"),
    evidence: z
      .string()
      .describe("What data supports this thesis, with specific metrics"),
    catalyst: z
      .string()
      .describe("What near-term event could unlock value"),
  }),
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
    .describe("Source citations for factual claims in the thesis. ALWAYS include this field. If none, return an empty array []"),
});

/**
 * Synthesis node — the brain of the research agent.
 *
 * Waits for all 6 parallel research nodes to complete,
 * then synthesizes their findings into:
 * 1. A 6-axis scorecard with confidence intervals
 * 2. An overall weighted score and verdict
 * 3. A structured investment thesis (bull case)
 */
export async function synthesisNode(
  state: ResearchState
): Promise<Partial<ResearchState>> {
  try {
    const researchSummary = buildResearchSummary(state);

    const llm = getLLM();
    const structuredLLM = llm.withStructuredOutput(SynthesisOutputSchema);

    const result = await structuredLLM.invoke([
      new SystemMessage(
        buildSynthesisPrompt(state.companyName, state.ticker)
      ),
      new HumanMessage(
        `Here are the findings from all 6 research analysts:\n\n${researchSummary}\n\nSynthesize these into a scorecard, verdict, and investment thesis.`
      ),
    ]);

    const scores: IScoreEntry[] = result.scores.map((s) => ({
      axis: s.axis as ScoreAxis,
      score: s.score,
      rationale: s.rationale,
      confidence: s.confidence,
    }));

    const overallScore = computeWeightedScore(scores);
    const overallConfidence = computeAverageConfidence(scores);
    const verdict = scoreToVerdict(overallScore);

    return {
      scorecard: {
        scores,
        overallScore,
        overallConfidence,
      },
      verdict,
      thesis: {
        opportunity: result.thesis.opportunity,
        evidence: result.thesis.evidence,
        catalyst: result.thesis.catalyst,
        citations: result.citations ?? [],
      },
      streamEvents: [
        {
          node: "synthesis",
          status: "done",
          finding: `Verdict: ${verdict} (${overallScore.toFixed(1)}/10, ${(overallConfidence * 100).toFixed(0)}% confidence)`,
          score: overallScore,
          timestamp: Date.now(),
        },
      ],
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown synthesis error";
    return {
      errors: [message],
      streamEvents: [
        {
          node: "synthesis",
          status: "error",
          finding: `Synthesis failed: ${message}`,
          score: null,
          timestamp: Date.now(),
        },
      ],
    };
  }
}

/**
 * Computes the weighted overall score from individual axis scores.
 */
function computeWeightedScore(scores: IScoreEntry[]): number {
  let totalWeight = 0;
  let weightedSum = 0;

  for (const entry of scores) {
    const weight = DEFAULT_WEIGHTS[entry.axis] ?? 0;
    weightedSum += entry.score * weight;
    totalWeight += weight;
  }

  if (totalWeight === 0) return 5;
  return weightedSum / totalWeight;
}

/**
 * Computes the average confidence across all axes.
 */
function computeAverageConfidence(scores: IScoreEntry[]): number {
  if (scores.length === 0) return 0.5;
  const sum = scores.reduce((acc, s) => acc + s.confidence, 0);
  return sum / scores.length;
}

/**
 * Maps a numerical score to a verdict category.
 */
function scoreToVerdict(score: number): Verdict {
  if (score >= 8.0) return "STRONG_BUY";
  if (score >= 6.5) return "BUY";
  if (score >= 4.5) return "HOLD";
  if (score >= 3.0) return "PASS";
  return "STRONG_PASS";
}

/**
 * Builds a structured summary of all research node findings
 * for the LLM to synthesize.
 */
function buildResearchSummary(state: ResearchState): string {
  const sections: string[] = [];

  if (state.fundamentals) {
    sections.push(
      `## Fundamentals Analysis\nScore: ${state.fundamentals.score}/10\nRationale: ${state.fundamentals.rationale}\nKey Metrics: Revenue TTM=${state.fundamentals.raw.revenueTTM}, P/E=${state.fundamentals.raw.peRatio}, Gross Margin=${state.fundamentals.raw.grossMargin}, D/E=${state.fundamentals.raw.debtToEquity}`
    );
  } else {
    sections.push(
      "## Fundamentals Analysis\n⚠ Data unavailable — fundamentals node failed"
    );
  }

  if (state.newsSentiment) {
    sections.push(
      `## News Sentiment\nScore: ${state.newsSentiment.score}/10\nOverall: ${state.newsSentiment.overallSentiment}\nRationale: ${state.newsSentiment.rationale}`
    );
  } else {
    sections.push(
      "## News Sentiment\n⚠ Data unavailable — sentiment node failed"
    );
  }

  if (state.moatAnalysis) {
    sections.push(
      `## Moat Analysis\nScore: ${state.moatAnalysis.score}/10\nMoat: ${state.moatAnalysis.moatStrength} (${state.moatAnalysis.moatType ?? "none"})\nRationale: ${state.moatAnalysis.rationale}\nAdvantages: ${state.moatAnalysis.competitiveAdvantages.join(", ")}\nThreats: ${state.moatAnalysis.threats.join(", ")}`
    );
  } else {
    sections.push(
      "## Moat Analysis\n⚠ Data unavailable — moat node failed"
    );
  }

  if (state.managementQuality) {
    sections.push(
      `## Management Quality\nScore: ${state.managementQuality.score}/10\nCEO: ${state.managementQuality.ceoName} (${state.managementQuality.ceoTenureYears ?? "?"} years)\nRationale: ${state.managementQuality.rationale}`
    );
  } else {
    sections.push(
      "## Management Quality\n⚠ Data unavailable — management node failed"
    );
  }

  if (state.macroFit) {
    sections.push(
      `## Macro Fit\nScore: ${state.macroFit.score}/10\nOutlook: ${state.macroFit.sectorOutlook}\nRationale: ${state.macroFit.rationale}\nTailwinds: ${state.macroFit.tailwinds.join(", ")}\nHeadwinds: ${state.macroFit.headwinds.join(", ")}`
    );
  } else {
    sections.push(
      "## Macro Fit\n⚠ Data unavailable — macro node failed"
    );
  }

  if (state.peerBenchmark) {
    sections.push(
      `## Peer Benchmark\nScore: ${state.peerBenchmark.score}/10\nRationale: ${state.peerBenchmark.rationale}\nPeers: ${state.peerBenchmark.peers.map((p) => p.ticker).join(", ")}`
    );
  } else {
    sections.push(
      "## Peer Benchmark\n⚠ Data unavailable — peer node failed"
    );
  }

  if (state.errors.length > 0) {
    sections.push(
      `## Known Issues\n${state.errors.map((e) => `- ${e}`).join("\n")}`
    );
  }

  return sections.join("\n\n");
}
