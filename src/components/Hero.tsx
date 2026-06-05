"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDown, Download, ChevronRight } from "lucide-react";
import HexGrid from "./HexGrid";
import { personal, summary } from "@/data/portfolio";

const TYPE_SPEED = 75;
const DELETE_SPEED = 35;
const PAUSE_AFTER_TYPE = 2200;
const PAUSE_BEFORE_TYPE = 400;

export default function Hero() {
  const [displayText, setDisplayText] = useState("");
  const [subtitleIndex, setSubtitleIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [mounted, setMounted] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const currentSubtitle = personal.subtitles[subtitleIndex];

    const tick = () => {
      if (!isDeleting) {
        if (displayText.length < currentSubtitle.length) {
          setDisplayText(currentSubtitle.slice(0, displayText.length + 1));
          timerRef.current = setTimeout(tick, TYPE_SPEED);
        } else {
          timerRef.current = setTimeout(() => {
            setIsDeleting(true);
            tick();
          }, PAUSE_AFTER_TYPE);
        }
      } else {
        if (displayText.length > 0) {
          setDisplayText(displayText.slice(0, -1));
          timerRef.current = setTimeout(tick, DELETE_SPEED);
        } else {
          setIsDeleting(false);
          setSubtitleIndex((i) => (i + 1) % personal.subtitles.length);
          timerRef.current = setTimeout(tick, PAUSE_BEFORE_TYPE);
        }
      }
    };

    timerRef.current = setTimeout(tick, TYPE_SPEED);
    return () => clearTimeout(timerRef.current);
  }, [displayText, isDeleting, subtitleIndex, mounted]);

  const scrollToSection = (href: string) => {
    document.querySelector(href)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="hero"
      className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden"
    >
      {/* Hex grid background */}
      <div className="absolute inset-0 z-0">
        <HexGrid />
      </div>

      {/* Radial gradient overlay — deep vignette */}
      <div
        className="absolute inset-0 z-[1] pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 50%, transparent 0%, #0a0a0a 75%)",
        }}
      />

      {/* Grain texture */}
      <div
        className="absolute inset-0 z-[2] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='400' height='400' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat",
        }}
      />

      {/* Centered teal glow behind name */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] rounded-full pointer-events-none z-0"
        style={{
          background:
            "radial-gradient(ellipse, rgba(0,180,140,0.10) 0%, rgba(0,120,100,0.06) 40%, transparent 70%)",
        }}
      />
      {/* Corner accent spots */}
      <div
        className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full pointer-events-none z-0"
        style={{
          background:
            "radial-gradient(circle, rgba(0,255,136,0.04) 0%, transparent 70%)",
        }}
      />
      <div
        className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full pointer-events-none z-0"
        style={{
          background:
            "radial-gradient(circle, rgba(0,212,255,0.04) 0%, transparent 70%)",
        }}
      />

      {/* Content */}
      <div className="relative z-10 max-w-5xl mx-auto px-6 pt-20 pb-32 text-center">
        {/* Label */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mb-6 inline-flex items-center gap-2"
        >
          <span className="w-2 h-2 rounded-full bg-accent animate-pulse-slow" />
          <span className="section-label">Available for opportunities</span>
        </motion.div>

        {/* Name */}
        <motion.h1
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.9,
            ease: [0.22, 1, 0.36, 1],
            delay: 0.1,
          }}
          className="heading-xl mb-4"
        >
          <span className="text-white">SAIM</span>
          <br />
          <span className="gradient-text">ABDUL QUDOOS</span>
        </motion.h1>

        {/* Role */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.25 }}
          className="mb-4"
        >
          <span className="font-mono text-muted text-sm tracking-widest uppercase">
            {personal.tagline}
          </span>
        </motion.div>

        {/* Typing subtitle */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="h-8 mb-8 flex items-center justify-center"
        >
          <span className="font-mono text-accent text-lg font-medium">
            {mounted ? displayText : personal.subtitles[0]}
          </span>
          <span className="font-mono text-accent text-lg ml-0.5 animate-blink">
            |
          </span>
        </motion.div>

        {/* Summary */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.5 }}
          className="max-w-2xl mx-auto text-muted text-base leading-[1.85] mb-10 font-sans"
        >
          {summary}
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.65 }}
          className="flex flex-wrap items-center justify-center gap-4"
        >
          <button
            onClick={() => scrollToSection("#experience")}
            className="group inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-accent text-background font-mono font-semibold text-sm hover:bg-accent/90 transition-all duration-200 hover:shadow-neon-green"
          >
            View Experience
            <ChevronRight
              size={16}
              className="group-hover:translate-x-0.5 transition-transform"
            />
          </button>

          <a
            href={personal.cvPath}
            download="Saim_Abdul_Qudoos_CV.pdf"
            className="group inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-border/80 text-white font-mono font-semibold text-sm hover:border-accent/50 hover:text-accent transition-all duration-200 hover:bg-accent/5"
          >
            <Download size={15} className="group-hover:translate-y-0.5 transition-transform" />
            Download CV
          </a>
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.6 }}
        onClick={() => scrollToSection("#about")}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 text-muted hover:text-accent transition-colors"
        aria-label="Scroll down"
      >
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        >
          <ArrowDown size={20} />
        </motion.div>
      </motion.button>
    </section>
  );
}
