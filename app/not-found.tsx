import Link from "next/link";
import { Ghost } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-6 text-center">
      <div className="w-24 h-24 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center mb-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-[var(--accent-cyan)]/5 animate-pulse" />
        <Ghost className="w-10 h-10 text-[var(--text-muted)] animate-bounce" />
      </div>
      
      <h2 className="text-4xl md:text-5xl font-bold font-display tracking-tight mb-4 text-[var(--text-primary)]">
        404 — Void
      </h2>
      
      <p className="text-lg text-[var(--text-muted)] max-w-md mx-auto mb-10">
        The research report or page you are looking for has vanished into the market ether.
      </p>

      <Link 
        href="/"
        className="px-8 py-4 rounded-xl bg-[var(--accent-cyan)] text-black font-semibold hover:opacity-90 transition-opacity shadow-[0_0_20px_rgba(0,255,204,0.3)]"
      >
        Return to Terminal
      </Link>
    </div>
  );
}
