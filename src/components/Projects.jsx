import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { usePortfolio } from '../context/PortfolioContext';
import ProjectExhibit from './projects/ProjectExhibit';
import './Projects.css';

gsap.registerPlugin(ScrollTrigger);

export default function Projects({ onNotify }) {
  const { projects } = usePortfolio();
  const sectionRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const exhibitCount = projects.length;
  const formattedExhibitCount = String(exhibitCount).padStart(2, '0');
  const projectsKey = useMemo(
    () => projects.map((p) => `${p.id}:${p.title}:${p.status || ''}`).join('|'),
    [projects]
  );

  useEffect(() => {
    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      // Track active exhibit cleanly for the sticky index bar
      const exhibitEls = gsap.utils.toArray('.exhibit-item');
      exhibitEls.forEach((el, idx) => {
        ScrollTrigger.create({
          trigger: el,
          start: 'top 52%',
          end: 'bottom 48%',
          onEnter: () => setActiveIndex(idx),
          onEnterBack: () => setActiveIndex(idx),
        });
      });

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Section intro: clip-path masked editorial heading reveal
        gsap.from('.projects-intro-mask', {
          clipPath: 'inset(0 0 100% 0)',
          y: 28,
          opacity: 0,
          duration: 0.85,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'clipPath,transform,opacity',
          scrollTrigger: {
            trigger: '.projects-intro',
            start: 'top 82%',
            once: true,
          },
        });

        // Subtle background ambient shift on scroll
        gsap.to('.projects-ambient-band', {
          y: -48,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1,
          },
        });

        // Coordinated per-exhibit entrances
        exhibitEls.forEach((el) => {
          const rule = el.querySelector('.exhibit-rule');
          const mediaMask = el.querySelector('.exhibit-media__mask');
          const img = el.querySelector('.exhibit-media__img');
          const titleLine = el.querySelector('.exhibit-title-line');
          const bodyItems = el.querySelectorAll(
            '.exhibit-meta-strip, .exhibit-description, .exhibit-highlights, .exhibit-actions'
          );
          const techItems = el.querySelectorAll('.exhibit-tech__item');

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: el,
              start: 'top 80%',
              once: true,
            },
          });

          if (rule) {
            tl.from(rule, {
              scaleX: 0,
              duration: 0.7,
              ease: 'power3.out',
              clearProps: 'transform',
            });
          }

          if (mediaMask) {
            tl.from(
              mediaMask,
              {
                clipPath: 'inset(14% 0% 14% 0%)',
                opacity: 0,
                duration: 0.85,
                ease: 'power3.out',
                clearProps: 'clipPath,opacity',
              },
              0.08
            );
          }

          if (img) {
            tl.from(
              img,
              {
                scale: 1.07,
                duration: 0.95,
                ease: 'power3.out',
                clearProps: 'transform',
              },
              0.08
            );
          }

          if (titleLine) {
            tl.from(
              titleLine,
              {
                yPercent: 105,
                opacity: 0,
                duration: 0.72,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
              },
              0.14
            );
          }

          if (bodyItems.length) {
            tl.from(
              bodyItems,
              {
                y: 22,
                opacity: 0,
                duration: 0.62,
                stagger: 0.08,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
              },
              0.2
            );
          }

          if (techItems.length) {
            tl.from(
              techItems,
              {
                y: 12,
                opacity: 0,
                duration: 0.42,
                stagger: 0.045,
                ease: 'power2.out',
                clearProps: 'transform,opacity',
              },
              0.32
            );
          }
        });

        // Desktop-only subtle media depth parallax
        mm.add('(min-width: 1024px)', () => {
          gsap.utils.toArray('.exhibit-media--editorial-split, .exhibit-media--blueprint-minimal').forEach((mediaEl) => {
            gsap.fromTo(
              mediaEl,
              { y: 20 },
              {
                y: -20,
                ease: 'none',
                scrollTrigger: {
                  trigger: mediaEl,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 1,
                },
              }
            );
          });
        });
      });
    }, sectionRef);

    ScrollTrigger.refresh();

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, [projectsKey]);

  const handleProjectLink = (e, type, url, title) => {
    if (!url) {
      e.preventDefault();
      onNotify(
        `${type} link for "${title}" is currently a placeholder. Update it via the Portfolio Content Manager or src/data/portfolioData.js.`
      );
    }
  };

  const scrollToExhibit = (projectId) => {
    const target = document.getElementById(`project-${projectId}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="projects"
      ref={sectionRef}
      tabIndex={-1}
      className="section projects-section"
      aria-labelledby="projects-heading"
    >
      <div className="projects-ambient-band" aria-hidden="true" />

      <div className="container">
        {/* Editorial Section Introduction */}
        <header className="projects-intro">
          <div className="projects-intro__top">
            <div className="section-eyebrow projects-intro-mask">
              <span className="section-eyebrow-line" aria-hidden="true" />
              <span>Featured Projects</span>
            </div>

            <div className="projects-count projects-intro-mask" aria-label={`${exhibitCount} projects`}>
              <span className="projects-count__num">{formattedExhibitCount}</span>
              <span className="projects-count__label">EXHIBITS</span>
            </div>
          </div>

          <h2 id="projects-heading" className="section-title projects-title projects-intro-mask">
            Selected <span className="text-gradient">Work &amp; Systems</span>
          </h2>

          <p className="section-subtitle projects-subtitle projects-intro-mask">
            Scroll through my featured builds and architectural concepts. Designed to scale cleanly as new projects are added.
          </p>
        </header>

        {/* Sticky Desktop Exhibition Index Bar */}
        <nav className="projects-index-bar" aria-label="Featured projects index">
          {projects.map((project, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={project.id}
                type="button"
                onClick={() => scrollToExhibit(project.id)}
                className={`projects-index-pill ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'true' : undefined}
              >
                <span className="projects-index-pill__num">{project.indexLabel}</span>
                <span className="projects-index-pill__title">{project.title}</span>
              </button>
            );
          })}
        </nav>

        {/* Editorial Exhibition Flow */}
        <div className="projects-exhibition">
          {projects.map((project, index) => (
            <ProjectExhibit
              key={project.id}
              project={project}
              index={index}
              totalCount={exhibitCount}
              onActionClick={handleProjectLink}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
