"use client";
import { motion } from "framer-motion";
import { Award } from "lucide-react";
import { scaleIn, staggerContainer, fadeInUp } from "@/lib/animations";
import { certifications, type Certification } from "@/data/portfolio";

function CertCard({ cert }: { cert: Certification }) {
  return (
    <motion.div
      variants={scaleIn}
      className="group relative p-[1px] rounded-xl overflow-hidden cursor-default"
    >
      {/* Animated gradient border */}
      <div className="absolute inset-0 rounded-xl bg-border group-hover:bg-gradient-to-br group-hover:from-accent/60 group-hover:to-accent2/60 transition-all duration-400" />

      <div className="relative glass-card border-0 rounded-xl p-6 h-full flex flex-col gap-4 group-hover:bg-card/90 transition-colors duration-300">
        {/* Glow background */}
        <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-accent/[0.04] to-accent2/[0.02] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

        <div className="relative z-10 flex flex-col gap-3">
          {/* Icon row */}
          <div className="flex items-center justify-between">
            <div className="p-2.5 rounded-lg bg-surface border border-border/60 group-hover:border-accent/30 group-hover:shadow-neon-green-sm transition-all duration-300">
              <Award size={16} className="text-accent" />
            </div>
            {/* Year badge */}
            <span className="font-mono text-xs px-2 py-0.5 rounded-full border border-border/50 text-muted">
              {cert.year}
            </span>
          </div>

          {/* Name */}
          <h3 className="font-mono font-bold text-white text-base leading-tight group-hover:text-accent transition-colors duration-300">
            {cert.name}
          </h3>

          {/* Issuer tag */}
          <div>
            <span
              className="inline-flex items-center font-mono text-xs px-2.5 py-1 rounded-md font-medium"
              style={{
                background: "rgba(0, 212, 255, 0.08)",
                border: "1px solid rgba(0, 212, 255, 0.25)",
                color: "#00d4ff",
              }}
            >
              {cert.issuer}
            </span>
          </div>

          {/* Divider */}
          <div className="h-px bg-border/60" />

          {/* Description */}
          <p className="font-sans text-sm leading-relaxed" style={{ color: "#b0b8c8" }}>
            {cert.description}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

export default function Certifications() {
  return (
    <section id="certifications" className="py-20 px-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mb-16"
        >
          <motion.span variants={fadeInUp} className="section-label block mb-3">
            Credentials
          </motion.span>
          <motion.h2 variants={fadeInUp} className="heading-lg text-white">
            Professional{" "}
            <span className="gradient-text">Certifications</span>
          </motion.h2>
        </motion.div>

        {/* Grid */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-5"
        >
          {certifications.map((cert) => (
            <CertCard key={cert.name} cert={cert} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
