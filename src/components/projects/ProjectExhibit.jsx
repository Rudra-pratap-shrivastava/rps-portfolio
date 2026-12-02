import { Layers, Sparkles } from 'lucide-react';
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

        <span className="exhibit-category">
          {project.isPlaceholderEntry ? (
            <Sparkles size={13} aria-hidden="true" />
          ) : (
            <Layers size={13} aria-hidden="true" />
          )}
          <span>{project.category}</span>
        </span>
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

            <p className="exhibit-description">{project.description}</p>
          </div>

          <div className="exhibit-info-details">
            {Array.isArray(project.highlights) && project.highlights.length > 0 && (
              <ul className="exhibit-highlights">
                {project.highlights.map((line) => (
                  <li key={line}>{line}</li>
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

            <ProjectActions project={project} onActionClick={onActionClick} />
          </div>
        </div>
      </div>
    </article>
  );
}
