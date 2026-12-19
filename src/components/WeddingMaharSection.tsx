import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import { MAHAR_COLLECTION, type MaharItem } from '../config/siteConfig';
import { StudioImage } from './StudioImage';

interface WeddingMaharSectionProps {
  onBookMahar: () => void;
}

export function WeddingMaharSection({ onBookMahar }: WeddingMaharSectionProps) {
  const prefersReduced = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const activeItem: MaharItem | null = activeIndex !== null ? MAHAR_COLLECTION[activeIndex] : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveIndex(null);
      if (event.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % MAHAR_COLLECTION.length));
      }
      if (event.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + MAHAR_COLLECTION.length) % MAHAR_COLLECTION.length,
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
      id="wedding-mahar"
      aria-labelledby="mahar-heading"
      className="relative bg-[#070709] text-white py-20 sm:py-28 border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12 sm:space-y-16">
        {/* Editorial Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
              Wedding Mahar Photography
            </p>
            <h2
              id="mahar-heading"
              className="font-display font-light text-3xl sm:text-5xl lg:text-[3.25rem] tracking-[-0.02em] leading-[1.08] text-white"
            >
              EVERY DETAIL DESERVES{' '}
              <span className="text-neon-gradient font-normal">TO BE REMEMBERED.</span>
            </h2>
            <div className="h-[2px] w-20 bg-neon-gradient rounded-full" />
          </div>

          <div className="space-y-4 max-w-sm">
            <p className="text-sm text-zinc-300 leading-relaxed">
              Layanan khusus fotografi mahar pernikahan dengan pencahayaan studio sinematik —
              berfokus eksklusif pada keindahan mahar uang, cincin, emas, dekorasi bunga, dan
              aksesoris pelengkap mahar.
            </p>
            <button
              type="button"
              onClick={onBookMahar}
              className="group inline-flex items-center gap-3 min-h-[48px] px-6 text-xs font-semibold tracking-[0.14em] uppercase text-white bg-neon-gradient hover:brightness-110 rounded-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <span>BOOK MAHAR PHOTOGRAPHY</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>

        {/* 6 Portrait Editorial Visuals */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
          {MAHAR_COLLECTION.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={prefersReduced ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="group neon-border-card bg-[#0d0d12] border border-white/10 overflow-hidden flex flex-col"
            >
              <button
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Lihat detail foto ${item.title}`}
                className="relative aspect-[3/4] w-full overflow-hidden bg-zinc-950 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
              >
                <StudioImage
                  src={item.image}
                  alt={item.imageAlt}
                  fallbackTitle={item.title}
                  objectPosition={item.objectPosition}
                  className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300">
                      0{idx + 1} · {item.subtitle}
                    </p>
                    <h3 className="font-display text-lg font-medium text-white mt-0.5 leading-snug">
                      {item.title}
                    </h3>
                  </div>
                </div>
              </button>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4 border-t border-white/10">
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  {item.description}
                </p>
                <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 pt-2 border-t border-white/5">
                  <span className="inline-flex items-center gap-1.5 text-zinc-400">
                    <Sparkles className="w-3.5 h-3.5 text-violet-300" />
                    {item.lightingNote}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className="text-cyan-300 hover:text-white transition-colors uppercase tracking-[0.1em] cursor-pointer"
                  >
                    Zoom
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        {/* Bottom Visual Concept Bar + Focused CTA */}
        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono uppercase tracking-[0.14em] text-zinc-400">
            <span>Elegant</span>
            <span className="text-zinc-700" aria-hidden="true">/</span>
            <span>Luxury</span>
            <span className="text-zinc-700" aria-hidden="true">/</span>
            <span>Minimalist</span>
            <span className="text-zinc-700" aria-hidden="true">/</span>
            <span>Romantic</span>
            <span className="text-zinc-700" aria-hidden="true">/</span>
            <span>Cinematic Lighting</span>
          </div>

          <button
            type="button"
            onClick={onBookMahar}
            className="inline-flex items-center justify-center gap-2.5 min-h-[46px] px-6 text-xs font-semibold tracking-[0.14em] uppercase text-white border border-white/25 hover:border-cyan-400/70 bg-white/5 hover:bg-white/10 rounded-sm transition-colors cursor-pointer shrink-0"
          >
            <span>BOOK MAHAR PHOTOGRAPHY</span>
            <ArrowRight className="w-4 h-4 text-cyan-300" />
          </button>
        </div>
      </div>

      {/* Fullscreen Detail Lightbox */}
      <AnimatePresence>
        {activeItem && activeIndex !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
            onClick={() => setActiveIndex(null)}
          >
            <button
              type="button"
              aria-label="Tutup pratinjau"
              onClick={() => setActiveIndex(null)}
              className="absolute top-5 right-5 w-11 h-11 inline-flex items-center justify-center border border-white/20 text-white bg-black/60 hover:bg-white/10 rounded-sm cursor-pointer z-20"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              type="button"
              aria-label="Foto sebelumnya"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((activeIndex - 1 + MAHAR_COLLECTION.length) % MAHAR_COLLECTION.length);
              }}
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 inline-flex items-center justify-center border border-white/20 text-white bg-black/60 hover:bg-white/10 rounded-sm cursor-pointer z-20"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              aria-label="Foto berikutnya"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((activeIndex + 1) % MAHAR_COLLECTION.length);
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
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_320px] bg-[#0d0d12] border border-white/15 overflow-hidden max-h-[90vh]"
            >
              <div className="bg-black flex items-center justify-center max-h-[60vh] md:max-h-[82vh] overflow-hidden">
                <StudioImage
                  src={activeItem.image}
                  alt={activeItem.imageAlt}
                  fallbackTitle={activeItem.title}
                  loading="eager"
                  className="w-full h-full max-h-[60vh] md:max-h-[82vh] object-contain"
                />
              </div>
              <div className="p-6 flex flex-col justify-between gap-6 border-t md:border-t-0 md:border-l border-white/10">
                <div className="space-y-3">
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-cyan-300">
                    0{activeIndex + 1} / 0{MAHAR_COLLECTION.length} · {activeItem.subtitle}
                  </p>
                  <h3 className="font-display text-2xl font-light text-white leading-tight">
                    {activeItem.title}
                  </h3>
                  <p className="text-sm text-zinc-300 leading-relaxed">{activeItem.description}</p>
                  <p className="text-xs font-mono text-zinc-500 pt-2">
                    Lighting: {activeItem.lightingNote}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveIndex(null);
                    onBookMahar();
                  }}
                  className="w-full min-h-[46px] px-5 text-xs font-semibold tracking-[0.14em] uppercase text-white bg-neon-gradient hover:brightness-110 rounded-sm cursor-pointer"
                >
                  BOOK MAHAR PHOTOGRAPHY
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
