// Server Component — static, no client JS needed
export default function Footer() {
  return (
    <footer className="border-t border-border/40 py-8 px-6">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <span className="font-mono text-xs text-muted">
          © 2025 Saim Abdul Qudoos
        </span>
        <span className="font-mono text-xs text-muted">
          Built with{" "}
          <span className="text-accent">Next.js</span>
          {" · "}
          <span className="text-accent2">Framer Motion</span>
        </span>
      </div>
    </footer>
  );
}
