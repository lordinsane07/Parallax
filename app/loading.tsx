import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center">
      <div className="relative w-16 h-16 flex items-center justify-center">
        <div className="absolute inset-0 border-4 border-[var(--bg-tertiary)] rounded-full" />
        <div className="absolute inset-0 border-4 border-[var(--accent-cyan)] rounded-full border-t-transparent animate-spin" />
        <Loader2 className="w-6 h-6 text-[var(--accent-cyan)] animate-pulse" />
      </div>
      <p className="mt-4 text-sm font-mono text-[var(--text-muted)] animate-pulse">
        INITIALIZING PARALLAX...
      </p>
    </div>
  );
}
