import type { IStreamEvent } from "@/types";

/**
 * Creates a ReadableStream that emits Server-Sent Events.
 * Used by the SSE route handler to pipe agent events to the client.
 */
export function createSSEStream(): {
  stream: ReadableStream<Uint8Array>;
  send: (event: IStreamEvent) => void;
  close: () => void;
} {
  const encoder = new TextEncoder();
  let controller: ReadableStreamDefaultController<Uint8Array> | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c;
    },
    cancel() {
      controller = null;
    },
  });

  function send(event: IStreamEvent): void {
    if (controller === null) return;
    try {
      const data = `data: ${JSON.stringify(event)}\n\n`;
      controller.enqueue(encoder.encode(data));
    } catch {
      // Stream closed by client — silently ignore
    }
  }

  function close(): void {
    if (controller === null) return;
    try {
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    } catch {
      // Already closed
    }
    controller = null;
  }

  return { stream, send, close };
}

/**
 * Creates standard SSE response headers.
 */
export function sseHeaders(): HeadersInit {
  return {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  };
}

/**
 * Formats a score value to a consistent display string.
 * Returns "N/A" for null/undefined scores.
 */
export function formatScore(score: number | null): string {
  if (score === null) return "N/A";
  return score.toFixed(1);
}

/**
 * Formats large numbers with appropriate suffixes (K, M, B, T).
 */
export function formatCompactNumber(value: number | null): string {
  if (value === null) return "N/A";
  const absValue = Math.abs(value);
  if (absValue >= 1e12) return `${(value / 1e12).toFixed(2)}T`;
  if (absValue >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  if (absValue >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (absValue >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toFixed(2);
}

/**
 * Formats a percentage value consistently.
 */
export function formatPercent(value: number | null): string {
  if (value === null) return "N/A";
  return `${(value * 100).toFixed(1)}%`;
}
