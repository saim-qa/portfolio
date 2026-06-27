"use client";
import { motion } from "framer-motion";
import { Mail, Phone, ExternalLink } from "lucide-react";
import { staggerContainer, fadeInUp } from "@/lib/animations";
import { personal } from "@/data/portfolio";

// Inline brand SVGs — lucide-react doesn't include brand icons
function LinkedinIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function GithubIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12c0-5.523-4.477-10-10-10z" />
    </svg>
  );
}

const contactItems = [
  {
    Icon: Mail,
    label: "Email",
    value: personal.email,
    href: `mailto:${personal.email}`,
    external: false,
  },
  {
    Icon: Phone,
    label: "Phone",
    value: personal.phone,
    href: `tel:${personal.phone}`,
    external: false,
  },
  {
    Icon: LinkedinIcon,
    label: "LinkedIn",
    value: "linkedin.com/in/saim-abdul-qudoos",
    href: personal.linkedin,
    external: true,
  },
  {
    Icon: GithubIcon,
    label: "GitHub",
    value: "github.com/saim-qa",
    href: personal.github,
    external: true,
  },
];

export default function Contact() {
  return (
    <section id="contact" className="py-20 px-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mb-16 text-center"
        >
          <motion.span variants={fadeInUp} className="section-label block mb-3">
            Get in touch
          </motion.span>
          <motion.h2
            variants={fadeInUp}
            className="heading-lg text-white"
          >
            Let&apos;s <span className="gradient-text">Connect</span>
          </motion.h2>
        </motion.div>

        {/* Open to opportunities badge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="flex justify-center mb-12"
        >
          <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-accent/10 border border-accent/30 font-mono text-sm text-accent">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            Open to opportunities
          </span>
        </motion.div>

        {/* Contact grid */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-12"
        >
          {contactItems.map((item, idx) => {
            const Icon = item.Icon;
            const isLastOdd = idx === contactItems.length - 1 && contactItems.length % 2 !== 0;
            return (
              <motion.a
                key={item.label}
                variants={fadeInUp}
                href={item.href}
                target={item.external ? "_blank" : undefined}
                rel={item.external ? "noopener noreferrer" : undefined}
                className={`group glass-card p-5 flex items-center gap-4 hover:border-accent/25 hover:shadow-neon-green transition-all duration-300 relative overflow-hidden${isLastOdd ? " sm:col-span-2 sm:max-w-sm sm:mx-auto sm:w-full" : ""}`}
              >
                <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-accent/[0.03] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                <div className="relative z-10 p-3 rounded-lg bg-surface border border-border/60 group-hover:border-accent/35 group-hover:shadow-neon-green-sm transition-all duration-300 shrink-0">
                  <Icon size={18} className="text-accent" />
                </div>

                <div className="relative z-10 min-w-0 flex-1">
                  <p className="font-mono text-xs uppercase tracking-widest mb-0.5" style={{ color: "#8a9ab0" }}>
                    {item.label}
                  </p>
                  <p className="font-mono text-sm text-white group-hover:text-accent transition-colors duration-200 truncate font-medium">
                    {item.value}
                  </p>
                </div>

                {item.external && (
                  <ExternalLink
                    size={14}
                    className="relative z-10 text-muted group-hover:text-accent transition-colors duration-200 shrink-0"
                  />
                )}
              </motion.a>
            );
          })}
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="text-center"
        >
          <a
            href={`mailto:${personal.email}`}
            className="group inline-flex items-center gap-3 px-8 py-4 rounded-xl bg-accent text-background font-mono font-bold text-base hover:bg-accent/90 transition-all duration-200 hover:shadow-neon-green"
          >
            <Mail size={18} />
            Send a Message
          </a>
        </motion.div>
      </div>
    </section>
  );
}
