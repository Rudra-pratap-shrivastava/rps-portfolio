import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Terminal, Globe, BrainCircuit, Database, Wrench } from 'lucide-react';
import { SKILL_CATEGORIES } from '../data/portfolioData';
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
};

function SkillCategoryCard({ category, tiltEnabled }) {
  const cardRef = useRef(null);
  const Icon = ICON_MAP[category.iconName] || Terminal;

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
        {category.skills.map((skill) => (
          <li key={skill} className="skill-chip">
            <span className="skill-chip__dot" aria-hidden="true" />
            <span>{skill}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}

export default function Skills() {
  const sectionRef = useRef(null);
  const isDesktopPointer = useMediaQuery('(hover: hover) and (pointer: fine) and (min-width: 1024px)');
  const prefersReducedMotion = useReducedMotion();
  const tiltEnabled = isDesktopPointer && !prefersReducedMotion;

  useEffect(() => {
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.skills-header-reveal', {
          y: 30,
          opacity: 0,
          duration: 0.7,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 80%',
            once: true,
          },
        });

        gsap.from('.skill-card', {
          y: 42,
          opacity: 0,
          scale: 0.96,
          duration: 0.65,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.skills-grid',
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

  return (
    <section
      id="skills"
      ref={sectionRef}
      tabIndex={-1}
      className="section section--alt skills-section"
      aria-labelledby="skills-heading"
    >
      <div className="container">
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

        <div className="skills-grid">
          {SKILL_CATEGORIES.map((category) => (
            <SkillCategoryCard
              key={category.id}
              category={category}
              tiltEnabled={tiltEnabled}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
