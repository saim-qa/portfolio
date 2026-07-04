"use client";
import { motion } from "framer-motion";
import { personal } from "@/data/portfolio";

function LinkedinIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12c0-5.523-4.477-10-10-10z" />
    </svg>
  );
}

export default function Footer() {
  return (
    <footer className="border-t border-border/40 py-8 px-6">
      <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-3 items-center gap-y-3">
        {/* Left: copyright + social icons */}
        <div className="flex items-center gap-4 justify-center sm:justify-start">
          <span className="font-mono text-xs text-muted">
            © 2026 Saim Abdul Qudoos
          </span>
          <div className="flex items-center gap-3">
            <a
              href={personal.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              className="text-muted hover:text-accent transition-colors duration-200"
            >
              <LinkedinIcon />
            </a>
            <a
              href={personal.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              className="text-muted hover:text-accent transition-colors duration-200"
            >
              <GithubIcon />
            </a>
          </div>
        </div>

        {/* Center: tagline */}
        <div className="flex justify-center">
          <motion.span
            className="font-mono text-sm font-medium cursor-default"
            style={{ color: "rgba(176, 184, 200, 0.68)" }}
            whileHover={{ y: -1.5, color: "#00ff88" }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            Testing beyond the happy path.
          </motion.span>
        </div>

        {/* Right: spacer — back-to-top button floats here */}
        <div className="hidden sm:block" />
      </div>
    </footer>
  );
}
