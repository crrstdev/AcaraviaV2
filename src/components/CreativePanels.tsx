import { useId, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HERO_PANELS, type HeroPanelItem } from '../config/siteConfig';
import { StudioImage } from './StudioImage';

interface CreativePanelsProps {
  onSelectPanel?: (targetSection: string) => void;
}

function NeonOutlineNumeral({ number, isActive }: { number: string; isActive: boolean }) {
  const uid = useId().replace(/:/g, '');
  const gradId = `acvNumGrad-${number}-${uid}`;
  return (
    <svg
      viewBox="0 0 260 220"
      className={`w-[104%] max-w-[350px] h-auto select-none pointer-events-none neon-numeral-glow transition-transform duration-500 ${
        isActive ? 'scale-[1.03]' : 'scale-100'
      }`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#22d3ee">
            <animate
              attributeName="stop-color"
              values="#22d3ee;#60a5fa;#c084fc;#f472b6;#22d3ee"
              dur="8s"
              repeatCount="indefinite"
            />
          </stop>
          <stop offset="50%" stopColor="#8b5cf6">
            <animate
              attributeName="stop-color"
              values="#8b5cf6;#ec4899;#22d3ee;#3b82f6;#8b5cf6"
              dur="8s"
              repeatCount="indefinite"
            />
          </stop>
          <stop offset="100%" stopColor="#ec4899">
            <animate
              attributeName="stop-color"
              values="#ec4899;#22d3ee;#60a5fa;#a855f7;#ec4899"
              dur="8s"
              repeatCount="indefinite"
            />
          </stop>
        </linearGradient>
      </defs>
      <text
        x="4"
        y="178"
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="2.8"
        strokeLinejoin="round"
        style={{
          fontFamily: '"Outfit", sans-serif',
          fontWeight: 300,
          fontSize: '190px',
          letterSpacing: '-0.06em',
        }}
      >
        {number}
      </text>
    </svg>
  );
}

function PanelCard({
  panel,
  isHovered,
  onHoverStart,
  onHoverEnd,
  onClick,
  index,
  parallaxY,
}: {
  panel: HeroPanelItem;
  isHovered: boolean;
  onHoverStart: () => void;
  onHoverEnd: () => void;
  onClick: () => void;
  index: number;
  parallaxY: MotionValue<number>;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onMouseEnter={onHoverStart}
      onMouseLeave={onHoverEnd}
      onFocus={onHoverStart}
      onBlur={onHoverEnd}
      initial={prefersReduced ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.12 + index * 0.1, ease: [0.16, 1, 0.3, 1] }}
      style={{
        flexGrow: isHovered ? 1.38 : 1,
      }}
      className="group relative flex-1 min-w-0 h-full overflow-hidden text-left border-l border-white/10 first:border-l-0 transition-[flex-grow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
      aria-label={`${panel.number} ${panel.title}: ${panel.description}`}
    >
      {/* Parallax Photo Layer */}
      <motion.div
        className="absolute inset-0 -top-8 -bottom-8"
        style={{ y: parallaxY }}
      >
        <StudioImage
          src={panel.image}
          alt={panel.imageAlt}
          fallbackTitle={panel.title}
          objectPosition={panel.objectPosition}
          loading="eager"
          className={`w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isHovered ? 'scale-105 brightness-105' : 'scale-100 brightness-[0.72]'
          }`}
        />
      </motion.div>

      {/* Atmospheric Dark Scrim + Subtle Neon Tint */}
      <div
        className={`absolute inset-0 bg-gradient-to-b ${panel.accentOverlay} pointer-events-none transition-opacity duration-500 ${
          isHovered ? 'opacity-80' : 'opacity-95'
        }`}
      />

      {/* Panel Foreground Content */}
      <div className="relative z-10 h-full flex flex-col justify-between pt-24 lg:pt-28 pb-10 px-6 xl:px-8">
        {/* Top label */}
        <div className="space-y-1.5">
          <span className="block font-display text-xs font-medium tracking-[0.14em] text-zinc-200/90">
            {panel.label}
          </span>
        </div>

        {/* Center oversized neon outline numeral */}
        <div className="flex items-center -ml-2">
          <NeonOutlineNumeral number={panel.number} isActive={isHovered} />
        </div>

        {/* Bottom description */}
        <div className="space-y-2 max-w-[240px]">
          <h2 className="font-display text-sm font-semibold tracking-[0.12em] text-white">
            {panel.title}
          </h2>
          <p className="text-sm text-zinc-300 leading-relaxed">
            {panel.description}
          </p>
          <div className="pt-1 flex items-center gap-2 text-[11px] font-medium tracking-[0.12em] uppercase text-cyan-300/90 opacity-80 group-hover:opacity-100 transition-opacity">
            <span>Explore</span>
            <ChevronRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
          </div>
        </div>
      </div>
    </motion.button>
  );
}

export function CreativePanels({ onSelectPanel }: CreativePanelsProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [mobileIdx, setMobileIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });
  const scrollShiftA = useTransform(scrollYProgress, [0, 1], [0, prefersReduced ? 0 : 28]);
  const scrollShiftB = useTransform(scrollYProgress, [0, 1], [0, prefersReduced ? 0 : -24]);
  const scrollShiftC = useTransform(scrollYProgress, [0, 1], [0, prefersReduced ? 0 : 20]);
  const panelParallax = [scrollShiftA, scrollShiftB, scrollShiftC];

  const handleSelect = (targetSection: string) => {
    if (onSelectPanel) {
      onSelectPanel(targetSection);
      return;
    }
    const id = targetSection.replace('#', '');
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollMobileTo = (nextIndex: number) => {
    const clamped = (nextIndex + HERO_PANELS.length) % HERO_PANELS.length;
    setMobileIdx(clamped);
    const el = carouselRef.current;
    if (!el) return;
    const child = el.children[clamped] as HTMLElement | undefined;
    if (child) {
      el.scrollTo({ left: child.offsetLeft - 20, behavior: 'smooth' });
    }
  };

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el) return;
    const center = el.scrollLeft + el.clientWidth / 2;
    let closest = 0;
    let minDist = Number.POSITIVE_INFINITY;
    Array.from(el.children).forEach((child, idx) => {
      const htmlEl = child as HTMLElement;
      const dist = Math.abs(htmlEl.offsetLeft + htmlEl.offsetWidth / 2 - center);
      if (dist < minDist) {
        minDist = dist;
        closest = idx;
      }
    });
    setMobileIdx(closest);
  };

  return (
    <div ref={containerRef} className="w-full h-full overflow-hidden">
      {/* Desktop 3-column vertical split */}
      <div
        className="hidden lg:flex w-full h-full min-h-[100svh]"
        data-testid="hero-panels-desktop"
      >
        {HERO_PANELS.map((panel, idx) => (
          <PanelCard
            key={panel.number}
            panel={panel}
            index={idx}
            isHovered={hoveredIdx === idx}
            onHoverStart={() => setHoveredIdx(idx)}
            onHoverEnd={() => setHoveredIdx(null)}
            onClick={() => handleSelect(panel.targetSection)}
            parallaxY={panelParallax[idx]}
          />
        ))}
      </div>

      {/* Mobile / Tablet horizontal swipe carousel */}
      <div className="lg:hidden relative">
        <div
          ref={carouselRef}
          onScroll={handleCarouselScroll}
          className="flex gap-4 overflow-x-auto snap-x snap-mandatory px-5 pb-4 no-scrollbar"
          data-testid="hero-panels-mobile"
        >
          {HERO_PANELS.map((panel) => (
            <button
              key={panel.number}
              type="button"
              onClick={() => handleSelect(panel.targetSection)}
              className="relative snap-center shrink-0 w-[84vw] sm:w-[68vw] aspect-[3/4] max-h-[500px] overflow-hidden border border-white/15 bg-zinc-950 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              aria-label={`${panel.number} ${panel.title}: ${panel.description}`}
            >
              <div className="absolute inset-0">
                <StudioImage
                  src={panel.image}
                  alt={panel.imageAlt}
                  fallbackTitle={panel.title}
                  objectPosition={panel.objectPosition}
                  loading="eager"
                  className="w-full h-full object-cover brightness-[0.72]"
                />
              </div>
              <div className={`absolute inset-0 bg-gradient-to-b ${panel.accentOverlay}`} />
              <div className="relative z-10 h-full flex flex-col justify-between p-6">
                <span className="font-display text-xs font-medium tracking-[0.14em] text-zinc-100">
                  {panel.label}
                </span>
                <div className="flex items-center -ml-2">
                  <NeonOutlineNumeral number={panel.number} isActive={mobileIdx === Number(panel.number) - 1} />
                </div>
                <div className="space-y-1">
                  <h2 className="font-display text-sm font-semibold tracking-[0.12em] text-white">
                    {panel.title}
                  </h2>
                  <p className="text-sm text-zinc-200">{panel.description}</p>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Carousel controls */}
        <div className="px-5 pt-2 flex items-center justify-between">
          <div className="flex items-center gap-2" role="tablist" aria-label="Choose hero slide">
            {HERO_PANELS.map((panel, idx) => (
              <button
                key={panel.number}
                type="button"
                role="tab"
                aria-selected={mobileIdx === idx}
                aria-label={`Slide ${panel.number}`}
                onClick={() => scrollMobileTo(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  mobileIdx === idx ? 'w-8 bg-neon-gradient' : 'w-2.5 bg-white/25 hover:bg-white/45'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous panel"
              onClick={() => scrollMobileTo(mobileIdx - 1)}
              className="w-10 h-10 inline-flex items-center justify-center border border-white/20 text-zinc-200 hover:text-white rounded-sm cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next panel"
              onClick={() => scrollMobileTo(mobileIdx + 1)}
              className="w-10 h-10 inline-flex items-center justify-center border border-white/20 text-zinc-200 hover:text-white rounded-sm cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
