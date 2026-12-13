import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { ArrowUpRight, ExternalLink, Github, Layers, Sparkles } from 'lucide-react';
import Ev3VideoPlayer from '../Ev3VideoPlayer';
import { usePortfolio } from '../../context/PortfolioContext';
import { clamp01 } from './cinematicConfig';

/**
 * Floating 3D-perspective editorial project panels for Scene 05.
 * Consumes dynamic portfolio projects cleanly (with fallback to baseline PROJECTS_DATA).
 */
const ProjectPanelsOverlay = forwardRef(function ProjectPanelsOverlay(
  { activeIndex, onProjectLink, onSelectIndex },
  ref
) {
  const { projects } = usePortfolio();
  const panelRefs = useRef([]);
  const [failedImages, setFailedImages] = useState({});

  // Direct DOM transform update driven by master ScrollTrigger (zero per-frame React re-renders)
  useImperativeHandle(ref, () => ({
    updateScroll(panelProgress, isLayerVisible = true) {
      const total = projects.length;
      if (total === 0) return;

      const spread = Math.max(1, total - 1);
      const centerPos = clamp01(panelProgress) * (total - 1);

      panelRefs.current.forEach((el, idx) => {
        if (!el || idx >= total) return;
        const offset = idx - centerPos;
        const absOff = Math.abs(offset);

        const translateX = offset * 105; // percentage width shift
        const translateZ = -absOff * 180;
        const rotateY = Math.max(-18, Math.min(18, -offset * 11));
        const scale = Math.max(0.76, 1 - absOff * 0.14);
        const opacity = Math.max(0, 1 - absOff * 0.62);

        el.style.transform = `translate3d(${translateX}%, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.pointerEvents = isLayerVisible && absOff < 0.45 ? 'auto' : 'none';
        el.style.zIndex = String(10 - Math.round(absOff * 3));
      });
    },
  }), [projects.length]);

  const activeProject = projects[activeIndex] || projects[0];

  return (
    <div className="cinematic-panels-stage">
      {/* Horizontal 3D Perspective Track */}
      <div className="cinematic-panels-viewport">
        {projects.map((project, idx) => {
          const hasVideo = Boolean(project.video);
          const isCurrent = idx === activeIndex;
          const imgFailed = Boolean(failedImages[project.id]);

          return (
            <div
              key={project.id}
              ref={(el) => {
                panelRefs.current[idx] = el;
              }}
              className={`cinematic-panel ${isCurrent ? 'is-active' : ''}`}
            >
              <div className="cinematic-panel__frame">
                <div className="cinematic-panel__chrome" aria-hidden="true">
                  <span className="cinematic-panel__dot" />
                  <span className="cinematic-panel__dot" />
                  <span className="cinematic-panel__dot" />
                  <span className="cinematic-panel__tag">{project.indexLabel} // {project.category}</span>
                </div>

                <div className="cinematic-panel__media">
                  {hasVideo ? (
                    <Ev3VideoPlayer
                      src={project.video}
                      poster={project.videoPoster || project.image}
                      telemetry={project.hudTelemetry}
                      isCardActive={isCurrent}
                      isDesktopPinned
                    />
                  ) : imgFailed ? (
                    <div className="cinematic-panel__fallback">
                      <span>{project.indexLabel}</span>
                      <strong>{project.title}</strong>
                    </div>
                  ) : (
                    <img
                      src={project.image}
                      alt={project.imageAlt}
                      className="cinematic-panel__img"
                      loading="lazy"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [project.id]: true }))
                      }
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Editorial Bottom Info Bar (Title Left • Details & Actions Right) */}
      {activeProject && (
        <div className="cinematic-panel-hud">
          <div className="cinematic-panel-hud__left">
            <div className="cinematic-panel-dots" role="tablist" aria-label="Cinematic project selector">
              {projects.map((proj, idx) => (
                <button
                  key={proj.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  aria-label={`View ${proj.title}`}
                  onClick={() => onSelectIndex(idx)}
                  className={`cinematic-panel-dot-btn ${idx === activeIndex ? 'is-active' : ''}`}
                />
              ))}
            </div>

            <div className="cinematic-panel-cat">
              {activeProject.isPlaceholderEntry ? (
                <Sparkles size={13} aria-hidden="true" />
              ) : (
                <Layers size={13} aria-hidden="true" />
              )}
              <span>{activeProject.category}</span>
            </div>

            <h3 className="cinematic-panel-title">{activeProject.title}</h3>
          </div>

          <div className="cinematic-panel-hud__right">
            <p className="cinematic-panel-desc">{activeProject.description}</p>

            <ul className="cinematic-panel-tech" aria-label="Technologies used">
              {activeProject.technologies.map((tech) => (
                <li key={tech}>{tech}</li>
              ))}
            </ul>

            <div className="cinematic-panel-actions">
              <a
                href={activeProject.githubUrl || '#projects'}
                target={activeProject.githubUrl ? '_blank' : undefined}
                rel={activeProject.githubUrl ? 'noopener noreferrer' : undefined}
                onClick={(e) =>
                  onProjectLink(e, 'GitHub', activeProject.githubUrl, activeProject.title)
                }
                className="cinematic-action-btn"
              >
                <Github size={15} aria-hidden="true" />
                <span>GitHub</span>
                {!activeProject.githubUrl ? (
                  <span className="cinematic-action-badge">Placeholder</span>
                ) : (
                  <ArrowUpRight size={14} aria-hidden="true" />
                )}
              </a>

              <a
                href={activeProject.liveUrl || '#projects'}
                target={activeProject.liveUrl ? '_blank' : undefined}
                rel={activeProject.liveUrl ? 'noopener noreferrer' : undefined}
                onClick={(e) =>
                  onProjectLink(e, 'Live Demo', activeProject.liveUrl, activeProject.title)
                }
                className="cinematic-action-btn cinematic-action-btn--primary"
              >
                <ExternalLink size={15} aria-hidden="true" />
                <span>Live Demo</span>
                {!activeProject.liveUrl ? (
                  <span className="cinematic-action-badge cinematic-action-badge--dark">
                    Placeholder
                  </span>
                ) : (
                  <ArrowUpRight size={14} aria-hidden="true" />
                )}
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export default ProjectPanelsOverlay;
