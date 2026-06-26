"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCcw } from "lucide-react";
import "@/styles/globals.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Critical Global Error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center bg-[var(--bg-primary)] text-[var(--text-primary)]">
          <div className="w-16 h-16 rounded-2xl bg-[var(--accent-red)]/10 flex items-center justify-center mb-6">
            <AlertTriangle className="w-8 h-8 text-[var(--accent-red)]" />
          </div>
          
          <h2 className="text-3xl font-bold font-display tracking-tight mb-4">
            Critical System Failure
          </h2>
          
          <p className="text-[var(--text-muted)] max-w-md mx-auto mb-8">
            Parallax encountered a catastrophic error at the application root. We apologize for the inconvenience.
          </p>

          <button
            onClick={() => reset()}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent-cyan)] text-black font-semibold hover:opacity-90 transition-opacity"
          >
            <RefreshCcw className="w-4 h-4" /> Restart Engine
          </button>
        </div>
      </body>
    </html>
  );
}
