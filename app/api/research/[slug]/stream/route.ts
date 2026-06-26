import { NextRequest } from "next/server";
import { getResearchRun, addStreamListener } from "@/lib/store/research";
import { createSSEStream, sseHeaders } from "@/lib/utils/stream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/research/[slug]/stream
 *
 * Establishes a Server-Sent Events (SSE) connection.
 * Streams real-time node updates from the LangGraph agent to the client.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const { slug } = params;

  // 1. Verify the run exists
  const run = getResearchRun(slug);
  if (!run) {
    return new Response("Not found", { status: 404 });
  }

  // 2. Setup the SSE stream from our util
  const { stream, send, close } = createSSEStream();

  // 3. Immediately catch the client up with any events that already happened
  for (const event of run.state.streamEvents) {
    send(event);
  }

  // 4. If the run is already finished, send [DONE] and close
  if (run.status === "completed" || run.status === "failed") {
    close();
    return new Response(stream, { headers: sseHeaders() });
  }

  // 5. Otherwise, subscribe to new events in real-time
  const unsubscribe = addStreamListener(slug, (event) => {
    send(event);
    
    // When the final node finishes, close the stream after a tiny buffer
    if (
      event.node === "devils_advocate" &&
      (event.status === "done" || event.status === "error")
    ) {
      setTimeout(() => close(), 500);
    }
  });

  // 6. Handle client disconnect
  request.signal.addEventListener("abort", () => {
    unsubscribe();
    close();
  });

  return new Response(stream, { headers: sseHeaders() });
}
