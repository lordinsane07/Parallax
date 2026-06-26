"use client";

import { useState } from "react";
import useSWR from "swr";
import { Loader2, Download, AlertTriangle } from "lucide-react";
import { ScorecardSection } from "@/components/report/ScorecardSection";
import { PeerRadarChart } from "@/components/report/PeerRadarChart";
import { ContextualChat } from "@/components/report/ContextualChat";
import { WeightPanel } from "@/components/report/WeightPanel";
import { DEFAULT_WEIGHTS, type ScoreAxis, type IResearchState } from "@/types";

const fetcher = (url: string) => fetch(url).then((res) => {
  if (!res.ok) throw new Error("Failed to load report");
  return res.json();
});

export default function ReportPage({ params }: { params: { slug: string } }) {
  const { data, error, isLoading } = useSWR<{ state: IResearchState }>(
    `/api/research/${params.slug}/report`,
    fetcher
  );

  const [weights, setWeights] = useState<Record<ScoreAxis, number>>(DEFAULT_WEIGHTS);

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[var(--accent-cyan)] animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-6">
        <AlertTriangle className="w-12 h-12 text-[var(--accent-red)] mb-4" />
        <h1 className="text-2xl font-bold mb-2">Report Not Found</h1>
        <p className="text-[var(--text-muted)] text-center max-w-md">
          We couldn&apos;t load the research report for this ticker. It may have expired or failed to generate.
        </p>
      </div>
    );
  }

  const { state } = data;

  const handleWeightChange = (axis: ScoreAxis, value: number) => {
    // We don't auto-normalize strictly here to let the user slide smoothly,
    // the ScorecardSection handles calculating the weighted average dynamically.
    setWeights(prev => ({ ...prev, [axis]: value }));
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 pb-8 border-b border-[var(--border-color)]">
        <div>
          <h1 className="text-4xl font-bold font-display tracking-tight text-[var(--text-primary)]">
            {state.companyName}
          </h1>
          <div className="flex items-center gap-3 mt-2 text-[var(--text-muted)]">
            <span className="font-mono text-[var(--accent-cyan)] bg-[var(--accent-cyan)]/10 px-2 py-0.5 rounded text-sm">
              {state.ticker}
            </span>
            <span>•</span>
            <span className="text-sm">{state.sector}</span>
            <span>•</span>
            <span className="text-sm">Generated just now</span>
          </div>
        </div>
        
        <button 
          className="flex items-center gap-2 px-4 py-2 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg text-sm hover:border-[var(--accent-cyan)] transition-colors"
          onClick={() => window.print()}
        >
          <Download className="w-4 h-4" /> Export PDF
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Main Content (Left Column) */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Display Agent Errors if any */}
          {state.errors && state.errors.length > 0 && (
            <div className="card bg-[var(--bg-secondary)] border border-[var(--accent-red)]/50">
              <h2 className="text-lg font-bold mb-3 flex items-center gap-2 text-[var(--accent-red)]">
                <AlertTriangle className="w-5 h-5" /> Partial Data or Research Errors
              </h2>
              <p className="text-sm text-[var(--text-muted)] mb-4">
                Some AI analysts encountered issues while researching this asset. This typically happens for mutual funds, ETFs, or recently listed companies where standard financial data is unavailable.
              </p>
              <ul className="list-disc pl-5 space-y-1 text-xs text-[var(--accent-red)]/80">
                {state.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Scorecard */}
          {state.scorecard && (
            <ScorecardSection scorecard={state.scorecard} weights={weights} />
          )}

          {/* Investment Thesis (Bull Case) */}
          {state.thesis && (
            <section className="card bg-[var(--bg-secondary)] border-[var(--border-color)] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-[var(--accent-green)]" />
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                Investment Thesis (Bull Case)
              </h2>
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">Opportunity</h3>
                  <p className="text-[var(--text-primary)] leading-relaxed">{state.thesis.opportunity}</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">Evidence</h3>
                  <p className="text-[var(--text-primary)] leading-relaxed">{state.thesis.evidence}</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">Catalyst</h3>
                  <p className="text-[var(--text-primary)] leading-relaxed">{state.thesis.catalyst}</p>
                </div>
              </div>
            </section>
          )}

          {/* Devil's Advocate (Bear Case) */}
          {state.bearCase && (
            <section className="card bg-[var(--bg-secondary)] border-[var(--accent-red)]/30 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-[var(--accent-red)] glow-red" />
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-[var(--accent-red)]">
                Devil&apos;s Advocate Stress-test
              </h2>
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--accent-red)]/80 uppercase tracking-wider mb-2">Primary Risk</h3>
                  <p className="text-[var(--text-primary)] leading-relaxed">{state.bearCase.primaryRisk}</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--accent-red)]/80 uppercase tracking-wider mb-2">Scenario Where We&apos;re Wrong</h3>
                  <p className="text-[var(--text-primary)] leading-relaxed">{state.bearCase.scenarioWhereWrong}</p>
                </div>
              </div>
            </section>
          )}

        </div>

        {/* Sidebar (Right Column) */}
        <div className="lg:col-span-4 space-y-8">
          
          <WeightPanel 
            weights={weights} 
            onChange={handleWeightChange} 
            onReset={() => setWeights(DEFAULT_WEIGHTS)} 
          />

          {state.peerBenchmark && state.peerBenchmark.peers.length > 0 && (
            <div className="card bg-[var(--bg-secondary)] border-[var(--border-color)]">
              <h3 className="font-semibold mb-2">Peer Benchmarking</h3>
              <p className="text-xs text-[var(--text-muted)] mb-4">
                Relative performance across key metrics. Outer edge represents stronger positioning.
              </p>
              <PeerRadarChart 
                target={state.peerBenchmark.targetMetrics}
                peers={state.peerBenchmark.peers}
              />
            </div>
          )}

          <ContextualChat slug={params.slug} />

        </div>
      </div>
    </div>
  );
}
