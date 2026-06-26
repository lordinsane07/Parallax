"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCcw } from "lucide-react";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-[var(--accent-red)]/10 flex items-center justify-center mb-6">
        <AlertTriangle className="w-8 h-8 text-[var(--accent-red)]" />
      </div>
      
      <h2 className="text-3xl font-bold font-display tracking-tight mb-4 text-[var(--text-primary)]">
        Something went wrong!
      </h2>
      
      <p className="text-[var(--text-muted)] max-w-md mx-auto mb-8">
        We encountered an unexpected error while processing your request. Please try again or return to the home page.
      </p>

      <div className="flex items-center gap-4">
        <button
          onClick={() => reset()}
          className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent-cyan)] text-black font-semibold hover:opacity-90 transition-opacity"
        >
          <RefreshCcw className="w-4 h-4" /> Try Again
        </button>
        <Link 
          href="/"
          className="px-6 py-3 rounded-xl border border-[var(--border-color)] hover:border-[var(--accent-cyan)] transition-colors text-[var(--text-primary)]"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
