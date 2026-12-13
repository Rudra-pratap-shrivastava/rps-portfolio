import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, Compass, Code2, Target } from 'lucide-react';
import { ABOUT_CONTENT } from '../data/portfolioData';
import { usePortfolio } from '../context/PortfolioContext';
import AboutWorldScene from './webgl/about/AboutWorldScene';
import WebGLErrorBoundary from './WebGLErrorBoundary';
import './About.css';

gsap.registerPlugin(ScrollTrigger);

const ENTER_WORDS = ['ENTER', 'MY', 'WORLD'];

const KEYWORD_HIGHLIGHTS = [
  { term: 'Artificial Intelligence & Machine Learning', tone: 'cyan' },
  { term: 'C, C++, and Python', tone: 'violet' },
  { term: 'Artificial Intelligence, Machine Learning, Cybersecurity, and modern Web Development', tone: 'cyan' },
  { term: 'React.js, Backend Development, Database Management Systems, and Data Structures & Algorithms', tone: 'violet' },
];

/**
 * Applies subtle Ice Cyan / Soft Violet visual emphasis to existing keywords
 * without altering, shortening, or rewriting a single character of ABOUT_CONTENT.
 */
function renderHighlightedParagraph(text) {
  let parts = [text];

  KEYWORD_HIGHLIGHTS.forEach(({ term, tone }) => {
    const nextParts = [];
    parts.forEach((segment) => {
      if (typeof segment !== 'string' || !segment.includes(term)) {
        nextParts.push(segment);
        return;
      }
      const split = segment.split(term);
      split.forEach((chunk, idx) => {
        if (chunk) nextParts.push(chunk);
        if (idx < split.length - 1) {
          nextParts.push({ term, tone });
        }
      });
    });
    parts = nextParts;
  });

  return parts.map((part, idx) => {
    if (typeof part === 'string') {
      return <Fragment key={idx}>{part}</Fragment>;
    }
    return (
      <span key={idx} className={`about-kw about-kw--${part.tone}`}>
        {part.term}
      </span>
    );
  });
}

function AboutAtmosphericFallback() {
  return (
    <div className="about-css-fallback" aria-hidden="true">
      <div className="about-css-fallback__orb about-css-fallback__orb--cyan" />
      <div className="about-css-fallback__orb about-css-fallback__orb--violet" />
      <div className="about-css-fallback__grid" />
    </div>
  );
}

export default function About() {
  const { learningGoals } = usePortfolio();
  const sectionRef = useRef(null);
  const [worldStatus, setWorldStatus] = useState('initializing');

  const handleWorldStatus = useCallback((status) => {
    setWorldStatus(status);
  }, []);

  useEffect(() => {
    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Moment 01: Masked "ENTER MY WORLD" display reveal
        gsap.from('.about-enter-word', {
          yPercent: 110,
          opacity: 0,
          duration: 0.85,
          stagger: 0.11,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.about-moment--enter',
            start: 'top 78%',
            once: true,
          },
        });

        // General chapter headers & cards reveal
        gsap.utils.toArray('.about-moment-reveal').forEach((el) => {
          gsap.from(el, {
            y: 34,
            opacity: 0,
            duration: 0.78,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 84%',
              once: true,
            },
          });
        });

        // Moment 02: Paragraph-by-paragraph smooth reading entrance
        gsap.from('.about-line-reveal', {
          y: 22,
          opacity: 0,
          duration: 0.7,
          stagger: 0.14,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.about-moment--intro',
            start: 'top 76%',
            once: true,
          },
        });

        // Moment 03: Learning journey timeline steps
        gsap.from('.about-step-card', {
          x: 24,
          opacity: 0,
          duration: 0.62,
          stagger: 0.13,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.about-journey',
            start: 'top 80%',
            once: true,
          },
        });
      });
    }, sectionRef);

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  const scrollToEducation = (e) => {
    e.preventDefault();
    const target = document.getElementById('education');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      target.focus({ preventScroll: true });
    }
  };

  return (
    <section
      id="about"
      ref={sectionRef}
      tabIndex={-1}
      className="section about-section"
      aria-labelledby="about-heading"
    >
      {/* Seamless Hero -> About & About -> Education Feathered Boundary Transitions */}
      <div className="about-transition-top" aria-hidden="true" />
      <div className="about-transition-bottom" aria-hidden="true" />

      {/* Sticky 3D Universe Viewport spanning all 4 Moments */}
      <div className="about-universe-sticky" aria-hidden="true">
        <WebGLErrorBoundary
          fallback={<AboutAtmosphericFallback />}
          onError={() => handleWorldStatus('fallback')}
        >
          {worldStatus === 'fallback' ? (
            <AboutAtmosphericFallback />
          ) : (
            <AboutWorldScene sectionRef={sectionRef} onStatusChange={handleWorldStatus} />
          )}
        </WebGLErrorBoundary>
        <div className="about-universe-scrim" />
      </div>

      <div className="container about-story-flow">
        {/* MOMENT 01 — ENTER MY WORLD */}
        <header className="about-moment about-moment--enter">
          <div className="section-eyebrow about-moment-reveal">
            <span className="section-eyebrow-line" aria-hidden="true" />
            <span>About Me</span>
          </div>

          <p className="about-chapter-tag about-moment-reveal">01 </p>

          <div className="about-enter-title" aria-hidden="true">
            {ENTER_WORDS.map((word, index) => (
              <span key={word} className="about-enter-mask">
                <span
                  className={`about-enter-word ${index === 2 ? 'about-enter-word--cyan' : ''}`}
                >
                  {word}
                </span>
              </span>
            ))}
          </div>

          <h2 id="about-heading" className="section-title about-main-heading about-moment-reveal">
            Driven by curiosity, <span className="about-text-accent">built through code</span>.
          </h2>
        </header>

        {/* MOMENT 02 — A LITTLE ABOUT ME */}
        <div className="about-moment about-moment--intro">
          <p className="about-chapter-tag about-moment-reveal">{'02-> A LITTLE ABOUT ME'}</p>

          <div className="about-intro-aura" aria-hidden="true" />
          <article className="about-card about-panel about-moment-reveal">
            <div className="about-card__header">
              <Code2 size={20} className="about-card__icon" aria-hidden="true" />
              <h3>My Journey &amp; Focus</h3>
            </div>
            <div className="about-paragraphs">
              {ABOUT_CONTENT.paragraphs.map((paragraph, index) => (
                <p key={index} className="about-line-reveal">
                  {renderHighlightedParagraph(paragraph)}
                </p>
              ))}
            </div>
          </article>
        </div>

        {/* MOMENT 03 — WHAT DRIVES ME */}
        <div className="about-moment about-moment--drives">
          <p className="about-chapter-tag about-moment-reveal">{'03-> WHAT DRIVES ME'}</p>

          <div className="about-drives-grid">
            <article className="about-journey about-panel about-moment-reveal">
              <div className="about-card__header">
                <Compass size={20} className="about-card__icon about-card__icon--violet" aria-hidden="true" />
                <h3>Learning Journey</h3>
              </div>

              <div className="about-timeline">
                {ABOUT_CONTENT.learningJourney.map((step, index) => (
                  <article key={step.phase} className="about-step-card">
                    <div className="about-step-marker" aria-hidden="true">
                      <span>0{index + 1}</span>
                    </div>
                    <div className="about-step-body">
                      <span className="about-step-phase">{step.phase}</span>
                      <h4 className="about-step-title">{step.title}</h4>
                      <p className="about-step-detail">{step.detail}</p>
                    </div>
                  </article>
                ))}
              </div>
            </article>

            <article className="about-interests about-panel about-moment-reveal">
              <h3 className="about-interests__title">Technical Interests</h3>
              <div className="about-pill-group">
                {ABOUT_CONTENT.interests.map((interest) => (
                  <span key={interest} className="about-pill about-pill--subtle">
                    {interest}
                  </span>
                ))}
              </div>
            </article>
          </div>
        </div>

        {/* MOMENT 04 — STILL EXPLORING */}
        <div className="about-moment about-moment--exploring">
          <p className="about-chapter-tag about-moment-reveal">{'04-> STILL EXPLORING'}</p>

          <div className="about-exploring-layout">
            <article className="about-goals-card about-panel about-moment-reveal">
              <div className="about-card__header">
                <Target size={20} className="about-card__icon about-card__icon--cyan" aria-hidden="true" />
                <h3>Current Learning Goals</h3>
              </div>
              <div className="about-pill-group">
                {learningGoals.map((goal) => (
                  <span key={goal.dbId || goal.id || goal.title} className="about-pill" title={goal.description || undefined}>
                    {goal.title}
                  </span>
                ))}
              </div>
            </article>

            <a
              href="#education"
              onClick={scrollToEducation}
              className="about-exit-link about-moment-reveal"
              data-magnetic
            >
              <span>Academic Foundation</span>
              <ArrowDown size={17} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
