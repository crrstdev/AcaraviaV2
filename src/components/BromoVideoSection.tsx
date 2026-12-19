import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Film, Maximize, Pause, Play, X } from 'lucide-react';
import { BROMO_VIDEOS, type BromoVideoItem } from '../config/siteConfig';
import { resolveVideoSource } from '../utils/filters';
import { StudioImage } from './StudioImage';

interface BromoVideoSectionProps {
  onBookBromoVideo: (videoTitle?: string) => void;
}

export function BromoVideoSection({ onBookBromoVideo }: BromoVideoSectionProps) {
  const prefersReduced = useReducedMotion();
  const [activeVideo, setActiveVideo] = useState<BromoVideoItem | null>(null);
  const [posterMotion, setPosterMotion] = useState(true);
  const playerContainerRef = useRef<HTMLDivElement>(null);

  const parsedSource = activeVideo ? resolveVideoSource(activeVideo.videoUrl) : null;

  useEffect(() => {
    if (!activeVideo) return;
    setPosterMotion(true);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveVideo(null);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeVideo]);

  const handleFullscreen = () => {
    const el = playerContainerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  };

  return (
    <section
      id="bromo-motion"
      aria-labelledby="bromo-motion-heading"
      className="relative bg-[#070709] text-white py-20 sm:py-28 border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12 sm:space-y-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-fuchsia-300">
              Bromo in Motion
            </p>
            <h2
              id="bromo-motion-heading"
              className="font-display font-light text-3xl sm:text-5xl lg:text-[3.25rem] tracking-[-0.02em] leading-[1.08] text-white"
            >
              FEEL THE NATURE.{' '}
              <span className="text-neon-gradient font-normal">EXPERIENCE THE MOMENT.</span>
            </h2>
            <div className="h-[2px] w-20 bg-neon-gradient rounded-full" />
          </div>

          <p className="text-sm text-zinc-300 leading-relaxed max-w-md">
            Eksplorasi konsep visual videografi sinematik kawasan Gunung Bromo dalam rasio 16:9.
            Setiap reel mendukung pemutaran MP4 langsung maupun embed YouTube resmi dari konfigurasi
            studio.
          </p>
        </div>

        {/* 16:9 Video Thumbnail Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {BROMO_VIDEOS.map((item, idx) => {
            const source = resolveVideoSource(item.videoUrl);
            const hasRealVideo = source.type !== 'none';

            return (
              <motion.article
                key={item.id}
                initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.5, delay: (idx % 4) * 0.06 }}
                className={`group neon-border-card bg-[#0d0d12] border border-white/10 overflow-hidden flex flex-col ${
                  idx === 0 || idx === 1 ? 'sm:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveVideo(item)}
                  aria-label={`${hasRealVideo ? 'Putar video' : 'Buka pratinjau'} ${item.title}`}
                  className="relative aspect-[16/9] w-full overflow-hidden bg-black text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
                >
                  <StudioImage
                    src={item.poster}
                    alt={item.posterAlt}
                    fallbackTitle={item.title}
                    className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 brightness-[0.86]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/15" />

                  {/* Play button */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border border-white/40 bg-black/55 backdrop-blur-sm flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:border-cyan-300 group-hover:bg-black/75">
                      <Play className="w-5 h-5 sm:w-6 sm:h-6 text-white fill-white ml-0.5" />
                    </span>
                  </div>

                  {/* Top labels */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.14em]">
                    <span className="bg-black/65 backdrop-blur-sm border border-white/15 px-2.5 py-1 text-zinc-200">
                      {item.category}
                    </span>
                    <span className="bg-black/65 backdrop-blur-sm border border-white/15 px-2 py-1 text-cyan-300 tabular-nums">
                      {item.duration}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                    <h3 className="font-display text-base sm:text-lg font-medium text-white leading-snug">
                      {item.title}
                    </h3>
                  </div>
                </button>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3 border-t border-white/10">
                  <p className="text-xs text-zinc-400 leading-relaxed">{item.description}</p>
                  <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[10px] font-mono uppercase tracking-[0.12em]">
                    <span className={hasRealVideo ? 'text-cyan-300' : 'text-zinc-500'}>
                      {hasRealVideo ? 'Ready to Play · 16:9' : 'Poster Preview'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveVideo(item)}
                      className="text-zinc-200 hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      {hasRealVideo ? 'Play' : 'Preview'}
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* Honest configurable notice for producer */}
        <div className="bg-[#0c0c11] border border-white/10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Film className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs sm:text-sm font-medium text-white">
                Ingin memesan produksi film panorama Bromo sesuai konsep Anda?
              </p>
              <p className="text-xs text-zinc-400">
                File video MP4 atau link YouTube reel dapat ditambahkan langsung pada properti{' '}
                <code className="font-mono text-zinc-200">videoUrl</code> di konfigurasi studio.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onBookBromoVideo()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 text-xs font-semibold tracking-[0.12em] uppercase text-white border border-white/25 hover:border-cyan-400/70 bg-white/5 hover:bg-white/10 rounded-sm transition-colors cursor-pointer shrink-0"
          >
            <span>GET A QUOTE</span>
            <ArrowRight className="w-4 h-4 text-cyan-300" />
          </button>
        </div>
      </div>

      {/* Responsive 16:9 Video Player Modal */}
      <AnimatePresence>
        {activeVideo && parsedSource && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={activeVideo.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
            onClick={() => setActiveVideo(null)}
          >
            <button
              type="button"
              aria-label="Tutup pemutar video"
              onClick={() => setActiveVideo(null)}
              className="absolute top-5 right-5 w-11 h-11 inline-flex items-center justify-center border border-white/20 text-white bg-black/60 hover:bg-white/10 rounded-sm cursor-pointer z-20"
            >
              <X className="w-5 h-5" />
            </button>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl bg-[#0b0b10] border border-white/15 overflow-hidden"
            >
              <div
                ref={playerContainerRef}
                className="relative w-full aspect-[16/9] bg-black overflow-hidden"
              >
                {parsedSource.type === 'youtube' ? (
                  <iframe
                    src={parsedSource.embedUrl}
                    title={activeVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : parsedSource.type === 'mp4' ? (
                  <video
                    src={parsedSource.embedUrl}
                    poster={activeVideo.poster}
                    controls
                    autoPlay
                    playsInline
                    className="w-full h-full object-contain bg-black"
                  />
                ) : (
                  <>
                    <StudioImage
                      src={activeVideo.poster}
                      alt={activeVideo.posterAlt}
                      fallbackTitle={activeVideo.title}
                      loading="eager"
                      className={`w-full h-full object-cover ${
                        posterMotion && !prefersReduced ? 'cinema-ken-burns' : ''
                      }`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/35" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3">
                      <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan-300 bg-black/70 border border-white/15 px-3 py-1">
                        Preview Frame · URL Video Belum Diatur
                      </span>
                      <p className="text-sm text-zinc-200 max-w-md leading-relaxed bg-black/55 backdrop-blur-sm px-4 py-2.5 border border-white/10">
                        File video belum diunggah. Tambahkan URL MP4 atau YouTube pada item{' '}
                        <strong className="text-white">{activeVideo.title}</strong> di{' '}
                        <code className="font-mono text-cyan-300">src/config/siteConfig.ts</code>{' '}
                        untuk mengaktifkan pemutaran penuh.
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/10">
                <div className="space-y-1">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-cyan-300">
                    {activeVideo.category} · {activeVideo.duration}
                  </p>
                  <h3 className="font-display text-xl font-medium text-white">
                    {activeVideo.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 max-w-xl">
                    {activeVideo.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {parsedSource.type === 'none' && (
                    <button
                      type="button"
                      onClick={() => setPosterMotion((prev) => !prev)}
                      className="inline-flex items-center gap-2 min-h-[42px] px-4 text-xs font-medium text-zinc-200 border border-white/20 hover:bg-white/10 rounded-sm cursor-pointer"
                    >
                      {posterMotion ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Pause Motion</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>Play Motion</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleFullscreen}
                    className="inline-flex items-center gap-2 min-h-[42px] px-4 text-xs font-medium text-zinc-200 border border-white/20 hover:bg-white/10 rounded-sm cursor-pointer"
                  >
                    <Maximize className="w-3.5 h-3.5" />
                    <span>Fullscreen</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const title = activeVideo.title;
                      setActiveVideo(null);
                      onBookBromoVideo(title);
                    }}
                    className="inline-flex items-center gap-2 min-h-[42px] px-4 text-xs font-semibold tracking-[0.1em] uppercase text-white bg-neon-gradient hover:brightness-110 rounded-sm cursor-pointer"
                  >
                    <span>Book Similar</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
