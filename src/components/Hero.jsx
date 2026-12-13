import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDownRight, Download, FileX2, Github, Linkedin, MoreVertical, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { PERSONAL_INFO } from '../data/portfolioData';
import { usePortfolio } from '../context/PortfolioContext';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useReducedMotion } from '../hooks/useReducedMotion';
import HeroScene3D from './webgl/HeroScene3D';
import WebGLErrorBoundary from './WebGLErrorBoundary';
import './Hero.css';

const STATUS_META = {
  initializing: {
    label: 'INIT // REALTIME-3D',
    tone: 'initializing',
  },
  live: {
    label: '',
    tone: 'live',
  },
  fallback: {
    label: 'FALLBACK // STATIC-2D',
    tone: 'fallback',
  },
};

function StaticHeroFallback() {
  return (
    <div className="hero-webgl-fallback" aria-hidden="true">
      <svg viewBox="0 0 600 600" fill="none" className="hero-fallback-svg">
        <defs>
          <radialGradient id="fallbackCore" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="#bfff00" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#1e222b" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#070709" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="300" cy="300" r="240" fill="url(#fallbackCore)" />
        <ellipse
          cx="300"
          cy="300"
          rx="210"
          ry="92"
          transform="rotate(-24 300 300)"
          stroke="rgba(191,255,0,0.28)"
          strokeWidth="1.2"
        />
        <ellipse
          cx="300"
          cy="300"
          rx="240"
          ry="110"
          transform="rotate(28 300 300)"
          stroke="rgba(212,215,223,0.16)"
          strokeWidth="1"
          strokeDasharray="6 8"
        />
      </svg>
    </div>
  );
}

export default function Hero({ ready, onNotify }) {
  const { resume, openProtectedManager } = usePortfolio();
  const prefersReducedMotion = useReducedMotion();
  const isDesktopPointer = useMediaQuery('(hover: hover) and (pointer: fine) and (min-width: 1024px)');
  const tiltEnabled = isDesktopPointer && !prefersReducedMotion;

  const heroRef = useRef(null);
  const cardRef = useRef(null);
  const resumeGroupRef = useRef(null);

  const [webglStatus, setWebglStatus] = useState('initializing');
  const [localTime, setLocalTime] = useState(null);
  const [resumeMenuOpen, setResumeMenuOpen] = useState(false);

  const headingWords = useMemo(() => PERSONAL_INFO.heroHeading.split(' '), []);

  // Live local clock updated every second using native Date API (SSR-safe mount)
  useEffect(() => {
    const formatNow = () =>
      new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

    setLocalTime(formatNow());
    const intervalId = window.setInterval(() => {
      setLocalTime(formatNow());
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, []);

  // Damped 3D profile card tilt & dynamic specular light tracking (desktop fine-pointer only)
  useEffect(() => {
    const card = cardRef.current;
    if (!card || !tiltEnabled) {
      if (card) {
        card.style.transform = '';
        card.classList.remove('is-tilting');
      }
      return undefined;
    }

    let targetRx = 0;
    let targetRy = 0;
    let currentRx = 0;
    let currentRy = 0;
    let rafId = null;
    let isHovered = false;

    const animateTilt = () => {
      currentRx += (targetRx - currentRx) * 0.12;
      currentRy += (targetRy - currentRy) * 0.12;

      card.style.transform = `perspective(1050px) rotateX(${currentRx.toFixed(3)}deg) rotateY(${currentRy.toFixed(3)}deg)`;

      const settled =
        !isHovered && Math.abs(currentRx) < 0.02 && Math.abs(currentRy) < 0.02;

      if (settled) {
        card.style.transform = '';
        card.classList.remove('is-tilting');
        rafId = null;
        return;
      }

      rafId = window.requestAnimationFrame(animateTilt);
    };

    const ensureLoop = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(animateTilt);
      }
    };

    const onPointerMove = (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;

      isHovered = true;
      card.classList.add('is-tilting');
      card.style.setProperty('--card-mx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--card-my', `${(py * 100).toFixed(1)}%`);

      targetRx = (0.5 - py) * 9;
      targetRy = (px - 0.5) * 9;
      ensureLoop();
    };

    const onPointerLeave = () => {
      isHovered = false;
      targetRx = 0;
      targetRy = 0;
      ensureLoop();
    };

    card.addEventListener('pointermove', onPointerMove, { passive: true });
    card.addEventListener('pointerleave', onPointerLeave);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      card.removeEventListener('pointermove', onPointerMove);
      card.removeEventListener('pointerleave', onPointerLeave);
      card.style.transform = '';
      card.classList.remove('is-tilting');
    };
  }, [tiltEnabled]);

  const handleWebglStatus = useCallback((nextStatus) => {
    setWebglStatus(nextStatus);
  }, []);

  const handleSocialClick = (e, label, url) => {
    if (!url) {
      e.preventDefault();
      onNotify(
        `${label} URL is currently a placeholder. Update PERSONAL_INFO.socials in src/data/portfolioData.js with your actual profile link.`
      );
    }
  };

  const handleResumeDownload = (e) => {
    if (!resume?.isAvailable || !resume?.url) {
      e.preventDefault();
      onNotify(
        'Resume PDF is currently unavailable. Use the Manage menu next to the button to upload a new resume.'
      );
      return;
    }
    if (resume.id === 'local-default' && PERSONAL_INFO.isResumePlaceholder) {
      onNotify(
        'Downloading baseline resume PDF. Update it anytime from the Resume Manager.'
      );
    }
  };

  useEffect(() => {
    if (!resumeMenuOpen) return undefined;
    const handlePointerDown = (e) => {
      if (resumeGroupRef.current && !resumeGroupRef.current.contains(e.target)) {
        setResumeMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setResumeMenuOpen(false);
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [resumeMenuOpen]);

  const scrollToProjects = (e) => {
    e.preventDefault();
    const target = document.getElementById('projects');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      target.focus({ preventScroll: true });
    }
  };

  const statusMeta = STATUS_META[webglStatus] || STATUS_META.initializing;

  return (
    <section
      id="home"
      ref={heroRef}
      tabIndex={-1}
      className="section hero-section"
      aria-label="Introduction"
    >
      {/* Real-Time Three.js WebGL 3D Environment with graceful fallback */}
      <div className="hero-webgl-layer" aria-hidden="true">
        <WebGLErrorBoundary
          fallback={<StaticHeroFallback />}
          onError={() => handleWebglStatus('fallback')}
        >
          {webglStatus === 'fallback' ? (
            <StaticHeroFallback />
          ) : (
            <HeroScene3D heroRef={heroRef} onStatusChange={handleWebglStatus} />
          )}
        </WebGLErrorBoundary>
        <div className="hero-vignette" />
      </div>

      <div className="container hero-grid">
        <div className="hero-content">
          {/* Status / Availability Indicator */}
          <motion.div
            className="hero-status"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={ready ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="hero-status__pulse" aria-hidden="true" />
            <span>{PERSONAL_INFO.statusText}</span>
          </motion.div>

          {/* Word-by-word animated main heading */}
          <h1 className="hero-heading" aria-label={PERSONAL_INFO.heroHeading}>
            {headingWords.map((word, index) => {
              const isNameWord = index >= 2;
              return (
                <span key={`${word}-${index}`} className="hero-word-mask">
                  <motion.span
                    className={`hero-word ${isNameWord ? 'text-gradient' : ''}`}
                    initial={prefersReducedMotion ? false : { y: '115%', opacity: 0 }}
                    animate={ready ? { y: '0%', opacity: 1 } : {}}
                    transition={{
                      duration: 0.62,
                      delay: prefersReducedMotion ? 0 : 0.08 + index * 0.06,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    {word}
                  </motion.span>
                </span>
              );
            })}
          </h1>

          {/* Delayed Subtitle */}
          <motion.p
            className="hero-subtitle"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={ready ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.55, delay: prefersReducedMotion ? 0 : 0.36, ease: [0.16, 1, 0.3, 1] }}
          >
            {PERSONAL_INFO.subtitle}
          </motion.p>

          {/* Description */}
          <motion.p
            className="hero-description"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={ready ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.55, delay: prefersReducedMotion ? 0 : 0.48, ease: [0.16, 1, 0.3, 1] }}
          >
            {PERSONAL_INFO.description}
          </motion.p>

          {/* Primary Actions + Social Icons */}
          <motion.div
            className="hero-actions"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={ready ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.55, delay: prefersReducedMotion ? 0 : 0.58, ease: [0.16, 1, 0.3, 1] }}
          >
            <a
              href="#projects"
              onClick={scrollToProjects}
              className="btn btn--primary"
              data-magnetic
            >
              <span>Explore My Work</span>
              <ArrowDownRight size={18} />
            </a>

            <div className="hero-resume-group" ref={resumeGroupRef}>
              {resume?.isAvailable && resume?.url ? (
                <a
                  href={resume.url}
                  download={resume.originalFilename || PERSONAL_INFO.resumeFileName}
                  target={resume.id !== 'local-default' ? '_blank' : undefined}
                  rel={resume.id !== 'local-default' ? 'noopener noreferrer' : undefined}
                  onClick={handleResumeDownload}
                  className="btn btn--secondary hero-resume-btn"
                  data-magnetic
                >
                  <Download size={17} />
                  <span>Download Resume</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleResumeDownload}
                  className="btn btn--secondary hero-resume-btn hero-resume-btn--unavailable"
                  aria-label="Resume currently unavailable"
                >
                  <FileX2 size={17} />
                  <span>Resume Unavailable</span>
                </button>
              )}

              <button
                type="button"
                className="hero-resume-more"
                aria-haspopup="menu"
                aria-expanded={resumeMenuOpen}
                aria-label="Manage resume actions"
                onClick={() => setResumeMenuOpen((open) => !open)}
              >
                <MoreVertical size={16} aria-hidden="true" />
              </button>

              {resumeMenuOpen && (
                <div className="hero-resume-dropdown" role="menu" aria-label="Resume actions">
                  <button
                    type="button"
                    role="menuitem"
                    className="hero-resume-dropdown__item"
                    onClick={() => {
                      setResumeMenuOpen(false);
                      openProtectedManager('resume', 'update');
                    }}
                  >
                    <RefreshCw size={14} aria-hidden="true" />
                    <span>Update Resume</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="hero-resume-dropdown__item hero-resume-dropdown__item--danger"
                    disabled={!resume?.isAvailable}
                    onClick={() => {
                      setResumeMenuOpen(false);
                      openProtectedManager('resume', 'delete');
                    }}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>Delete Resume</span>
                  </button>
                </div>
              )}
            </div>

            <div className="hero-socials" aria-label="Social links">
              <a
                href={PERSONAL_INFO.socials.github || '#contact'}
                target={PERSONAL_INFO.socials.github ? '_blank' : undefined}
                rel={PERSONAL_INFO.socials.github ? 'noopener noreferrer' : undefined}
                onClick={(e) => handleSocialClick(e, 'GitHub', PERSONAL_INFO.socials.github)}
                className="hero-social-btn"
                aria-label="GitHub profile"
                title={PERSONAL_INFO.socials.github ? PERSONAL_INFO.socials.githubLabel : 'GitHub (Placeholder)'}
                data-magnetic
              >
                <Github size={20} />
              </a>
              <a
                href={PERSONAL_INFO.socials.linkedin || '#contact'}
                target={PERSONAL_INFO.socials.linkedin ? '_blank' : undefined}
                rel={PERSONAL_INFO.socials.linkedin ? 'noopener noreferrer' : undefined}
                onClick={(e) => handleSocialClick(e, 'LinkedIn', PERSONAL_INFO.socials.linkedin)}
                className="hero-social-btn"
                aria-label="LinkedIn profile"
                title={PERSONAL_INFO.socials.linkedin ? PERSONAL_INFO.socials.linkedinLabel : 'LinkedIn (Placeholder)'}
                data-magnetic
              >
                <Linkedin size={20} />
              </a>
            </div>
          </motion.div>
        </div>

        {/* Profile Portrait Card with Damped 3D Tilt & Functional HUD */}
        <motion.div
          className="hero-visual"
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92 }}
          animate={ready ? { opacity: 1, scale: 1 } : {}}
          transition={{ duration: 0.7, delay: prefersReducedMotion ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          <div
            ref={cardRef}
            className="hero-profile-card glass-card"
            data-cursor="interactive"
          >
            <div className="hero-profile-glow" aria-hidden="true" />
            <div className="hero-profile-spotlight" aria-hidden="true" />
            <div className="hero-profile-hud-corner hero-profile-hud-corner--tl" aria-hidden="true" />
            <div className="hero-profile-hud-corner hero-profile-hud-corner--br" aria-hidden="true" />

            <div className="hero-profile-frame">
              <img
                src={PERSONAL_INFO.profileImage}
                alt={PERSONAL_INFO.profileImageAlt}
                className="hero-profile-img"
                width="420"
                height="420"
              />
            </div>

            <div className="hero-profile-meta">
              <div className="hero-profile-chip">
                <Sparkles size={14} className="hero-profile-chip__icon" />
                <span>B.Tech CSE (AI &amp; ML) • JUET Guna</span>
              </div>

              <div className="hero-profile-telemetry" aria-label="System and academic telemetry">
                <span className={`hero-hud-status hero-hud-status--${statusMeta.tone}`}>
                  <span className="hero-hud-status__dot" aria-hidden="true" />
                  <span>{statusMeta.label}</span>
                </span>

                <span className="hero-hud-clock" aria-label="Local device time">
                  {localTime ?? '--:--:--'}
                </span>

                <span className="hero-hud-year">{PERSONAL_INFO.academicYear}</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
