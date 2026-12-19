import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ROUTE_META, type BookingServiceOption } from './config/siteConfig';
import { LoadingScreen } from './components/LoadingScreen';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { WeddingMaharSection } from './components/WeddingMaharSection';
import { BromoLandscapeSection } from './components/BromoLandscapeSection';
import { BromoVideoSection } from './components/BromoVideoSection';
import { ServicesSection } from './components/ServicesSection';
import { ServiceAreaSection } from './components/ServiceAreaSection';
import { AboutSection } from './components/AboutSection';
import { BookingSection, type BookingPrefill } from './components/BookingSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { BackToTop } from './components/BackToTop';

function SeoHeadSync() {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = ROUTE_META[pathname] || ROUTE_META['/'];
    document.title = meta.title;

    let descEl = document.querySelector('meta[name="description"]');
    if (!descEl) {
      descEl = document.createElement('meta');
      descEl.setAttribute('name', 'description');
      document.head.appendChild(descEl);
    }
    descEl.setAttribute('content', meta.description);

    let canonicalEl = document.querySelector('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', meta.canonical);
  }, [pathname]);

  return null;
}

function PageContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const [bookingPrefill, setBookingPrefill] = useState<BookingPrefill | null>(null);

  const navigateToBooking = (serviceType: BookingServiceOption, details?: string, notes?: string) => {
    setBookingPrefill({ serviceType, details, notes });
    if (location.pathname === '/') {
      document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/booking');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleExploreSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleHeroBook = () => {
    document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#070709] text-zinc-100 overflow-x-clip">
      <SeoHeadSync />
      <LoadingScreen />
      <Navbar />

      <main className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <>
                <HeroSection
                  onBookNow={handleHeroBook}
                  onExploreSection={handleExploreSection}
                />
                <WeddingMaharSection
                  onBookMahar={() =>
                    navigateToBooking(
                      'Wedding Mahar Photography',
                      'Fotografi detail mahar pernikahan (mohon info ketersediaan jadwal).',
                    )
                  }
                />
                <BromoLandscapeSection />
                <BromoVideoSection
                  onBookBromoVideo={(title) =>
                    navigateToBooking(
                      'Bromo Cinematic Videography',
                      title
                        ? `Produksi videografi cinematic Bromo dengan referensi: ${title}.`
                        : 'Produksi videografi cinematic panorama Gunung Bromo.',
                    )
                  }
                />
                <ServicesSection
                  onBookService={(option, detailNote) => navigateToBooking(option, detailNote)}
                />
                <ServiceAreaSection />
                <AboutSection />
                <BookingSection prefill={bookingPrefill} />
                <ContactSection />
              </>
            }
          />
          <Route
            path="/services"
            element={
              <div className="pt-16 md:pt-20">
                <ServicesSection
                  onBookService={(option, detailNote) => navigateToBooking(option, detailNote)}
                />
                <BookingSection prefill={bookingPrefill} />
              </div>
            }
          />
          <Route
            path="/wedding-mahar"
            element={
              <div className="pt-16 md:pt-20">
                <WeddingMaharSection
                  onBookMahar={() =>
                    navigateToBooking(
                      'Wedding Mahar Photography',
                      'Fotografi detail mahar pernikahan (mohon info ketersediaan jadwal).',
                    )
                  }
                />
                <BookingSection prefill={bookingPrefill} />
              </div>
            }
          />
          <Route
            path="/bromo-experience"
            element={
              <div className="pt-16 md:pt-20">
                <BromoLandscapeSection />
                <BromoVideoSection
                  onBookBromoVideo={(title) =>
                    navigateToBooking(
                      'Bromo Cinematic Videography',
                      title
                        ? `Produksi videografi cinematic Bromo dengan referensi: ${title}.`
                        : 'Produksi videografi cinematic panorama Gunung Bromo.',
                    )
                  }
                />
                <BookingSection prefill={bookingPrefill} />
              </div>
            }
          />
          <Route
            path="/service-area"
            element={
              <div className="pt-16 md:pt-20">
                <ServiceAreaSection />
                <ContactSection />
              </div>
            }
          />
          <Route
            path="/about"
            element={
              <div className="pt-16 md:pt-20">
                <AboutSection />
                <ServiceAreaSection />
                <ContactSection />
              </div>
            }
          />
          <Route
            path="/booking"
            element={
              <div className="pt-16 md:pt-20">
                <BookingSection prefill={bookingPrefill} />
              </div>
            }
          />
          <Route
            path="/contact"
            element={
              <div className="pt-16 md:pt-20">
                <ContactSection />
              </div>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <Footer />
      <BackToTop />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <PageContent />
      </BrowserRouter>
    </MotionConfig>
  );
}
