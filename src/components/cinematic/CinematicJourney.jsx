import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, FastForward, Github, Linkedin, Mail } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { usePortfolio } from '../../context/PortfolioContext';
import WebGLErrorBoundary from '../WebGLErrorBoundary';
import CinematicWorldCanvas from './CinematicWorldCanvas';
import ProjectPanelsOverlay from './ProjectPanelsOverlay';
import {
  bellEnvelope,
  CINEMATIC_COPY,
  CINEMATIC_MILESTONES,
  clamp01,
  smoothstep,
} from './cinematicConfig';
import './CinematicJourney.css';

gsap.registerPlugin(ScrollTrigger);

function CinematicFallbackAtmosphere() {
  return <div className="cinematic-webgl-fallback" aria-hidden="true" />;
}

export default function CinematicJourney({ onSkipIntro, onNotify }) {
  const { projects } = usePortfolio();
  const projectsCountRef = useRef(projects.length);
  projectsCountRef.current = projects.length;

  const stageRef = useRef(null);
  const progressRef = useRef(0);
  const renderTriggerRef = useRef(null);
  const portalOverlayRef = useRef(null);
  const scrollTriggerRef = useRef(null);
  const panelsControllerRef = useRef(null);

  // Direct DOM refs for zero-re-render scroll scrubbing
  const layerRefs = useRef({});
  const progressTrackRef = useRef(null);
  const progressBarRef = useRef(null);
  const exitBlendRef = useRef(null);

  const [activeProjectIdx, setActiveProjectIdx] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const setLayerRef = (key) => (el) => {
    layerRefs.current[key] = el;
  };

  const applyLayerStyle = (key, opacity, translateY = 0) => {
    const el = layerRefs.current[key];
    if (!el) return;
    const isVisible = opacity > 0.01;
    el.style.opacity = opacity.toFixed(3);
    el.style.transform = `translate3d(0, ${translateY.toFixed(1)}px, 0)`;
    el.style.visibility = isVisible ? 'visible' : 'hidden';
    el.style.pointerEvents = opacity > 0.25 ? 'auto' : 'none';
  };

  const syncDomFromProgress = useCallback(
    (p) => {
      progressRef.current = p;

      // Subtle bottom progress readout (fades out cleanly before Ocean -> Hero seam)
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }
      if (progressTrackRef.current) {
        const trackOp = 1 - smoothstep(0.88, 0.95, p);
        progressTrackRef.current.style.opacity = trackOp.toFixed(3);
      }
      if (exitBlendRef.current) {
        const exitOp = smoothstep(0.86, 1.0, p);
        exitBlendRef.current.style.opacity = exitOp.toFixed(3);
      }

      // Scene 01 Opening Name + Motto + SCROLL cue
      const opOpening = 1 - smoothstep(0.025, 0.08, p);
      applyLayerStyle('opening', opOpening, -p * 120);

      // Scene 01 -> 02 Dream / Origin reflection
      const opDream = bellEnvelope(p, 0.08, 0.105, 0.135, 0.16);
      applyLayerStyle('dream', opDream, (1 - opDream) * 18);

      // Scene 02 Planet Curiosity reflection
      const opCuriosity = bellEnvelope(p, 0.16, 0.185, 0.21, 0.235);
      applyLayerStyle('curiosity', opCuriosity, (1 - opCuriosity) * 18);

      // Scene 03 Single Black Hole Approach reflection
      const opConn = bellEnvelope(p, 0.255, 0.285, 0.33, 0.36);
      applyLayerStyle('connections', opConn, (1 - opConn) * 18);

      // Scene 04 Asteroid Storytelling (3 sequential beats)
      CINEMATIC_COPY.beatAsteroids.forEach((beat) => {
        const op = bellEnvelope(
          p,
          beat.start,
          beat.start + 0.018,
          beat.end - 0.018,
          beat.end
        );
        applyLayerStyle(beat.id, op, (1 - op) * 16);
      });

      // Scene 05 Underwater Intro
      const opProjIntro = bellEnvelope(p, 0.585, 0.605, 0.625, 0.648);
      applyLayerStyle('projIntro', opProjIntro, (1 - opProjIntro) * 16);

      // Scene 05 Floating Project Panels
      const panelsStart = CINEMATIC_MILESTONES.SCENE_05_PANELS_START;
      const panelsEnd = CINEMATIC_MILESTONES.SCENE_05_PANELS_END;
      const opPanels = bellEnvelope(p, panelsStart, panelsStart + 0.025, panelsEnd - 0.02, panelsEnd + 0.018);
      applyLayerStyle('panelsWrap', opPanels, 0);

      const totalProjects = projectsCountRef.current;
      if (panelsControllerRef.current && totalProjects > 0) {
        const localP = clamp01((p - panelsStart) / (panelsEnd - panelsStart));
        panelsControllerRef.current.updateScroll(localP, opPanels > 0.08);
        const nextProj = Math.min(
          totalProjects - 1,
          Math.round(localP * Math.max(0, totalProjects - 1))
        );
        setActiveProjectIdx((prev) => (prev !== nextProj ? nextProj : prev));
      }

      // Scene 06 Dusk Ocean Finale (Lead -> Bridge -> Contact)
      const opFinale1 = bellEnvelope(p, 0.805, 0.825, 0.845, 0.868);
      applyLayerStyle('finale1', opFinale1, (1 - opFinale1) * 18);

      const opFinale2 = bellEnvelope(p, 0.862, 0.88, 0.898, 0.918);
      applyLayerStyle('finale2', opFinale2, (1 - opFinale2) * 18);

      const opFinaleContact = smoothstep(0.912, 0.94, p);
      applyLayerStyle('finaleContact', opFinaleContact, (1 - opFinaleContact) * 20);

      if (renderTriggerRef.current) {
        renderTriggerRef.current();
      }
    },
    []
  );

  useEffect(() => {
    syncDomFromProgress(0);

    const ctx = gsap.context(() => {
      const st = ScrollTrigger.create({
        trigger: stageRef.current,
        start: 'top top',
        end: () => (window.innerWidth < 768 ? '+=5000' : '+=7200'),
        pin: true,
        scrub: prefersReducedMotion ? false : 0.65,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          syncDomFromProgress(self.progress);
        },
      });
      scrollTriggerRef.current = st;
    });

    return () => {
      scrollTriggerRef.current = null;
      ctx.revert();
    };
  }, [prefersReducedMotion, syncDomFromProgress]);

  const jumpToProjectInTimeline = (targetIdx) => {
    const st = scrollTriggerRef.current;
    if (!st) return;
    const { SCENE_05_PANELS_START, SCENE_05_PANELS_END } = CINEMATIC_MILESTONES;
    const spread = Math.max(1, projectsCountRef.current - 1);
    const localP = targetIdx / spread;
    const targetProgress =
      SCENE_05_PANELS_START + localP * (SCENE_05_PANELS_END - SCENE_05_PANELS_START);
    const targetScroll = st.start + (st.end - st.start) * targetProgress;
    window.scrollTo({ top: targetScroll, behavior: 'smooth' });
  };

  const handleProjectLink = (e, type, url, title) => {
    if (!url) {
      e.preventDefault();
      onNotify(
        `${type} link for "${title}" is currently a placeholder. Add the real URL in src/data/portfolioData.js when available.`
      );
    }
  };

  const enterPortfolioBelow = (e) => {
    e.preventDefault();
    const homeEl = document.getElementById('home');
    if (homeEl) {
      homeEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      homeEl.focus({ preventScroll: true });
    }
  };

  const contact = CINEMATIC_COPY.finaleContact;

  return (
    <section
      id="cinematic-intro"
      className="cinematic-pin-outer"
      aria-label="Interactive 3D Cinematic Introduction"
    >
      <div ref={stageRef} className="cinematic-stage">
        {/* Real-time 6-Scene 3D World */}
        <WebGLErrorBoundary
          fallback={<CinematicFallbackAtmosphere />}
          onError={() => setWebglFailed(true)}
        >
          {webglFailed ? (
            <CinematicFallbackAtmosphere />
          ) : (
            <CinematicWorldCanvas
              progressRef={progressRef}
              renderTriggerRef={renderTriggerRef}
              portalOverlayRef={portalOverlayRef}
              onWebglFallback={() => setWebglFailed(true)}
            />
          )}
        </WebGLErrorBoundary>

        {/* Controlled Cyan-White Portal Refraction Burst (max opacity <= 0.42) */}
        <div
          ref={portalOverlayRef}
          className="cinematic-portal-refraction"
          aria-hidden="true"
        />

        {/* Smooth Atmospheric Ocean -> Hero Transition Veil */}
        <div
          ref={exitBlendRef}
          className="cinematic-stage__exit-blend"
          aria-hidden="true"
        />

        {/* Functional Skip Intro Control */}
        <button
          type="button"
          onClick={onSkipIntro}
          className="cinematic-skip-btn"
          aria-label="Skip 3D cinematic intro and go directly to portfolio Hero"
        >
          <span>Skip Intro</span>
          <FastForward size={14} aria-hidden="true" />
        </button>

        {/* Minimal Sequence Progress Line */}
        <div ref={progressTrackRef} className="cinematic-progress-track" aria-hidden="true">
          <div ref={progressBarRef} className="cinematic-progress-fill" />
        </div>

        {/* SCENE 01 — Opening Rocky Landscape Identity */}
        <div ref={setLayerRef('opening')} className="cinematic-layer cinematic-opening">
          <div className="cinematic-opening__left">
            <h2 className="cinematic-opening__name">{CINEMATIC_COPY.openingName}</h2>
            <p className="cinematic-opening__role">{CINEMATIC_COPY.openingRole}</p>
          </div>
          <p className="cinematic-opening__motto">{CINEMATIC_COPY.openingMotto}</p>
          <div className="cinematic-scroll-cue" aria-hidden="true">
            <span>SCROLL</span>
          </div>
        </div>

        {/* SCENE 01 -> 02 Transition Beat */}
        <div ref={setLayerRef('dream')} className="cinematic-layer cinematic-beat cinematic-beat--bottom-left">
          <span className="cinematic-beat__tag">{CINEMATIC_COPY.beatDream.tag}</span>
          <p className="cinematic-beat__text">
            {CINEMATIC_COPY.beatDream.lines.map((line) => (
              <span key={line} className="cinematic-beat__line">
                {line}
              </span>
            ))}
          </p>
        </div>

        {/* SCENE 02 Planet Curiosity Beat */}
        <div ref={setLayerRef('curiosity')} className="cinematic-layer cinematic-beat cinematic-beat--mid-left">
          <span className="cinematic-beat__tag">{CINEMATIC_COPY.beatCuriosity.tag}</span>
          <p className="cinematic-beat__text">
            {CINEMATIC_COPY.beatCuriosity.lines.map((line) => (
              <span key={line} className="cinematic-beat__line">
                {line}
              </span>
            ))}
          </p>
        </div>

        {/* SCENE 03 Blue Energy Ring Connections Beat */}
        <div ref={setLayerRef('connections')} className="cinematic-layer cinematic-beat cinematic-beat--bottom-left">
          <span className="cinematic-beat__tag">{CINEMATIC_COPY.beatConnections.tag}</span>
          <p className="cinematic-beat__text">
            {CINEMATIC_COPY.beatConnections.lines.map((line) => (
              <span key={line} className="cinematic-beat__line">
                {line}
              </span>
            ))}
          </p>
        </div>

        {/* SCENE 04 Floating Asteroids Storytelling Beats */}
        {CINEMATIC_COPY.beatAsteroids.map((beat) => (
          <div
            key={beat.id}
            ref={setLayerRef(beat.id)}
            className={`cinematic-layer cinematic-beat cinematic-beat--${beat.position}`}
          >
            {beat.tag && <span className="cinematic-beat__tag">{beat.tag}</span>}
            <p className="cinematic-beat__text">
              {beat.lines.map((line) => (
                <span key={line} className="cinematic-beat__line">
                  {line}
                </span>
              ))}
            </p>
          </div>
        ))}

        {/* SCENE 05 Underwater Intro Beat */}
        <div ref={setLayerRef('projIntro')} className="cinematic-layer cinematic-beat cinematic-beat--mid-left">
          <span className="cinematic-beat__tag">{CINEMATIC_COPY.beatProjectsIntro.tag}</span>
          <p className="cinematic-beat__text">
            {CINEMATIC_COPY.beatProjectsIntro.lines.map((line) => (
              <span key={line} className="cinematic-beat__line">
                {line}
              </span>
            ))}
          </p>
        </div>

        {/* SCENE 05 Floating Editorial Project Panels */}
        <div ref={setLayerRef('panelsWrap')} className="cinematic-layer cinematic-panels-layer">
          <ProjectPanelsOverlay
            ref={panelsControllerRef}
            activeIndex={activeProjectIdx}
            onProjectLink={handleProjectLink}
            onSelectIndex={jumpToProjectInTimeline}
          />
        </div>

        {/* SCENE 06 Dusk Ocean Horizon & Final Contact Presentation */}
        <div ref={setLayerRef('finale1')} className="cinematic-layer cinematic-beat cinematic-beat--mid-left">
          <h2 className="cinematic-finale-title">{CINEMATIC_COPY.finaleLead.heading}</h2>
          <p className="cinematic-finale-sub">{CINEMATIC_COPY.finaleLead.sub}</p>
        </div>

        <div ref={setLayerRef('finale2')} className="cinematic-layer cinematic-beat cinematic-beat--top-left">
          <p className="cinematic-finale-bridge">{CINEMATIC_COPY.finaleBridge}</p>
        </div>

        <div ref={setLayerRef('finaleContact')} className="cinematic-layer cinematic-finale-contact">
          <div className="cinematic-finale-contact__inner">
            <h2 className="cinematic-finale-contact__heading">{contact.heading}</h2>
            <p className="cinematic-finale-contact__desc">{contact.description}</p>

            <div className="cinematic-finale-contact__links">
              <a
                href={`mailto:${contact.email}`}
                className="cinematic-contact-link"
              >
                <Mail size={16} aria-hidden="true" />
                <span>{contact.email}</span>
              </a>

              <a
                href={contact.github || '#contact'}
                target={contact.github ? '_blank' : undefined}
                rel={contact.github ? 'noopener noreferrer' : undefined}
                className="cinematic-contact-link"
              >
                <Github size={16} aria-hidden="true" />
                <span>{contact.githubLabel || 'GitHub'}</span>
              </a>

              <a
                href={contact.linkedin || '#contact'}
                target={contact.linkedin ? '_blank' : undefined}
                rel={contact.linkedin ? 'noopener noreferrer' : undefined}
                className="cinematic-contact-link"
              >
                <Linkedin size={16} aria-hidden="true" />
                <span>{contact.linkedinLabel || 'LinkedIn'}</span>
              </a>
            </div>

            <a
              href="#home"
              onClick={enterPortfolioBelow}
              className="cinematic-enter-btn"
            >
              <span>Enter Full Portfolio</span>
              <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
