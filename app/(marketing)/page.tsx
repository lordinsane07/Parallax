import { SearchInput } from "@/components/ui/SearchInput";
import { Activity, Shield, TrendingUp } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-[calc(100vh-64px)]">
      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] mb-8 animate-fade-in opacity-0" style={{ animationDelay: "0.1s", animationFillMode: "forwards" }}>
          <span className="w-2 h-2 rounded-full bg-[var(--accent-cyan)] animate-pulse-glow" />
          <span className="text-sm font-medium text-[var(--text-muted)]">Parallax AI Engine is online</span>
        </div>

        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 animate-slide-up opacity-0" style={{ animationDelay: "0.2s", animationFillMode: "forwards" }}>
          Every angle.<br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-blue)]">
            One verdict.
          </span>
        </h1>

        <p className="max-w-2xl text-lg md:text-xl text-[var(--text-muted)] mb-12 animate-slide-up opacity-0" style={{ animationDelay: "0.3s", animationFillMode: "forwards" }}>
          Institutional-grade investment research generated in seconds. 
          Parallax unleashes 6 AI analysts simultaneously to evaluate fundamentals, 
          moats, management, sentiment, and macro fit.
        </p>

        <div className="w-full relative z-10 animate-slide-up opacity-0" style={{ animationDelay: "0.4s", animationFillMode: "forwards" }}>
          <SearchInput />
        </div>

        <div className="mt-10 relative z-0 flex gap-6 text-sm text-[var(--text-muted)] animate-fade-in opacity-0" style={{ animationDelay: "0.6s", animationFillMode: "forwards" }}>
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--accent-cyan)]" /> Real-time FMP Data
          </div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[var(--accent-cyan)]" /> Market Sentiment
          </div>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[var(--accent-cyan)]" /> Adversarial Stress-testing
          </div>
        </div>
      </main>

      {/* Decorative Background Elements */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[var(--accent-cyan)]/5 blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[var(--accent-blue)]/5 blur-[120px]" />
        
        {/* Terminal grid lines */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
      </div>
    </div>
  );
}
