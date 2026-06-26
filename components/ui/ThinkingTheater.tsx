"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Loader2, XCircle } from "lucide-react";
import clsx from "clsx";
import type { IStreamEvent, NodeName, NodeStatus } from "@/types";

interface ThinkingTheaterProps {
  slug: string;
}

const NODES: { id: NodeName; label: string }[] = [
  { id: "fundamentals_analysis", label: "Fundamental Analysis" },
  { id: "news_sentiment", label: "Market Sentiment" },
  { id: "moat_analysis", label: "Competitive Moat" },
  { id: "management", label: "Management Quality" },
  { id: "macro_fit", label: "Macroeconomic Fit" },
  { id: "peer_benchmark", label: "Peer Benchmarking" },
  { id: "synthesis", label: "Investment Synthesis" },
  { id: "devils_advocate", label: "Devil's Advocate Stress-test" },
];

export function ThinkingTheater({ slug }: ThinkingTheaterProps) {
  const router = useRouter();
  const [nodeStates, setNodeStates] = useState<Record<NodeName, IStreamEvent | null>>(() => {
    const init = {} as Record<NodeName, IStreamEvent | null>;
    for (const node of NODES) {
      init[node.id] = null;
    }
    return init;
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let es: EventSource | null = null;
    let redirectTimer: NodeJS.Timeout;

    try {
      es = new EventSource(`/api/research/${slug}/stream`);

      es.onmessage = (event) => {
        if (event.data === "[DONE]") {
          es?.close();
          return;
        }

        try {
          const parsed = JSON.parse(event.data) as IStreamEvent;
          setNodeStates((prev) => ({
            ...prev,
            [parsed.node]: parsed,
          }));

          // Redirect to report when the final node completes
          if (
            parsed.node === "devils_advocate" &&
            (parsed.status === "done" || parsed.status === "error")
          ) {
            es?.close();
            // Short delay so user can see it finished
            redirectTimer = setTimeout(() => {
              router.push(`/report/${slug}`);
            }, 1000);
          }
        } catch (e) {
          console.error("Failed to parse SSE event", e);
        }
      };

      es.onerror = () => {
        // SSE often fires onerror when the connection is cleanly closed
        // We only show an error if it happens before completion
        setError("Connection lost. Reconnecting...");
        // Browser will auto-reconnect SSE, so we don't need to manually recreate
      };
    } catch (e) {
      setError("Failed to connect to research agent.");
    }

    return () => {
      es?.close();
      clearTimeout(redirectTimer);
    };
  }, [slug, router]);

  return (
    <div className="w-full max-w-3xl mx-auto mt-12 p-8 card-elevated rounded-2xl relative overflow-hidden">
      {/* Decorative pulse line */}
      <div className="absolute left-[39px] top-12 bottom-12 w-0.5 bg-[var(--border-color)]">
        <div className="absolute top-0 left-0 w-full h-1/3 bg-gradient-to-b from-transparent via-[var(--accent-cyan)] to-transparent opacity-50 animate-thread-draw" />
      </div>

      <div className="mb-8">
        <h2 className="text-2xl font-bold font-display flex items-center gap-3">
          <Loader2 className="w-6 h-6 text-[var(--accent-cyan)] animate-spin" />
          Agentic Analysis in Progress
        </h2>
        <p className="text-[var(--text-muted)] mt-2">
          Parallax is deploying 6 parallel analysts to evaluate the company.
        </p>
        {error && (
          <p className="text-[var(--accent-red)] text-sm mt-2">{error}</p>
        )}
      </div>

      <div className="space-y-6 relative z-10">
        {NODES.map((node) => {
          const state = nodeStates[node.id];
          const status: NodeStatus = state?.status || "queued";
          
          return (
            <div
              key={node.id}
              className={clsx(
                "flex items-start gap-4 transition-all duration-500",
                status === "queued" && "opacity-40 grayscale",
                status === "running" && "opacity-100",
                status === "done" && "opacity-100",
                status === "error" && "opacity-100"
              )}
            >
              <div className="relative z-10 bg-[var(--bg-primary)] p-1 rounded-full">
                {status === "queued" && <Circle className="w-6 h-6 text-[var(--text-muted)]" />}
                {status === "running" && <Loader2 className="w-6 h-6 text-[var(--accent-cyan)] animate-spin" />}
                {status === "done" && <CheckCircle2 className="w-6 h-6 text-[var(--accent-green)] glow-green" />}
                {status === "error" && <XCircle className="w-6 h-6 text-[var(--accent-red)]" />}
              </div>
              
              <div className="flex-1 pt-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-[var(--text-primary)]">
                    {node.label}
                  </h4>
                  {state?.score !== null && state?.score !== undefined && (
                    <span className="text-sm font-mono text-[var(--accent-cyan)]">
                      Score: {state.score.toFixed(1)}
                    </span>
                  )}
                </div>
                <p className="text-sm text-[var(--text-muted)] mt-1 animate-fade-in min-h-[20px]">
                  {state?.finding || (status === "running" ? "Analyzing..." : "Waiting...")}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
