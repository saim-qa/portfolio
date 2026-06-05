"use client";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Zap,
  GitBranch,
  ClipboardList,
  Database,
  Shield,
  type LucideIcon,
} from "lucide-react";
import { fadeInUp, scaleIn, staggerContainer, staggerContainerFast } from "@/lib/animations";
import { skills, type SkillGroup } from "@/data/portfolio";

const iconMap: Record<string, LucideIcon> = {
  CheckCircle2,
  Zap,
  GitBranch,
  ClipboardList,
  Database,
  Shield,
};

function SkillCard({ group }: { group: SkillGroup }) {
  const Icon = iconMap[group.icon] ?? CheckCircle2;

  return (
    <motion.div
      variants={scaleIn}
      className="glass-card group p-6 hover:border-accent/20 hover:shadow-neon-green transition-all duration-300 relative overflow-hidden"
    >
      <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-accent/[0.025] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-lg bg-surface border border-border/60 group-hover:border-accent/30 transition-colors duration-300">
            <Icon size={16} className="text-accent" />
          </div>
          <h3 className="font-mono font-semibold text-white text-sm">
            {group.category}
          </h3>
        </div>

        {/* Pills */}
        <motion.div
          variants={staggerContainerFast}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="flex flex-wrap gap-2"
        >
          {group.items.map((item) => (
            <motion.span
              key={item}
              variants={fadeInUp}
              className="skill-pill"
            >
              {item}
            </motion.span>
          ))}
        </motion.div>
      </div>
    </motion.div>
  );
}

export default function Skills() {
  return (
    <section id="skills" className="py-20 px-6">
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
            Expertise
          </motion.span>
          <motion.h2 variants={fadeInUp} className="heading-lg text-white">
            Core <span className="gradient-text">Skills</span>
          </motion.h2>
        </motion.div>

        {/* Grid */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {skills.map((group) => (
            <SkillCard key={group.category} group={group} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
