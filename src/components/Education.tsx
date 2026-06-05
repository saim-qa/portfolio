"use client";
import { motion } from "framer-motion";
import { GraduationCap, MapPin, Calendar } from "lucide-react";
import { staggerContainer, fadeInUp, scaleIn } from "@/lib/animations";
import { education, type Education } from "@/data/portfolio";

function EducationCard({ edu }: { edu: Education }) {
  return (
    <motion.div variants={scaleIn} className="group relative">
      {/* Gradient border wrapper */}
      <div className="absolute inset-0 rounded-xl bg-border group-hover:bg-gradient-to-br group-hover:from-accent/50 group-hover:to-accent2/50 transition-all duration-400 p-[1px]" />
      <div
        className="relative rounded-xl p-4 h-full flex flex-col gap-3 transition-all duration-300"
        style={{
          background:
            "linear-gradient(135deg, rgba(26,26,26,0.95) 0%, rgba(17,17,17,0.9) 100%)",
          backdropFilter: "blur(12px)",
        }}
      >
        {/* Hover glow */}
        <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-accent/[0.03] to-accent2/[0.02] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

        <div className="relative z-10">
          {/* Icon + graduation year badge on same row */}
          <div className="flex items-center justify-between mb-3">
            <div className="inline-flex p-2.5 rounded-lg bg-surface border border-border/60 group-hover:border-accent/30 group-hover:shadow-neon-green-sm transition-all duration-300">
              <GraduationCap size={18} className="text-accent" />
            </div>
            <span
              className="font-mono text-xs px-2.5 py-1 rounded-md font-semibold"
              style={{
                background: "rgba(0, 255, 136, 0.08)",
                border: "1px solid rgba(0, 255, 136, 0.25)",
                color: "#00ff88",
              }}
            >
              {/* Extract graduation year from period (last 4 chars) */}
              Graduated {edu.period.slice(-4)}
            </span>
          </div>

          {/* Degree */}
          <h3 className="font-mono font-bold text-white text-base leading-snug mb-1 group-hover:text-accent transition-colors duration-300">
            {edu.degree}
          </h3>

          {/* Institution */}
          <p className="font-mono text-accent2 text-sm font-medium mb-2">
            {edu.institution}
          </p>

          {/* Meta */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted">
              <MapPin size={11} />
              {edu.location}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted">
              <Calendar size={11} />
              {edu.period}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function Education() {
  return (
    <section id="education" className="py-20 px-6">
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
            Background
          </motion.span>
          <motion.h2 variants={fadeInUp} className="heading-lg text-white">
            Academic <span className="gradient-text">Education</span>
          </motion.h2>
        </motion.div>

        {/* Cards */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          className="grid grid-cols-1 md:grid-cols-2 gap-5"
        >
          {education.map((edu) => (
            <EducationCard key={edu.degree} edu={edu} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
