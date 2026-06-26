import { NextRequest, NextResponse } from "next/server";
import { searchTickers } from "@/lib/data/ticker-resolver";

export const runtime = "edge";

/**
 * GET /api/autocomplete?q=...
 *
 * Powers the search bar dropdown.
 * Hits the FMP search endpoint (cached for 24h via ticker-resolver).
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");

  if (!q || q.trim().length < 1) {
    return NextResponse.json({ results: [] });
  }

  try {
    const results = await searchTickers(q);
    return NextResponse.json({ results });
  } catch {
    // Fail silently for autocomplete so the UI doesn't break
    return NextResponse.json({ results: [] });
  }
}
