import { motion, useReducedMotion } from 'framer-motion';
import { SITE_CONFIG, SITE_IMAGES } from '../config/siteConfig';
import { StudioImage } from './StudioImage';

export function AboutSection() {
  const prefersReduced = useReducedMotion();
  const { about } = SITE_CONFIG;

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative bg-[#070709] text-white py-20 sm:py-28 border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7 space-y-6"
          >
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-300">
              {about.label}
            </p>
            <h2
              id="about-heading"
              className="font-display font-light text-3xl sm:text-5xl lg:text-[3.25rem] tracking-[-0.02em] leading-[1.08] text-white"
            >
              CREATING VISUAL STORIES{' '}
              <span className="text-neon-gradient font-normal">WITH MEANING.</span>
            </h2>
            <div className="h-[2px] w-20 bg-neon-gradient rounded-full" />
            <p className="text-base sm:text-lg text-zinc-200 leading-relaxed font-light max-w-2xl">
              {about.description}
            </p>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-2xl">{about.extended}</p>
          </motion.div>

          {/* Editorial Paired Frame (Mahar + Bromo) — zero team portraits */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, scale: 0.98 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65 }}
            className="lg:col-span-5 grid grid-cols-2 gap-3 sm:gap-4"
          >
            <div className="relative aspect-[3/4] overflow-hidden border border-white/15 bg-black">
              <StudioImage
                src={SITE_IMAGES.maharMinimalist}
                alt="Konsep fotografi mahar wedding minimalis ACARAVIA Malang"
                fallbackTitle="Wedding Mahar"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <span className="absolute bottom-3 left-3 font-mono text-[10px] uppercase tracking-[0.14em] text-cyan-300">
                Wedding Mahar
              </span>
            </div>
            <div className="relative aspect-[3/4] overflow-hidden border border-white/15 bg-black translate-y-6">
              <StudioImage
                src={SITE_IMAGES.bromoHeroVertical}
                alt="Panorama Gunung Bromo dan Gunung Batok saat sunrise"
                fallbackTitle="Mount Bromo"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <span className="absolute bottom-3 left-3 font-mono text-[10px] uppercase tracking-[0.14em] text-fuchsia-300">
                Mount Bromo
              </span>
            </div>
          </motion.div>
        </div>

        {/* Five Core Philosophies */}
        <div className="pt-8 border-t border-white/10 space-y-6">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">
            Our Philosophy
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {about.philosophies.map((item) => (
              <div
                key={item.code}
                className="neon-border-card bg-[#0c0c11] border border-white/10 p-5 space-y-3"
              >
                <span className="font-mono text-xs text-cyan-300">{item.code}</span>
                <h3 className="font-display text-lg font-medium text-white leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
