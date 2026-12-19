import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';
import { CreativePanels } from './CreativePanels';

interface HeroSectionProps {
  onBookNow: () => void;
  onExploreSection: (sectionId: string) => void;
}

export function HeroSection({ onBookNow, onExploreSection }: HeroSectionProps) {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="home"
      aria-label="ACARAVIA Hero"
      className="relative w-full min-h-[100svh] bg-[#070709] text-white overflow-x-clip border-b border-white/10"
    >
      <div className="flex flex-col lg:flex-row w-full min-h-[100svh]">
        {/* Left Editorial Column (~30% on Desktop) — WE. ARE. ONE. */}
        <div className="w-full lg:w-[30%] xl:w-[29%] shrink-0 bg-[#0b0b0e] flex flex-col justify-between pt-28 pb-10 px-6 sm:px-10 lg:px-10 xl:px-14 z-20">
          <div className="hidden lg:block h-12" aria-hidden="true" />

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6 my-auto"
          >
            <h1 className="font-display font-light tracking-[-0.025em] leading-[1.04] text-white text-[clamp(3.25rem,5.4vw,5.25rem)]">
              <span className="block">WE.</span>
              <span className="block">ARE.</span>
              <span className="block">ONE.</span>
            </h1>

            {/* Signature Neon Gradient Underline */}
            <div className="h-[3px] w-28 sm:w-32 rounded-full bg-neon-gradient-animated shadow-[0_0_16px_rgba(139,92,246,0.5)]" />

            <div className="space-y-3 pt-1 max-w-[290px]">
              <p className="font-display text-xs sm:text-[13px] font-semibold tracking-[0.18em] uppercase text-cyan-300">
                {SITE_CONFIG.heroSubheadline}
              </p>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {SITE_CONFIG.heroDescription}
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={onBookNow}
                className="group inline-flex items-center gap-3 min-h-[48px] px-6 text-xs font-semibold tracking-[0.14em] uppercase text-white bg-white/5 hover:bg-white/10 border border-white/25 hover:border-cyan-400/70 rounded-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <span>BOOK NOW</span>
                <ArrowRight className="w-4 h-4 text-cyan-300 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </motion.div>

          <div className="hidden lg:flex items-center gap-3 text-[11px] font-mono tracking-[0.1em] text-zinc-500 pt-10">
            <span>ACARAVIA.COM</span>
            <span aria-hidden="true">·</span>
            <span>MALANG RAYA</span>
          </div>
        </div>

        {/* Right Full-Height 3-Panel Showcase (~70% on Desktop) */}
        <div className="w-full lg:w-[70%] xl:w-[71%] flex-1 overflow-hidden pb-10 lg:pb-0">
          <CreativePanels
            onSelectPanel={(target) => onExploreSection(target.replace('#', ''))}
          />
        </div>
      </div>
    </section>
  );
}
