import Link from "next/link";

/**
 * Top navigation bar with brand mark and minimal navigation.
 */
export function Navbar() {
  return (
    <nav
      className="fixed top-0 left-0 right-0 flex items-center justify-between px-6 py-4"
      style={{
        backgroundColor: "var(--bg-primary)",
        borderBottom: "1px solid var(--border)",
        zIndex: "var(--z-sticky)",
        backdropFilter: "blur(12px)",
      }}
    >
      <Link href="/" className="flex items-center gap-2 no-underline">
        <div
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: "var(--accent-cyan)" }}
        />
        <span
          className="font-display text-heading font-semibold tracking-tight"
          style={{ color: "var(--text-primary)" }}
        >
          Parallax
        </span>
      </Link>
      <div className="flex items-center gap-4">
        <span
          className="text-caption font-mono"
          style={{ color: "var(--text-tertiary)" }}
        >
          v0.1.0
        </span>
      </div>
    </nav>
  );
}
