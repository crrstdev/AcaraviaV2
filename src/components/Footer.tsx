import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../config/siteConfig';
import { AcaraviaLogo } from './AcaraviaLogo';

export function Footer() {
  return (
    <footer className="bg-[#050507] text-zinc-400 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-3">
            <Link to="/" aria-label="ACARAVIA Home" className="inline-block">
              <AcaraviaLogo variant="horizontal" theme="dark" showSubtitle />
            </Link>
            <p className="text-xs text-zinc-400 max-w-sm">
              Creative visual stories from Malang Raya.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium tracking-[0.06em] text-zinc-300"
          >
            <Link to="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <span className="text-zinc-700" aria-hidden="true">|</span>
            <Link to="/services" className="hover:text-white transition-colors">
              Services
            </Link>
            <span className="text-zinc-700" aria-hidden="true">|</span>
            <Link to="/wedding-mahar" className="hover:text-white transition-colors">
              Wedding Mahar
            </Link>
            <span className="text-zinc-700" aria-hidden="true">|</span>
            <Link to="/bromo-experience" className="hover:text-white transition-colors">
              Bromo Experience
            </Link>
            <span className="text-zinc-700" aria-hidden="true">|</span>
            <Link to="/service-area" className="hover:text-white transition-colors">
              Service Area
            </Link>
            <span className="text-zinc-700" aria-hidden="true">|</span>
            <Link to="/contact" className="hover:text-white transition-colors">
              Contact
            </Link>
          </nav>
        </div>

        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-4 text-zinc-300">
            <a
              href={SITE_CONFIG.contact.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-cyan-300 transition-colors"
            >
              Instagram
            </a>
            <span className="text-zinc-700" aria-hidden="true">|</span>
            <a
              href={SITE_CONFIG.contact.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-violet-300 transition-colors"
            >
              TikTok
            </a>
          </div>

          <p className="text-zinc-500">
            © 2026 ACARAVIA. All Rights Reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
