import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Info, X } from 'lucide-react';

import Preloader from './components/Preloader';
import ScrollProgress from './components/ScrollProgress';
import CustomCursor from './components/CustomCursor';
import Navbar from './components/Navbar';
import CinematicJourney from './components/cinematic/CinematicJourney';
import Hero from './components/Hero';
import About from './components/About';
import Education from './components/Education';
import Skills from './components/Skills';
import Projects from './components/Projects';
import Contact from './components/Contact';
import Footer from './components/Footer';
import { PortfolioProvider } from './context/PortfolioContext';
import AdminAuthModal from './components/admin/AdminAuthModal';
import AdminDashboardModal from './components/admin/AdminDashboardModal';
import './App.css';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [showIntro, setShowIntro] = useState(true);
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef(null);

  const handleSkipIntro = useCallback(() => {
    setShowIntro(false);
  }, []);

  useEffect(() => {
    if (!showIntro) {
      ScrollTrigger.refresh();
      window.scrollTo({ top: 0, behavior: 'auto' });
      const homeEl = document.getElementById('home');
      if (homeEl) {
        homeEl.focus({ preventScroll: true });
      }
    }
  }, [showIntro]);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage('');
    }, 5000);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage('');
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Ensure ScrollTrigger recalculates positions after preloader clears & fonts settle
  useEffect(() => {
    if (!isLoading) {
      const refreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 150);

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => ScrollTrigger.refresh());
      }

      return () => window.clearTimeout(refreshTimer);
    }
    return undefined;
  }, [isLoading]);

  const handlePreloaderComplete = useCallback(() => {
    setIsLoading(false);
  }, []);

  return (
    <PortfolioProvider>
      <MotionConfig reducedMotion="user">
        <div className="app-shell">
          <a href="#main-content" className="skip-link">
            Skip to main content
          </a>

          <Preloader isVisible={isLoading} onComplete={handlePreloaderComplete} />
          <ScrollProgress />
          <CustomCursor />

          <div className="ambient-grid" aria-hidden="true" />
          <div className="studio-grain" aria-hidden="true" />

          <Navbar />

          <main id="main-content" className="app-main">
            {showIntro && (
              <CinematicJourney onSkipIntro={handleSkipIntro} onNotify={showToast} />
            )}
            <Hero ready={!isLoading} onNotify={showToast} />
            <div className="section-divider" aria-hidden="true" />
            <About />
            <div className="section-divider" aria-hidden="true" />
            <Education />
            <div className="section-divider" aria-hidden="true" />
            <Skills />
            <div className="section-divider" aria-hidden="true" />
            <Projects onNotify={showToast} />
            <div className="section-divider" aria-hidden="true" />
            <Contact onNotify={showToast} />
          </main>

          <Footer onNotify={showToast} />

          <AdminAuthModal />
          <AdminDashboardModal onNotify={showToast} />

          {/* Interactive feedback toast for placeholder links & frontend form */}
          <AnimatePresence>
            {toastMessage && (
              <motion.div
                className="portfolio-toast"
                role="status"
                aria-live="polite"
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.96 }}
                transition={{ duration: 0.22 }}
              >
                <Info size={18} className="portfolio-toast__icon" aria-hidden="true" />
                <span>{toastMessage}</span>
                <button
                  type="button"
                  onClick={dismissToast}
                  className="portfolio-toast__close"
                  aria-label="Dismiss notification"
                >
                  <X size={16} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </MotionConfig>
    </PortfolioProvider>
  );
}
