import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { GraduationCap, Calendar, MapPin, Award, CheckCircle2 } from 'lucide-react';
import { EDUCATION_DATA } from '../data/portfolioData';
import './Education.css';

gsap.registerPlugin(ScrollTrigger);

export default function Education() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.edu-reveal', {
          y: 34,
          opacity: 0,
          duration: 0.75,
          stagger: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 78%',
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
      id="education"
      ref={sectionRef}
      tabIndex={-1}
      className="section education-section"
      aria-labelledby="education-heading"
    >
      <div className="container">
        <div className="section-header edu-reveal">
          <div className="section-eyebrow">
            <span className="section-eyebrow-line" aria-hidden="true" />
            <span>Education</span>
          </div>
          <h2 id="education-heading" className="section-title">
            Academic <span className="text-gradient">Foundation</span>
          </h2>
          <p className="section-subtitle">
            Building core computer science depth and AI/ML specialization while applying concepts to real software systems.
          </p>
        </div>

        <div className="edu-timeline">
          {EDUCATION_DATA.map((edu) => (
            <article key={edu.id} className="edu-card glass-card edu-reveal">
              <div className="edu-timeline-node" aria-hidden="true">
                <GraduationCap size={20} />
              </div>

              <div className="edu-card__body">
                <div className="edu-card__top">
                  <div>
                    <span className="edu-badge">{edu.year}</span>
                    <h3 className="edu-degree">{edu.degree}</h3>
                    <p className="edu-institution">
                      <MapPin size={16} aria-hidden="true" />
                      <span>{edu.institution}</span>
                    </p>
                  </div>

                  <div className="edu-meta-box">
                    <div className="edu-meta-item">
                      <Calendar size={15} aria-hidden="true" />
                      <span>{edu.period}</span>
                    </div>
                    <div className="edu-meta-item edu-meta-item--cgpa">
                      <Award size={15} aria-hidden="true" />
                      <span>{edu.cgpa}</span>
                    </div>
                  </div>
                </div>

                <ul className="edu-highlights">
                  {edu.highlights.map((item) => (
                    <li key={item} className="edu-highlight-item">
                      <CheckCircle2 size={16} className="edu-highlight-icon" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
