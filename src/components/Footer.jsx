import { ArrowUp, Github, Linkedin, Mail } from 'lucide-react';
import { NAV_LINKS, PERSONAL_INFO } from '../data/portfolioData';
import './Footer.css';

export default function Footer({ onNotify }) {
  const currentYear = new Date().getFullYear();

  const handleNavClick = (e, id) => {
    e.preventDefault();
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      target.focus({ preventScroll: true });
    }
  };

  const handleSocialPlaceholder = (e, label, url) => {
    if (!url) {
      e.preventDefault();
      onNotify(
        `${label} URL is currently a placeholder. Update PERSONAL_INFO.socials in src/data/portfolioData.js.`
      );
    }
  };

  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-top">
          <div className="footer-brand">
            <a
              href="#home"
              className="footer-logo"
              onClick={(e) => handleNavClick(e, 'home')}
              aria-label="Back to top"
            >
              <span className="footer-logo__badge">{PERSONAL_INFO.initials}</span>
              <span className="footer-logo__name">{PERSONAL_INFO.name}</span>
            </a>
            <p className="footer-tagline">{PERSONAL_INFO.tagline}</p>
          </div>

          <nav className="footer-nav" aria-label="Footer navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => handleNavClick(e, link.id)}
                className="footer-nav__link"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="footer-socials" aria-label="Footer social links">
            <a
              href={PERSONAL_INFO.socials.github || '#contact'}
              target={PERSONAL_INFO.socials.github ? '_blank' : undefined}
              rel={PERSONAL_INFO.socials.github ? 'noopener noreferrer' : undefined}
              onClick={(e) => handleSocialPlaceholder(e, 'GitHub', PERSONAL_INFO.socials.github)}
              className="footer-social-btn"
              aria-label="GitHub"
              title="GitHub"
            >
              <Github size={18} />
            </a>
            <a
              href={PERSONAL_INFO.socials.linkedin || '#contact'}
              target={PERSONAL_INFO.socials.linkedin ? '_blank' : undefined}
              rel={PERSONAL_INFO.socials.linkedin ? 'noopener noreferrer' : undefined}
              onClick={(e) =>
                handleSocialPlaceholder(e, 'LinkedIn', PERSONAL_INFO.socials.linkedin)
              }
              className="footer-social-btn"
              aria-label="LinkedIn"
              title="LinkedIn"
            >
              <Linkedin size={18} />
            </a>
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
              className="footer-social-btn"
              aria-label="Email"
              title="Email"
            >
              <Mail size={18} />
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="footer-copy">
            &copy; {currentYear} {PERSONAL_INFO.name}. Built with React.js, Three.js, GSAP &amp; Motion.
          </p>

          <a
            href="#home"
            onClick={(e) => handleNavClick(e, 'home')}
            className="footer-top-btn"
            aria-label="Scroll back to top"
          >
            <span>Back to top</span>
            <ArrowUp size={15} />
          </a>
        </div>
      </div>
    </footer>
  );
}
