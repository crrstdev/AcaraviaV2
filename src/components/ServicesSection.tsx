import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, MapPin, X } from 'lucide-react';
import {
  PRIMARY_SERVICES,
  type BookingServiceOption,
  type PrimaryServiceItem,
} from '../config/siteConfig';
import { StudioImage } from './StudioImage';

interface ServicesSectionProps {
  onBookService: (serviceOption: BookingServiceOption, detailNote?: string) => void;
}

export function ServicesSection({ onBookService }: ServicesSectionProps) {
  const prefersReduced = useReducedMotion();
  const [selectedService, setSelectedService] = useState<PrimaryServiceItem | null>(null);

  useEffect(() => {
    if (!selectedService) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedService(null);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedService]);

  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="relative bg-[#070709] text-white py-20 sm:py-28 border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12 sm:space-y-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-4 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
              Our Services
            </p>
            <h2
              id="services-heading"
              className="font-display font-light text-3xl sm:text-5xl tracking-[-0.02em] leading-[1.08] text-white"
            >
              TWO FOCUSED <span className="text-neon-gradient font-normal">EXPERIENCES.</span>
            </h2>
            <div className="h-[2px] w-20 bg-neon-gradient rounded-full" />
          </div>

          <p className="text-sm text-zinc-400 max-w-sm leading-relaxed">
            ACARAVIA berfokus pada dua kategori utama untuk menjaga ketajaman artistik dan kualitas
            produksi di wilayah Malang Raya.
          </p>
        </div>

        {/* Strictly 2 primary categories */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
          {PRIMARY_SERVICES.map((service, idx) => (
            <motion.article
              key={service.id}
              initial={prefersReduced ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: idx * 0.1 }}
              className="group neon-border-card bg-[#0d0d12] border border-white/12 overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-black">
                <StudioImage
                  src={service.image}
                  alt={service.imageAlt}
                  fallbackTitle={service.title}
                  objectPosition={service.objectPosition}
                  className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 brightness-[0.86]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d12] via-black/25 to-transparent" />
                <span className="absolute top-4 left-4 font-mono text-[11px] uppercase tracking-[0.18em] text-cyan-300 bg-black/70 backdrop-blur-sm border border-white/15 px-3 py-1">
                  {service.categoryCode}
                </span>
              </div>

              <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <h3 className="font-display text-2xl sm:text-[1.65rem] font-normal tracking-[-0.01em] text-white leading-snug">
                    {service.title}
                  </h3>
                  <p className="text-sm text-zinc-300 leading-relaxed">{service.description}</p>
                  <p className="inline-flex items-center gap-2 text-xs text-zinc-400 pt-1">
                    <MapPin className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                    <span>{service.serviceAreaLabel}</span>
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setSelectedService(service)}
                    className="flex-1 min-h-[46px] px-5 text-xs font-semibold tracking-[0.12em] uppercase text-zinc-200 hover:text-white border border-white/20 hover:border-white/40 bg-white/5 hover:bg-white/10 rounded-sm transition-colors cursor-pointer"
                  >
                    Detail Layanan
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onBookService(
                        service.bookingOption,
                        `Tertarik dengan layanan ${service.title}.`,
                      )
                    }
                    className="flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-5 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-neon-gradient hover:brightness-110 rounded-sm transition-all cursor-pointer"
                  >
                    <span>Booking Now</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>

      {/* Service Detail Modal */}
      <AnimatePresence>
        {selectedService && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={selectedService.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
            onClick={() => setSelectedService(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-2xl w-full bg-[#0d0d12] border border-white/15 overflow-hidden max-h-[90vh] overflow-y-auto"
            >
              <button
                type="button"
                aria-label="Tutup detail layanan"
                onClick={() => setSelectedService(null)}
                className="absolute top-4 right-4 z-10 w-10 h-10 inline-flex items-center justify-center border border-white/20 text-white bg-black/65 hover:bg-white/10 rounded-sm cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="relative aspect-[16/9] bg-black">
                <StudioImage
                  src={selectedService.image}
                  alt={selectedService.imageAlt}
                  fallbackTitle={selectedService.title}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d12] via-black/30 to-transparent" />
                <div className="absolute bottom-4 left-6 right-16">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-cyan-300">
                    {selectedService.categoryCode}
                  </p>
                  <h3 className="font-display text-2xl font-normal text-white mt-0.5">
                    {selectedService.title}
                  </h3>
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                <p className="text-sm text-zinc-300 leading-relaxed">
                  {selectedService.fullDescription}
                </p>

                <div className="space-y-2.5">
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-zinc-400">
                    Fokus Layanan
                  </p>
                  <ul className="space-y-2">
                    {selectedService.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-zinc-200">
                        <Check className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-white/[0.03] border border-white/10 p-4 space-y-1.5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-violet-300">
                    Area Pelayanan &amp; Ketentuan
                  </p>
                  <p className="text-xs text-zinc-200 font-medium">
                    {selectedService.serviceAreaLabel}
                  </p>
                  {selectedService.notes.map((note) => (
                    <p key={note} className="text-xs text-zinc-400 leading-relaxed">
                      • {note}
                    </p>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedService(null)}
                    className="min-h-[46px] px-5 text-xs font-medium uppercase tracking-[0.1em] text-zinc-300 border border-white/20 hover:bg-white/5 rounded-sm cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = selectedService;
                      setSelectedService(null);
                      onBookService(
                        chosen.bookingOption,
                        `Tertarik dengan layanan ${chosen.title}.`,
                      );
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-5 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-neon-gradient hover:brightness-110 rounded-sm cursor-pointer"
                  >
                    <span>Booking Now — Get a Quote</span>
                    <ArrowRight className="w-4 h-4" />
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
