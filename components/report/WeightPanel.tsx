"use client";

import { SlidersHorizontal } from "lucide-react";
import { SCORE_AXIS_LABELS, type ScoreAxis } from "@/types";

interface WeightPanelProps {
  weights: Record<ScoreAxis, number>;
  onChange: (axis: ScoreAxis, value: number) => void;
  onReset: () => void;
}

export function WeightPanel({ weights, onChange, onReset }: WeightPanelProps) {
  return (
    <div className="card bg-[var(--bg-secondary)] border-[var(--border-color)]">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-semibold flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[var(--accent-cyan)]" />
          Custom Weighting
        </h3>
        <button 
          onClick={onReset}
          className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
        >
          Reset to Defaults
        </button>
      </div>

      <div className="space-y-4">
        {(Object.keys(weights) as ScoreAxis[]).map((axis) => (
          <div key={axis}>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-[var(--text-muted)]">{SCORE_AXIS_LABELS[axis]}</span>
              <span className="font-mono text-[var(--text-primary)]">
                {(weights[axis] * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={weights[axis] * 100}
              onChange={(e) => onChange(axis, parseInt(e.target.value) / 100)}
              className="w-full h-1.5 bg-[var(--bg-tertiary)] rounded-lg appearance-none cursor-pointer accent-[var(--accent-cyan)]"
            />
          </div>
        ))}
      </div>
      
      <p className="text-xs text-[var(--text-muted)] mt-6 text-center italic">
        Note: Weights are normalized to 100% automatically.
      </p>
    </div>
  );
}
