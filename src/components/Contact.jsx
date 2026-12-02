import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'motion/react';
import {
  Mail,
  Github,
  Linkedin,
  Send,
  Info,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { PERSONAL_INFO } from '../data/portfolioData';
import './Contact.css';

gsap.registerPlugin(ScrollTrigger);

const INITIAL_FORM = {
  name: '',
  email: '',
  subject: '',
  message: '',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Contact({ onNotify }) {
  const sectionRef = useRef(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submittedPreview, setSubmittedPreview] = useState(false);

  useEffect(() => {
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.contact-reveal', {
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

  const validate = (values) => {
    const nextErrors = {};
    if (!values.name.trim() || values.name.trim().length < 2) {
      nextErrors.name = 'Please enter your name (at least 2 characters).';
    }
    if (!values.email.trim()) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!EMAIL_REGEX.test(values.email.trim())) {
      nextErrors.email = 'Please enter a valid email address (e.g. name@example.com).';
    }
    if (!values.subject.trim() || values.subject.trim().length < 3) {
      nextErrors.subject = 'Please add a short subject (at least 3 characters).';
    }
    if (!values.message.trim() || values.message.trim().length < 10) {
      nextErrors.message = 'Please write a message of at least 10 characters.';
    }
    return nextErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (submittedPreview) {
      setSubmittedPreview(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = validate(formData);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmittedPreview(true);
    setFormData(INITIAL_FORM);
    onNotify(
      'Form validation passed! Note: Connect a backend service (such as Formspree, EmailJS, or a custom API) to enable live email delivery.'
    );
  };

  const handleSocialPlaceholder = (e, label, url) => {
    if (!url) {
      e.preventDefault();
      onNotify(
        `${label} link is a placeholder. Update PERSONAL_INFO.socials in src/data/portfolioData.js.`
      );
    }
  };

  return (
    <section
      id="contact"
      ref={sectionRef}
      tabIndex={-1}
      className="section section--alt contact-section"
      aria-labelledby="contact-heading"
    >
      <div className="contact-bg-glow" aria-hidden="true" />

      <div className="container">
        <div className="section-header contact-reveal">
          <div className="section-eyebrow">
            <span className="section-eyebrow-line" aria-hidden="true" />
            <span>Contact</span>
          </div>
          <h2 id="contact-heading" className="section-title">
            Let&apos;s <span className="text-gradient">Connect</span>
          </h2>
          <p className="section-subtitle">
            I&apos;m always interested in connecting with people, learning new things, and exploring opportunities to collaborate.
          </p>
        </div>

        <div className="contact-grid">
          {/* Left Info & Direct Placeholders */}
          <div className="contact-info contact-reveal">
            <div className="glass-card contact-info-card">
              <h3 className="contact-info__title">Direct Channels</h3>
              <p className="contact-info__text">
                Feel free to reach out for project collaborations, coding discussions, or learning opportunities.
              </p>

              <div className="contact-links">
                <a
                  href={`mailto:${PERSONAL_INFO.socials.email}`}
                  onClick={(e) => {
                    if (PERSONAL_INFO.socials.isEmailPlaceholder) {
                      e.preventDefault();
                      onNotify(
                        'Email address is currently a placeholder. Update PERSONAL_INFO.socials.email in src/data/portfolioData.js.'
                      );
                    }
                  }}
                  className="contact-link-card"
                  data-cursor="interactive"
                >
                  <span className="contact-link-card__icon">
                    <Mail size={19} />
                  </span>
                  <span className="contact-link-card__meta">
                    <span className="contact-link-card__label">
                      Email {PERSONAL_INFO.socials.isEmailPlaceholder && '(Placeholder)'}
                    </span>
                    <span className="contact-link-card__value">{PERSONAL_INFO.socials.email}</span>
                  </span>
                </a>

                <a
                  href={PERSONAL_INFO.socials.github || '#contact'}
                  target={PERSONAL_INFO.socials.github ? '_blank' : undefined}
                  rel={PERSONAL_INFO.socials.github ? 'noopener noreferrer' : undefined}
                  onClick={(e) =>
                    handleSocialPlaceholder(e, 'GitHub', PERSONAL_INFO.socials.github)
                  }
                  className="contact-link-card"
                  data-cursor="interactive"
                >
                  <span className="contact-link-card__icon">
                    <Github size={19} />
                  </span>
                  <span className="contact-link-card__meta">
                    <span className="contact-link-card__label">
                      GitHub {!PERSONAL_INFO.socials.github && '(Placeholder)'}
                    </span>
                    <span className="contact-link-card__value">
                      {PERSONAL_INFO.socials.github || PERSONAL_INFO.socials.githubLabel}
                    </span>
                  </span>
                </a>

                <a
                  href={PERSONAL_INFO.socials.linkedin || '#contact'}
                  target={PERSONAL_INFO.socials.linkedin ? '_blank' : undefined}
                  rel={PERSONAL_INFO.socials.linkedin ? 'noopener noreferrer' : undefined}
                  onClick={(e) =>
                    handleSocialPlaceholder(e, 'LinkedIn', PERSONAL_INFO.socials.linkedin)
                  }
                  className="contact-link-card"
                  data-cursor="interactive"
                >
                  <span className="contact-link-card__icon">
                    <Linkedin size={19} />
                  </span>
                  <span className="contact-link-card__meta">
                    <span className="contact-link-card__label">
                      LinkedIn {!PERSONAL_INFO.socials.linkedin && '(Placeholder)'}
                    </span>
                    <span className="contact-link-card__value">
                      {PERSONAL_INFO.socials.linkedin || PERSONAL_INFO.socials.linkedinLabel}
                    </span>
                  </span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Form with Client Validation & Backend Notice */}
          <div className="contact-form-wrap contact-reveal">
            <form className="glass-card contact-form" onSubmit={handleSubmit} noValidate>
              <div className="contact-backend-notice" role="note">
                <Info size={17} className="contact-backend-notice__icon" aria-hidden="true" />
                <span>
                  <strong>Frontend-only mode:</strong> Fields and email format are validated locally. Backend or third-party service integration (e.g., Formspree / EmailJS / API route) is required for actual message delivery.
                </span>
              </div>

              <div className="contact-form__row">
                <div className="form-field">
                  <label htmlFor="contact-name" className="form-label">
                    Name <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Your full name"
                    autoComplete="name"
                    required
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'contact-name-error' : undefined}
                    className={`form-input ${errors.name ? 'has-error' : ''}`}
                  />
                  {errors.name && (
                    <span id="contact-name-error" className="form-error" role="alert">
                      <AlertCircle size={14} aria-hidden="true" />
                      {errors.name}
                    </span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="contact-email" className="form-label">
                    Email <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    className={`form-input ${errors.email ? 'has-error' : ''}`}
                  />
                  {errors.email && (
                    <span id="contact-email-error" className="form-error" role="alert">
                      <AlertCircle size={14} aria-hidden="true" />
                      {errors.email}
                    </span>
                  )}
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="contact-subject" className="form-label">
                  Subject <span aria-hidden="true">*</span>
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="Collaboration, project question, or hello"
                  required
                  aria-invalid={Boolean(errors.subject)}
                  aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
                  className={`form-input ${errors.subject ? 'has-error' : ''}`}
                />
                {errors.subject && (
                  <span id="contact-subject-error" className="form-error" role="alert">
                    <AlertCircle size={14} aria-hidden="true" />
                    {errors.subject}
                  </span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="contact-message" className="form-label">
                  Message <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Write your message here..."
                  required
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'contact-message-error' : undefined}
                  className={`form-input form-textarea ${errors.message ? 'has-error' : ''}`}
                />
                {errors.message && (
                  <span id="contact-message-error" className="form-error" role="alert">
                    <AlertCircle size={14} aria-hidden="true" />
                    {errors.message}
                  </span>
                )}
              </div>

              {submittedPreview && (
                <motion.div
                  className="contact-success"
                  role="status"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <CheckCircle2 size={18} aria-hidden="true" />
                  <span>
                    Validation successful! No message was sent externally because backend delivery is not yet connected.
                  </span>
                </motion.div>
              )}

              <motion.button
                type="submit"
                className="btn btn--primary contact-submit"
                whileTap={{ scale: 0.98 }}
                data-magnetic
              >
                <Send size={17} />
                <span>Send Message</span>
              </motion.button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
