import { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BrainCircuit,
  Code2,
  Cpu,
  Database,
  Globe,
  Server,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './Skills.css';

gsap.registerPlugin(ScrollTrigger);

const ICON_MAP = {
  Terminal,
  Globe,
  BrainCircuit,
  Database,
  Wrench,
  Code2,
  Server,
  Sparkles,
  Cpu,
};

function SkillCategoryCard({ category, index, tiltEnabled }) {
  const cardRef = useRef(null);
  const Icon = ICON_MAP[category.iconName || category.icon] || Terminal;

  const handleMouseMove = (e) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Cursor-follow glow variables
    card.style.setProperty('--mouse-x', `${x}px`);
    card.style.setProperty('--mouse-y', `${y}px`);

    if (!tiltEnabled) return;
    const rotateY = ((x / rect.width) - 0.5) * 9;
    const rotateX = ((y / rect.height) - 0.5) * -9;
    card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
  };

  const handleMouseLeave = () => {
    const card = cardRef.current;
    if (!card) return;
    card.style.transform = '';
  };

  return (
    <div className="skill-card-window" data-depth={index % 3}>
      <div className="skill-card-motion">
        <article
          ref={cardRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className={`skill-card glass-card skill-card--${category.accent}`}
          data-cursor="interactive"
        >
          <div className="skill-card__glow" aria-hidden="true" />

          <div className="skill-card__head">
            <div className="skill-card__icon-box" aria-hidden="true">
              <Icon size={22} className="skill-card__icon" />
            </div>
            <div>
              <h3 className="skill-card__title">{category.title}</h3>
              <p className="skill-card__desc">{category.description}</p>
            </div>
          </div>

          <ul className="skill-chips" aria-label={`${category.title} skills`}>
            {(category.skills || []).map((skill) => (
              <li key={`${category.id}-${skill}`} className="skill-chip">
                <span className="skill-chip__dot" aria-hidden="true" />
                <span>{skill}</span>
              </li>
            ))}
          </ul>
        </article>
      </div>
    </div>
  );
}

export default function Skills() {
  const { skillCategories } = usePortfolio();
  const sectionRef = useRef(null);
  const isDesktopPointer = useMediaQuery('(hover: hover) and (pointer: fine) and (min-width: 1024px)');
  const prefersReducedMotion = useReducedMotion();
  const tiltEnabled = isDesktopPointer && !prefersReducedMotion;

  const skillsKey = useMemo(
    () =>
      skillCategories
        .map((c) => `${c.id}:${c.title}:${(c.skills || []).join('|')}`)
        .join(';;'),
    [skillCategories]
  );

  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add(
      '(prefers-reduced-motion: no-preference)',
      () => {
        const isNarrow = window.innerWidth < 768;

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: '.skills-grid',
            start: 'top 95%',
            end: 'top 42%',
            scrub: 0.55,
            invalidateOnRefresh: true,
          },
        });

        tl.fromTo(
          '.skills-header-reveal',
          { y: isNarrow ? 28 : 42, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.38, ease: 'power2.out' },
          0
        );

        tl.fromTo(
          '.skill-card-motion',
          {
            y: (i) => (isNarrow ? 54 : 84 + (i % 3) * 20),
            opacity: 0,
            scale: 0.95,
          },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.52,
            stagger: 0.085,
            ease: 'power3.out',
          },
          0.06
        );

        tl.fromTo(
          '.skill-chip',
          { y: isNarrow ? 20 : 28, opacity: 0, scale: 0.92 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.28,
            stagger: 0.036,
            ease: 'power2.out',
          },
          0.22
        );
      },
      sectionRef
    );

    ScrollTrigger.refresh();

    return () => {
      mm.revert();
    };
  }, [skillsKey]);

  return (
    <section
      id="skills"
      ref={sectionRef}
      tabIndex={-1}
      className="section section--alt skills-section"
      aria-labelledby="skills-heading"
    >
      <div className="container">
        <div className="skills-header-window">
          <div className="section-header skills-header-reveal">
            <div className="section-eyebrow">
              <span className="section-eyebrow-line" aria-hidden="true" />
              <span>Technical Skills</span>
            </div>
            <h2 id="skills-heading" className="section-title">
              Tools &amp; <span className="text-gradient">Technologies</span> I Work With
            </h2>
            <p className="section-subtitle">
              An honest snapshot of my current technical toolkit across programming, web development, AI/ML fundamentals, databases, and developer tooling.
            </p>
          </div>
        </div>

        <div className="skills-grid">
          {skillCategories.map((category, index) => (
            <SkillCategoryCard
              key={category.dbId || category.id}
              category={category}
              index={index}
              tiltEnabled={tiltEnabled}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
