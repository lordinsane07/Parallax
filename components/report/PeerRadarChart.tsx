"use client";

import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { IPeerMetrics } from "@/types";

interface PeerRadarChartProps {
  target: IPeerMetrics;
  peers: IPeerMetrics[];
}

export function PeerRadarChart({ target, peers }: PeerRadarChartProps) {
  // Normalize metrics to a 0-100 scale for radar chart display
  // In a real app, this would use sector min/max for true normalization.
  // We'll use a simple heuristic for visual presentation.
  
  const formatMetric = (val: number | null, invert = false) => {
    if (val === null) return 50; // Default to middle if unknown
    // Very naive normalization just for the visual demo
    let normalized = Math.max(0, Math.min(100, val * 100));
    if (invert) normalized = 100 - normalized;
    return normalized;
  };

  const data = [
    {
      metric: "Growth (Rev)",
      [target.ticker]: formatMetric(target.revenueGrowth),
      ...peers.reduce((acc, p) => ({ ...acc, [p.ticker]: formatMetric(p.revenueGrowth) }), {}),
    },
    {
      metric: "Profitability (GM)",
      [target.ticker]: formatMetric(target.grossMargin),
      ...peers.reduce((acc, p) => ({ ...acc, [p.ticker]: formatMetric(p.grossMargin) }), {}),
    },
    {
      metric: "Valuation (P/E)",
      [target.ticker]: formatMetric(target.peRatio ? target.peRatio / 100 : 0.5, true), // Lower P/E is "better" for value
      ...peers.reduce((acc, p) => ({ ...acc, [p.ticker]: formatMetric(p.peRatio ? p.peRatio / 100 : 0.5, true) }), {}),
    },
    {
      metric: "Health (D/E)",
      [target.ticker]: formatMetric(target.debtToEquity ? target.debtToEquity / 5 : 0.5, true), // Lower D/E is "better"
      ...peers.reduce((acc, p) => ({ ...acc, [p.ticker]: formatMetric(p.debtToEquity ? p.debtToEquity / 5 : 0.5, true) }), {}),
    },
  ];

  const colors = ["#00ffcc", "#3388ff", "#ff7033", "#ffcc00"];

  return (
    <div className="w-full h-[300px] mt-6">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid stroke="var(--border-color)" />
          <PolarAngleAxis 
            dataKey="metric" 
            tick={{ fill: "var(--text-muted)", fontSize: 12 }} 
          />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
          
          <Tooltip 
            contentStyle={{ 
              backgroundColor: "var(--bg-secondary)", 
              border: "1px solid var(--border-color)",
              borderRadius: "8px",
              color: "var(--text-primary)"
            }} 
            itemStyle={{ color: "var(--text-primary)" }}
          />

          <Radar
            name={target.ticker}
            dataKey={target.ticker}
            stroke={colors[0]}
            fill={colors[0]}
            fillOpacity={0.4}
          />
          
          {peers.map((peer, idx) => (
            <Radar
              key={peer.ticker}
              name={peer.ticker}
              dataKey={peer.ticker}
              stroke={colors[(idx + 1) % colors.length]}
              fill={colors[(idx + 1) % colors.length]}
              fillOpacity={0.1}
            />
          ))}
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
