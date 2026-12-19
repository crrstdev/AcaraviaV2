import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { ChevronLeft, ChevronRight, Maximize2, Mountain, X } from 'lucide-react';
import { BROMO_LANDSCAPES, type BromoLandscapeItem } from '../config/siteConfig';
import { StudioImage } from './StudioImage';

function PanoramicFrame({
  item,
  index,
  onOpen,
}: {
  item: BromoLandscapeItem;
  index: number;
  onOpen: () => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [-24, 24]);

  return (
    <motion.article
      ref={frameRef}
      initial={prefersReduced ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      className={`group relative overflow-hidden bg-[#0b0b0f] border border-white/10 ${
        item.isFeaturedFull ? 'md:col-span-2' : ''
      }`}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Perbesar panorama ${item.title}`}
        className={`relative block w-full ${item.aspectClass} overflow-hidden text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400`}
      >
        <motion.div className="absolute inset-0 -top-8 -bottom-8" style={{ y }}>
          <StudioImage
            src={item.image}
            alt={item.imageAlt}
            fallbackTitle={item.title}
            objectPosition={item.objectPosition}
            className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          />
        </motion.div>

        {/* Cinematic dark scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/25 pointer-events-none" />
        <div className="absolute inset-x-0 top-0 h-[1px] bg-neon-gradient opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

        {/* Corner metadata */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-4">
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-200 bg-black/55 backdrop-blur-sm border border-white/15 px-3 py-1">
            0{index + 1} · {item.location}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-200 bg-black/55 backdrop-blur-sm border border-white/15 px-2.5 py-1">
            <Mountain className="w-3.5 h-3.5 text-cyan-300" />
            {item.elevation}
          </span>
        </div>

        {/* Bottom editorial caption */}
        <div className="absolute bottom-0 inset-x-0 p-5 sm:p-7 lg:p-9 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl space-y-1.5">
            <h3 className="font-display text-xl sm:text-2xl lg:text-3xl font-light text-white tracking-[-0.015em]">
              {item.title}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed line-clamp-2 sm:line-clamp-none">
              {item.description}
            </p>
          </div>

          <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-cyan-300 shrink-0 group-hover:text-white transition-colors">
            <Maximize2 className="w-3.5 h-3.5" />
            <span>View Full</span>
          </span>
        </div>
      </button>
    </motion.article>
  );
}

export function BromoLandscapeSection() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const activeItem = activeIndex !== null ? BROMO_LANDSCAPES[activeIndex] : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveIndex(null);
      if (event.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % BROMO_LANDSCAPES.length));
      }
      if (event.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + BROMO_LANDSCAPES.length) % BROMO_LANDSCAPES.length,
        );
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex]);

  return (
    <section
      id="bromo-landscape"
      aria-labelledby="bromo-landscape-heading"
      className="relative bg-[#050507] text-white py-20 sm:py-28 border-b border-white/10"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 space-y-12 sm:space-y-16">
        <div className="max-w-3xl space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-300">
            The Beauty of Bromo
          </p>
          <h2
            id="bromo-landscape-heading"
            className="font-display font-light text-3xl sm:text-5xl lg:text-[3.5rem] tracking-[-0.02em] leading-[1.06] text-white"
          >
            NATURE IS OUR{' '}
            <span className="text-neon-gradient font-normal">MASTERPIECE.</span>
          </h2>
          <div className="h-[2px] w-24 bg-neon-gradient rounded-full" />
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-2xl">
            Discover the breathtaking beauty of Mount Bromo through cinematic landscape
            photography — dari viewpoint Penanjakan, hamparan Lautan Pasir, kerucut Gunung Batok,
            kawah berasap, hingga Savana dan Bukit Teletubbies.
          </p>
        </div>

        {/* Full-width & 2-column panoramic rhythm */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {BROMO_LANDSCAPES.map((item, idx) => (
            <PanoramicFrame
              key={item.id}
              item={item}
              index={idx}
              onOpen={() => setActiveIndex(idx)}
            />
          ))}
        </div>
      </div>

      {/* Panoramic Lightbox */}
      <AnimatePresence>
        {activeItem && activeIndex !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-black/96 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-8"
            onClick={() => setActiveIndex(null)}
          >
            <button
              type="button"
              aria-label="Tutup pratinjau panorama"
              onClick={() => setActiveIndex(null)}
              className="absolute top-5 right-5 w-11 h-11 inline-flex items-center justify-center border border-white/20 text-white bg-black/60 hover:bg-white/10 rounded-sm cursor-pointer z-20"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              type="button"
              aria-label="Panorama sebelumnya"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex(
                  (activeIndex - 1 + BROMO_LANDSCAPES.length) % BROMO_LANDSCAPES.length,
                );
              }}
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 inline-flex items-center justify-center border border-white/20 text-white bg-black/60 hover:bg-white/10 rounded-sm cursor-pointer z-20"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              aria-label="Panorama berikutnya"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((activeIndex + 1) % BROMO_LANDSCAPES.length);
              }}
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 inline-flex items-center justify-center border border-white/20 text-white bg-black/60 hover:bg-white/10 rounded-sm cursor-pointer z-20"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <motion.div
              key={activeItem.id}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-6xl space-y-4"
            >
              <div className="relative w-full aspect-[16/9] bg-black border border-white/15 overflow-hidden">
                <StudioImage
                  src={activeItem.image}
                  alt={activeItem.imageAlt}
                  fallbackTitle={activeItem.title}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.16em] text-cyan-300">
                    {activeItem.location} · {activeItem.elevation}
                  </p>
                  <h3 className="font-display text-xl sm:text-2xl font-light text-white mt-0.5">
                    {activeItem.title}
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-zinc-400 max-w-md">{activeItem.description}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
