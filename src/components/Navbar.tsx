import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { AcaraviaLogo } from './AcaraviaLogo';

interface NavItem {
  label: string;
  sectionId: string;
  path: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Home', sectionId: 'home', path: '/' },
  { label: 'Services', sectionId: 'services', path: '/services' },
  { label: 'Wedding Mahar', sectionId: 'wedding-mahar', path: '/wedding-mahar' },
  { label: 'Bromo Experience', sectionId: 'bromo-landscape', path: '/bromo-experience' },
  { label: 'Service Area', sectionId: 'service-area', path: '/service-area' },
  { label: 'About Us', sectionId: 'about', path: '/about' },
  { label: 'Contact', sectionId: 'contact', path: '/contact' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const handleNavClick = (item: NavItem) => {
    setMobileOpen(false);
    if (location.pathname === '/') {
      const target = document.getElementById(item.sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (item.sectionId === 'home') {
      navigate('/');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    navigate(item.path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookClick = () => {
    setMobileOpen(false);
    if (location.pathname === '/') {
      document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/booking');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
        scrolled || mobileOpen
          ? 'bg-[#070709]/92 backdrop-blur-md border-b border-white/10'
          : 'bg-gradient-to-b from-black/80 via-black/40 to-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 h-16 md:h-20 flex items-center justify-between gap-4 xl:gap-8">
        {/* Zone 1: Brand SVG Logo */}
        <Link
          to="/"
          onClick={() => {
            setMobileOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          aria-label="ACARAVIA Home"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-sm shrink-0"
        >
          <AcaraviaLogo variant="horizontal" theme="dark" />
        </Link>

        {/* Zone 2: Minimal Navigation Links (no Team / Portfolio) */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-5 xl:gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive =
              (item.path === '/' && location.pathname === '/' && item.sectionId === 'home') ||
              (item.path !== '/' && location.pathname === item.path);

            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item)}
                className={`text-[13px] font-medium tracking-[0.03em] transition-colors whitespace-nowrap shrink-0 cursor-pointer hover:text-white hover:underline underline-offset-8 decoration-cyan-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-sm ${
                  isActive ? 'text-white' : 'text-zinc-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleBookClick}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-[11px] font-semibold tracking-[0.14em] uppercase text-white bg-white/5 hover:bg-white/10 border border-white/25 hover:border-cyan-400/80 rounded-sm transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            BOOK NOW
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-zinc-100 border border-white/20 rounded-sm bg-black/50 hover:bg-white/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden bg-[#070709]/98 border-t border-white/10 px-5 py-5 space-y-1"
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item)}
                className="flex items-center w-full min-h-[44px] px-2 text-left text-base font-display font-medium tracking-wide text-zinc-200 hover:text-white hover:bg-white/5 rounded-sm transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <div className="pt-4 mt-3 border-t border-white/10">
              <button
                type="button"
                onClick={handleBookClick}
                className="w-full min-h-[48px] px-5 text-xs font-semibold tracking-[0.14em] uppercase text-white bg-neon-gradient rounded-sm cursor-pointer"
              >
                BOOK NOW
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
