"use client";
import { motion } from "framer-motion";
import { MapPin, Calendar, Briefcase } from "lucide-react";
import { fadeInUp, slideInLeft, slideInRight, staggerContainer } from "@/lib/animations";
import { experience, type Experience } from "@/data/portfolio";

function ExperienceCard({
  role,
  index,
}: {
  role: Experience;
  index: number;
}) {
  const isLeft = index % 2 === 0;
  const variant = isLeft ? slideInLeft : slideInRight;

  return (
    <div className={`relative flex flex-col md:flex-row items-start gap-0 md:gap-8 ${isLeft ? "" : "md:flex-row-reverse"}`}>
      {/* Timeline dot */}
      <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 top-6 flex-col items-center z-10">
        <div
          className={`w-4 h-4 rounded-full border-2 transition-all duration-300 ${
            role.current
              ? "bg-accent border-accent shadow-neon-green-sm"
              : "bg-card border-border"
          }`}
        />
      </div>

      {/* Empty spacer for alternating layout */}
      <div className="hidden md:block flex-1" />

      {/* Card */}
      <motion.div
        variants={variant}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        className={`flex-1 relative group ${isLeft ? "md:pr-12" : "md:pl-12"}`}
      >
        <div
          className={`glass-card p-6 relative overflow-hidden transition-all duration-300 hover:shadow-neon-green ${
            role.current
              ? "border-r-border border-t-border border-b-border shadow-neon-green"
              : "hover:border-accent/15"
          }`}
          style={role.current ? { borderLeft: "3px solid #00ff96" } : {}}
        >
          {/* Hover glow */}
          <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-accent/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

          <div className="relative z-10">
            {/* Title */}
            <div className="flex items-start gap-3 mb-3">
              <div className="mt-0.5 p-2 rounded-lg bg-surface border border-border/60 shrink-0">
                <Briefcase size={15} className="text-accent" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-0.5">
                  <h3 className="font-mono font-bold text-white text-lg leading-tight">
                    {role.title}
                  </h3>
                  {role.current && (
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs px-2 py-0.5 rounded-full bg-accent/10 border border-accent/30 text-accent shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                      Current
                    </span>
                  )}
                </div>
                <p className="font-mono text-accent text-sm font-medium">
                  {role.company}
                </p>
              </div>
            </div>

            {/* Meta */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-4 ml-11">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted">
                <Calendar size={12} />
                {role.period}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted">
                <MapPin size={12} />
                {role.location}
              </span>
            </div>

            {/* Bullets */}
            <ul className="space-y-2">
              {role.bullets.map((bullet, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-2 w-1 h-1 rounded-full bg-accent shrink-0" />
                  <span className="font-sans leading-relaxed" style={{ fontSize: "0.9rem", color: "#b0b8c8" }}>
                    {bullet}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function Experience() {
  return (
    <section id="experience" className="py-20 px-6 relative overflow-hidden">
      {/* Ambient accent glow */}
      <div
        className="ambient-blob w-96 h-96 bg-accent"
        style={{ top: "10%", left: "-10%" }}
      />
      <div
        className="ambient-blob w-80 h-80 bg-accent2"
        style={{ bottom: "10%", right: "-10%" }}
      />
      <div className="max-w-6xl mx-auto relative z-10">
        {/* Header */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mb-16"
        >
          <motion.span variants={fadeInUp} className="section-label block mb-3">
            Career
          </motion.span>
          <motion.h2 variants={fadeInUp} className="heading-lg text-white">
            Professional{" "}
            <span className="gradient-text">Experience</span>
          </motion.h2>
        </motion.div>

        {/* Timeline */}
        <div className="relative">
          {/* Vertical line — desktop only */}
          <div className="hidden md:block absolute left-1/2 -translate-x-px top-0 bottom-0 w-px timeline-line" />

          <div className="flex flex-col gap-12">
            {experience.map((role, i) => (
              <ExperienceCard key={role.company} role={role} index={i} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

