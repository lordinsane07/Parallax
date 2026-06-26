/**
 * Minimal footer with attribution and links.
 */
export function Footer() {
  return (
    <footer
      className="flex items-center justify-center py-6 px-6"
      style={{
        borderTop: "1px solid var(--border)",
        color: "var(--text-tertiary)",
      }}
    >
      <p className="text-caption font-mono">
        Parallax — Every angle. One verdict. Built for InsideIIM × Altuni AI
        Labs.
      </p>
    </footer>
  );
}
