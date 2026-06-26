import { NextRequest, NextResponse } from "next/server";
import { getResearchRun } from "@/lib/store/research";

export const runtime = "nodejs";

/**
 * GET /api/research/[slug]/report
 *
 * Fetches the complete, final research report JSON.
 * Polled by the frontend once the SSE stream signals completion.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: { slug: string } }
): Promise<NextResponse> {
  try {
    const { slug } = params;
    const run = getResearchRun(slug);

    if (!run) {
      return NextResponse.json(
        { error: "Research report not found" },
        { status: 404 }
      );
    }

    if (run.status === "failed") {
      return NextResponse.json(
        {
          error: "Research agent failed to complete this report",
          errors: run.state.errors,
        },
        { status: 500 }
      );
    }

    if (run.status === "running") {
      return NextResponse.json(
        { error: "Research is still in progress" },
        { status: 425 } // Too Early
      );
    }

    return NextResponse.json({
      slug: run.slug,
      state: run.state,
      createdAt: run.createdAt,
      completedAt: run.completedAt,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
