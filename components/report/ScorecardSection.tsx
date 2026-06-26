"use client";

import { useMemo } from "react";
import type { IScorecardData, ScoreAxis, Verdict } from "@/types";
import { SCORE_AXIS_LABELS, VERDICT_COLORS, VERDICT_LABELS } from "@/types";

interface ScorecardSectionProps {
  scorecard: IScorecardData;
  weights: Record<ScoreAxis, number>;
}

export function ScorecardSection({ scorecard, weights }: ScorecardSectionProps) {
  // Recalculate score based on custom weights
  const { recomputedScore, recomputedVerdict } = useMemo(() => {
    let totalWeight = 0;
    let weightedSum = 0;

    for (const entry of scorecard.scores) {
      const w = weights[entry.axis] ?? 0;
      weightedSum += entry.score * w;
      totalWeight += w;
    }

    const finalScore = totalWeight === 0 ? 5 : weightedSum / totalWeight;

    let verdict: Verdict = "STRONG_PASS";
    if (finalScore >= 8.0) verdict = "STRONG_BUY";
    else if (finalScore >= 6.5) verdict = "BUY";
    else if (finalScore >= 4.5) verdict = "HOLD";
    else if (finalScore >= 3.0) verdict = "PASS";

    return { recomputedScore: finalScore, recomputedVerdict: verdict };
  }, [scorecard, weights]);

  // Use the recomputed verdict color
  const verdictColor = VERDICT_COLORS[recomputedVerdict];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div 
        className="card-elevated flex flex-col md:flex-row items-center justify-between p-8 relative overflow-hidden"
        style={{ borderColor: `${verdictColor}40` }}
      >
        <div 
          className="absolute inset-0 opacity-5 pointer-events-none"
          style={{ background: `radial-gradient(circle at center, ${verdictColor}, transparent 70%)` }}
        />
        
        <div className="z-10 text-center md:text-left mb-6 md:mb-0">
          <h2 className="text-[var(--text-muted)] text-sm uppercase tracking-widest font-semibold mb-1">
            Final Verdict
          </h2>
          <div 
            className="text-4xl md:text-5xl font-bold font-display tracking-tight"
            style={{ color: verdictColor, textShadow: `0 0 20px ${verdictColor}40` }}
          >
            {VERDICT_LABELS[recomputedVerdict]}
          </div>
        </div>

        <div className="z-10 flex flex-col items-center">
          <div className="relative w-32 h-32 flex items-center justify-center">
            <svg className="absolute inset-0 w-full h-full transform -rotate-90">
              <circle
                cx="64" cy="64" r="56"
                fill="none" stroke="var(--bg-tertiary)" strokeWidth="8"
              />
              <circle
                cx="64" cy="64" r="56"
                fill="none" stroke={verdictColor} strokeWidth="8"
                strokeDasharray={`${(recomputedScore / 10) * 351} 351`}
                className="transition-all duration-1000 ease-out"
                strokeLinecap="round"
              />
            </svg>
            <div className="text-3xl font-mono font-bold text-[var(--text-primary)]">
              {recomputedScore.toFixed(1)}
            </div>
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-2 font-mono">
            CONFIDENCE: {(scorecard.overallConfidence * 100).toFixed(0)}%
          </div>
        </div>
      </div>

      {/* Axis Breakdowns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {scorecard.scores.map((entry) => {
          const scorePercent = (entry.score / 10) * 100;
          let barColor = "var(--accent-green)";
          if (entry.score < 4) barColor = "var(--accent-red)";
          else if (entry.score < 7) barColor = "var(--accent-amber)";

          return (
            <div key={entry.axis} className="card bg-[var(--bg-secondary)] border-[var(--border-color)]">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-sm">{SCORE_AXIS_LABELS[entry.axis]}</h3>
                <span className="font-mono text-lg" style={{ color: barColor }}>
                  {entry.score.toFixed(1)}
                </span>
              </div>
              
              <div className="w-full h-2 bg-[var(--bg-tertiary)] rounded-full overflow-hidden mb-4">
                <div 
                  className="h-full rounded-full transition-all duration-1000"
                  style={{ width: `${scorePercent}%`, backgroundColor: barColor }}
                />
              </div>
              
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                {entry.rationale}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
