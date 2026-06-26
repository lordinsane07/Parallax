import { NextRequest, NextResponse } from "next/server";
import { researchStartSchema } from "@/lib/utils/validation";
import { resolveToTicker, tickerToSlug } from "@/lib/data/ticker-resolver";
import { fetchCompanyProfile } from "@/lib/data/fmp";
import {
  setResearchRun,
  emitStreamEvent,
  updateResearchRun,
} from "@/lib/store/research";
import { researchAgent } from "@/lib/agent/graph";
import type { IResearchRun, IStreamEvent, NodeName } from "@/types";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * POST /api/research/start
 *
 * Kicks off a new research run:
 * 1. Validates the company name input
 * 2. Resolves company name → ticker symbol
 * 3. Creates a research run in the in-memory store
 * 4. Starts the LangGraph agent in the background
 * 5. Returns the slug for the client to connect to SSE
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = researchStartSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues?.[0]?.message ?? "Invalid input",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    const { company } = parsed.data;

    const tickerResult = await resolveToTicker(company);

    if (!tickerResult) {
      return NextResponse.json(
        {
          error: `We couldn't find "${company}". Try entering the stock ticker directly (e.g., RELIANCE.NS for Reliance Industries).`,
          code: "COMPANY_NOT_FOUND",
        },
        { status: 404 }
      );
    }

    const profile = await fetchCompanyProfile(tickerResult.symbol);
    const companyName = profile?.companyName ?? tickerResult.name;
    const sector = profile?.sector ?? "Unknown";
    const slug = tickerToSlug(tickerResult.symbol);

    const run: IResearchRun = {
      slug,
      status: "running",
      state: {
        companyName,
        ticker: tickerResult.symbol,
        sector,
        fundamentals: null,
        newsSentiment: null,
        moatAnalysis: null,
        managementQuality: null,
        macroFit: null,
        peerBenchmark: null,
        scorecard: null,
        verdict: null,
        thesis: null,
        bearCase: null,
        errors: [],
        streamEvents: [],
      },
      createdAt: Date.now(),
      completedAt: null,
    };

    setResearchRun(slug, run);

    emitInitialEvents(slug);

    runAgentInBackground(slug, companyName, tickerResult.symbol, sector);

    return NextResponse.json({
      slug,
      ticker: tickerResult.symbol,
      companyName,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: message, code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

/**
 * Emits initial "queued" events for all 6 research nodes.
 * The client sees all nodes appear immediately in the step tracker.
 */
function emitInitialEvents(slug: string): void {
  const nodes: NodeName[] = [
    "fundamentals_analysis",
    "news_sentiment",
    "moat_analysis",
    "management",
    "macro_fit",
    "peer_benchmark",
  ];

  for (const node of nodes) {
    const event: IStreamEvent = {
      node,
      status: "queued",
      finding: "",
      score: null,
      timestamp: Date.now(),
    };
    emitStreamEvent(slug, event);
  }
}

/**
 * Starts the LangGraph agent as a fire-and-forget background task.
 * The agent writes results to the in-memory store as it progresses.
 * SSE listeners are notified in real-time via emitStreamEvent.
 */
function runAgentInBackground(
  slug: string,
  companyName: string,
  ticker: string,
  sector: string
): void {
  const nodeNames: NodeName[] = [
    "fundamentals_analysis",
    "news_sentiment",
    "moat_analysis",
    "management",
    "macro_fit",
    "peer_benchmark",
  ];

  for (const node of nodeNames) {
    emitStreamEvent(slug, {
      node,
      status: "running",
      finding: `Analyzing ${node.replace(/_/g, " ")}...`,
      score: null,
      timestamp: Date.now(),
    });
  }

  researchAgent
    .invoke({
      companyName,
      ticker,
      sector,
    })
    .then((finalState) => {
      updateResearchRun(slug, {
        status: "completed",
        state: {
          companyName,
          ticker,
          sector,
          fundamentals: finalState.fundamentals,
          newsSentiment: finalState.newsSentiment,
          moatAnalysis: finalState.moatAnalysis,
          managementQuality: finalState.managementQuality,
          macroFit: finalState.macroFit,
          peerBenchmark: finalState.peerBenchmark,
          scorecard: finalState.scorecard,
          verdict: finalState.verdict,
          thesis: finalState.thesis,
          bearCase: finalState.bearCase,
          errors: finalState.errors,
          streamEvents: finalState.streamEvents,
        },
        completedAt: Date.now(),
      });

      emitStreamEvent(slug, {
        node: "devils_advocate",
        status: "done",
        finding: "Research complete",
        score: null,
        timestamp: Date.now(),
      });
    })
    .catch((error: unknown) => {
      const message =
        error instanceof Error ? error.message : "Agent execution failed";

      updateResearchRun(slug, {
        status: "failed",
        completedAt: Date.now(),
      });

      emitStreamEvent(slug, {
        node: "synthesis",
        status: "error",
        finding: message,
        score: null,
        timestamp: Date.now(),
      });
    });
}
