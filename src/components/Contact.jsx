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
  botField: '',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function encodeFormData(data) {
  return Object.keys(data)
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(data[key])}`)
    .join('&');
}

export default function Contact({ onNotify }) {
  const sectionRef = useRef(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState({ status: '', message: '' });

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
    if (submitResult.status) {
      setSubmitResult({ status: '', message: '' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = validate(formData);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    setSubmitResult({ status: '', message: '' });

    const isLocalPreview =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

    if (isLocalPreview) {
      setSubmitting(false);
      setSubmitResult({
        status: 'info',
        message:
          'Local dev validation passed. Deploy to Netlify to submit live messages directly through Netlify Forms.',
      });
      onNotify(
        'Contact form validated cleanly! Live Netlify Forms delivery activates automatically on your deployed Netlify URL.'
      );
      return;
    }

    try {
      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: encodeFormData({
          'form-name': 'contact',
          'bot-field': formData.botField,
          name: formData.name.trim(),
          email: formData.email.trim(),
          subject: formData.subject.trim(),
          message: formData.message.trim(),
        }),
      });

      if (!response.ok) {
        throw new Error(`Submission returned HTTP ${response.status}`);
      }

      setFormData(INITIAL_FORM);
      setSubmitResult({
        status: 'success',
        message: 'Message received! Thank you for reaching out — I will respond shortly.',
      });
      onNotify('Your message was submitted cleanly via Netlify Forms.');
    } catch (err) {
      setSubmitResult({
        status: 'error',
        message:
          err?.message ||
          'Unable to send message right now. Please try emailing directly using the address on the left.',
      });
      onNotify('Contact form delivery encountered an issue. Please use direct email if it persists.');
    } finally {
      setSubmitting(false);
    }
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

          {/* Right Form with Netlify Forms + Client Validation */}
          <div className="contact-form-wrap contact-reveal">
            <form
              name="contact"
              method="POST"
              data-netlify="true"
              data-netlify-honeypot="bot-field"
              className="glass-card contact-form"
              onSubmit={handleSubmit}
              noValidate
            >
              <input type="hidden" name="form-name" value="contact" />
              <div style={{ display: 'none' }} aria-hidden="true">
                <label htmlFor="bot-field">
                  Leave empty:
                  <input
                    id="bot-field"
                    name="bot-field"
                    value={formData.botField}
                    onChange={(e) => setFormData((p) => ({ ...p, botField: e.target.value }))}
                  />
                </label>
              </div>

              <div className="contact-backend-notice" role="note">
                <Info size={17} className="contact-backend-notice__icon" aria-hidden="true" />
                <span>
                  Powered by <strong>Netlify Forms</strong> on production deployment with full client validation and direct Gmail notifications.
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

              {submitResult.status && (
                <motion.div
                  className={
                    submitResult.status === 'error'
                      ? 'form-error'
                      : 'contact-success'
                  }
                  role={submitResult.status === 'error' ? 'alert' : 'status'}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  {submitResult.status === 'error' ? (
                    <AlertCircle size={18} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={18} aria-hidden="true" />
                  )}
                  <span>{submitResult.message}</span>
                </motion.div>
              )}

              <motion.button
                type="submit"
                disabled={submitting}
                className="btn btn--primary contact-submit"
                whileTap={{ scale: submitting ? 1 : 0.98 }}
                data-magnetic
              >
                <Send size={17} />
                <span>{submitting ? 'Sending...' : 'Send Message'}</span>
              </motion.button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
