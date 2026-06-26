import { NextRequest, NextResponse } from "next/server";
import { getResearchRun } from "@/lib/store/research";
import { getLLM } from "@/lib/agent/llm";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * POST /api/research/[slug]/chat
 *
 * Allows the user to ask follow-up questions about the generated research report.
 * Provides the LLM with the full context of the report to answer questions accurately.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string } }
): Promise<NextResponse> {
  try {
    const { slug } = params;
    const body: unknown = await request.json();
    
    if (typeof body !== "object" || body === null || !("query" in body) || typeof body.query !== "string") {
      return NextResponse.json({ error: "Invalid query" }, { status: 400 });
    }
    
    const query = body.query.trim();
    if (!query) {
      return NextResponse.json({ error: "Query cannot be empty" }, { status: 400 });
    }

    const run = getResearchRun(slug);
    if (!run || run.status !== "completed") {
      return NextResponse.json(
        { error: "Research report not available for chat" },
        { status: 404 }
      );
    }

    const state = run.state;
    const context = buildChatContext(state);

    const systemPrompt = `You are Parallax, an AI investment research assistant. You have just completed a deep-dive research report on ${state.companyName} (${state.ticker}).

The user will ask you follow-up questions about the company. Answer directly, clearly, and concisely based ONLY on the provided research context and your general financial knowledge.

If the research context does not contain the specific answer, state that clearly, but offer the closest relevant insight from the report.
Maintain a professional, objective financial analyst tone. Do not use markdown headers unless necessary for structure. Use bullet points for readability when listing items.

--- RESEARCH REPORT CONTEXT ---
${context}`;

    const llm = getLLM();
    const parser = new StringOutputParser();
    const chain = llm.pipe(parser);

    const response = await chain.invoke([
      new SystemMessage(systemPrompt),
      new HumanMessage(query),
    ]);

    return NextResponse.json({ response });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Chat failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * Builds a dense text representation of the research report to inject into the LLM prompt.
 */
function buildChatContext(state: ReturnType<typeof getResearchRun> extends infer R ? (R extends {state: infer S} ? S : never) : never): string {
  const parts: string[] = [];
  
  parts.push(`Company: ${state.companyName} (${state.ticker})`);
  parts.push(`Sector: ${state.sector}`);
  
  if (state.scorecard) {
    parts.push(`\nVERDICT: ${state.verdict} (Score: ${state.scorecard.overallScore.toFixed(1)}/10)`);
    parts.push("Axis Scores:");
    state.scorecard.scores.forEach(s => {
      parts.push(`- ${s.axis}: ${s.score}/10. ${s.rationale}`);
    });
  }
  
  if (state.thesis) {
    parts.push(`\nBULL CASE THESIS:`);
    parts.push(`Opportunity: ${state.thesis.opportunity}`);
    parts.push(`Evidence: ${state.thesis.evidence}`);
    parts.push(`Catalyst: ${state.thesis.catalyst}`);
  }
  
  if (state.bearCase) {
    parts.push(`\nBEAR CASE (DEVIL'S ADVOCATE):`);
    parts.push(`Primary Risk: ${state.bearCase.primaryRisk}`);
    parts.push(`Scenario Where Wrong: ${state.bearCase.scenarioWhereWrong}`);
  }
  
  if (state.fundamentals) {
    parts.push(`\nFUNDAMENTALS:`);
    const f = state.fundamentals.raw;
    parts.push(`Revenue TTM: ${f.revenueTTM}, P/E: ${f.peRatio}, Gross Margin: ${f.grossMargin}, Debt/Equity: ${f.debtToEquity}`);
    parts.push(state.fundamentals.rationale);
  }
  
  if (state.moatAnalysis) {
    parts.push(`\nMOAT ANALYSIS:`);
    parts.push(`Strength: ${state.moatAnalysis.moatStrength}, Type: ${state.moatAnalysis.moatType}`);
    parts.push(`Advantages: ${state.moatAnalysis.competitiveAdvantages.join(", ")}`);
    parts.push(`Threats: ${state.moatAnalysis.threats.join(", ")}`);
  }
  
  if (state.macroFit) {
    parts.push(`\nMACRO FIT:`);
    parts.push(`Outlook: ${state.macroFit.sectorOutlook}`);
    parts.push(`Tailwinds: ${state.macroFit.tailwinds.join(", ")}`);
    parts.push(`Headwinds: ${state.macroFit.headwinds.join(", ")}`);
  }
  
  if (state.peerBenchmark) {
    parts.push(`\nPEER COMPARISON:`);
    parts.push(state.peerBenchmark.rationale);
    parts.push(`Peers analyzed: ${state.peerBenchmark.peers.map(p => p.ticker).join(", ")}`);
  }
  
  return parts.join("\n");
}
