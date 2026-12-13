import { ExternalLink, Layers, Sparkles } from 'lucide-react';
import ProjectMedia from './ProjectMedia';
import ProjectActions from './ProjectActions';

/**
 * Resolves the editorial layout composition purely from read-only project fields
 * without altering original data or ordering.
 */
function resolveLayoutVariant(project, index) {
  if (project.video) return 'cinema-media';
  if (project.isPlaceholderEntry) return 'blueprint-minimal';
  return index % 2 === 0 ? 'editorial-split' : 'split-reverse';
}

export default function ProjectExhibit({ project, index, totalCount, onActionClick }) {
  const layoutVariant = resolveLayoutVariant(project, index);
  const formattedTotal = String(totalCount).padStart(2, '0');
  const statusKey = project.status || (project.isPlaceholderEntry ? 'upcoming' : 'completed');
  const statusLabel =
    statusKey === 'upcoming'
      ? 'Upcoming'
      : statusKey === 'ongoing'
        ? 'Ongoing'
        : 'Completed';

  return (
    <article
      id={`project-${project.id}`}
      className={`exhibit-item exhibit-item--${layoutVariant}`}
      aria-labelledby={`project-title-${project.id}`}
      data-exhibit-index={index}
    >
      <div className="exhibit-rule" aria-hidden="true" />

      <div className="exhibit-meta-strip">
        <div className="exhibit-index-group">
          <span className="exhibit-index">{project.indexLabel}</span>
          <span className="exhibit-index-sep">/</span>
          <span className="exhibit-index-total">{formattedTotal}</span>
        </div>

        <div className="exhibit-meta-badges">
          <span className={`exhibit-status-pill exhibit-status-pill--${statusKey}`}>
            {statusLabel}
          </span>
          <span className="exhibit-category">
            {project.isPlaceholderEntry ? (
              <Sparkles size={13} aria-hidden="true" />
            ) : (
              <Layers size={13} aria-hidden="true" />
            )}
            <span>{project.category}</span>
          </span>
        </div>
      </div>

      <div className="exhibit-body">
        <div className="exhibit-media-col">
          <ProjectMedia project={project} layoutVariant={layoutVariant} />
        </div>

        <div className="exhibit-info-col">
          <div className="exhibit-info-lead">
            <h3 id={`project-title-${project.id}`} className="exhibit-title">
              <span className="exhibit-title-line">{project.title}</span>
            </h3>

            {project.role && (
              <p className="exhibit-role">{project.role}</p>
            )}

            <p className="exhibit-description">{project.description}</p>

            {project.detailedDescription &&
              project.detailedDescription !== project.description && (
                <p className="exhibit-detailed-desc">{project.detailedDescription}</p>
              )}

            {(Array.isArray(project.hardwareSpecs) && project.hardwareSpecs.length > 0) ||
            (Array.isArray(project.softwareSpecs) && project.softwareSpecs.length > 0) ? (
              <div className="exhibit-specs-grid">
                {Array.isArray(project.hardwareSpecs) && project.hardwareSpecs.length > 0 && (
                  <div className="exhibit-spec-box">
                    <span className="exhibit-spec-box__label">Hardware</span>
                    <ul className="exhibit-spec-box__list">
                      {project.hardwareSpecs.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {Array.isArray(project.softwareSpecs) && project.softwareSpecs.length > 0 && (
                  <div className="exhibit-spec-box">
                    <span className="exhibit-spec-box__label">Software</span>
                    <ul className="exhibit-spec-box__list">
                      {project.softwareSpecs.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : null}
          </div>

          <div className="exhibit-info-details">
            {Array.isArray(project.highlights) && project.highlights.length > 0 && (
              <ul className="exhibit-highlights">
                {project.highlights.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}

            {Array.isArray(project.challenges) && project.challenges.length > 0 && (
              <div className="exhibit-challenges">
                <span className="exhibit-sublabel">Technical Challenges &amp; Team Execution</span>
                <ul className="exhibit-highlights">
                  {project.challenges.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(project.features) && project.features.length > 0 && (
              <ul className="exhibit-highlights exhibit-features" aria-label="Core features">
                {project.features.map((feat) => (
                  <li key={feat}>{feat}</li>
                ))}
              </ul>
            )}

            {Array.isArray(project.technologies) && project.technologies.length > 0 && (
              <ul className="exhibit-tech" aria-label="Technologies used">
                {project.technologies.map((tech) => (
                  <li key={tech} className="exhibit-tech__item">
                    {tech}
                  </li>
                ))}
              </ul>
            )}

            {Array.isArray(project.toolsUsed) && project.toolsUsed.length > 0 && (
              <ul className="exhibit-tech exhibit-tools" aria-label="Tools used">
                {project.toolsUsed.map((tool) => (
                  <li key={tool} className="exhibit-tech__item exhibit-tech__item--tool">
                    {tool}
                  </li>
                ))}
              </ul>
            )}

            <ProjectActions project={project} onActionClick={onActionClick} />

            {Array.isArray(project.externalReferences) && project.externalReferences.length > 0 && (
              <div className="exhibit-ext-refs">
                <span className="exhibit-sublabel">
                  External Technical References (Third-Party Resources)
                </span>
                <div className="exhibit-ext-refs__list">
                  {project.externalReferences.map((ref) => (
                    <a
                      key={ref.url}
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="exhibit-ext-ref-link"
                    >
                      <span>{ref.label}</span>
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
