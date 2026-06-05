"use client";
import { motion } from "framer-motion";
import { staggerContainer, fadeInUp } from "@/lib/animations";
import { useInView } from "@/hooks/useInView";
import { useCountUp } from "@/hooks/useCountUp";
import { stats, type Stat } from "@/data/portfolio";

function StatCard({ stat, inView }: { stat: Stat; inView: boolean }) {
  const count = useCountUp(stat.value, 2200, inView);

  const isInteger = Number.isInteger(stat.value);
  const display = isInteger ? Math.round(count).toString() : count.toFixed(1);

  return (
    <motion.div
      variants={fadeInUp}
      className="glass-card group p-6 text-center relative overflow-hidden hover:border-accent/20 transition-all duration-300 hover:shadow-neon-green"
      style={{ borderTop: "2px solid rgba(0, 255, 150, 0.3)" }}
    >
      <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-accent/[0.03] to-accent2/[0.02] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      <div className="relative z-10">
        <div
          className="font-mono font-bold text-accent leading-none mb-1 stat-number"
          style={{ fontSize: "clamp(2rem, 5vw, 3.25rem)" }}
        >
          {display}
          <span className="text-accent2">{stat.suffix}</span>
        </div>
        <div className="font-sans font-semibold text-white text-sm mt-2 mb-1">
          {stat.label}
        </div>
        <div className="font-mono text-xs" style={{ color: "#8a9ab0" }}>{stat.detail}</div>
      </div>
    </motion.div>
  );
}

export default function Stats() {
  const [ref, inView] = useInView(0.15);

  return (
    <section id="stats" className="py-12 px-6">
      <div className="max-w-6xl mx-auto">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mb-12 text-center"
        >
          <motion.span variants={fadeInUp} className="section-label block mb-3">
            Impact
          </motion.span>
          <motion.h2 variants={fadeInUp} className="heading-lg text-white">
            Numbers that <span className="gradient-text">matter</span>
          </motion.h2>
        </motion.div>

        <motion.div
          ref={ref}
          variants={staggerContainer}
          initial="hidden"
          animate={inView ? "visible" : "hidden"}
          className="grid grid-cols-2 md:grid-cols-3 gap-4"
        >
          {stats.map((stat) => (
            <StatCard key={stat.label} stat={stat} inView={inView} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
