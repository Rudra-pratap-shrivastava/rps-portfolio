import { ArrowUpRight, BookOpen, Code2, ExternalLink, Github } from 'lucide-react';

/**
 * Renders verified repository, source code, documentation, and live demo actions.
 * Keeps placeholder badges only for entries that intentionally mark unfinished web links.
 */
export default function ProjectActions({ project, onActionClick }) {
  const showLiveDemo = Boolean(project.liveUrl) || (!project.sourceCodeUrl && !project.video);

  return (
    <div className="exhibit-actions">
      <a
        href={project.githubUrl || '#projects'}
        target={project.githubUrl ? '_blank' : undefined}
        rel={project.githubUrl ? 'noopener noreferrer' : undefined}
        onClick={(e) => onActionClick(e, 'GitHub', project.githubUrl, project.title)}
        className="exhibit-btn exhibit-btn--primary"
        data-magnetic
      >
        <Github size={16} aria-hidden="true" />
        <span>{project.githubUrl ? 'GitHub Repository' : 'GitHub'}</span>
        {!project.githubUrl ? (
          <span className="exhibit-btn__badge exhibit-btn__badge--dark">Placeholder</span>
        ) : (
          <ArrowUpRight size={15} className="exhibit-btn__arrow" aria-hidden="true" />
        )}
      </a>

      {project.sourceCodeUrl && (
        <a
          href={project.sourceCodeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="exhibit-btn exhibit-btn--secondary"
          data-magnetic
        >
          <Code2 size={16} aria-hidden="true" />
          <span>View Source Code</span>
          <ArrowUpRight size={15} className="exhibit-btn__arrow" aria-hidden="true" />
        </a>
      )}

      {showLiveDemo && (
        <a
          href={project.liveUrl || '#projects'}
          target={project.liveUrl ? '_blank' : undefined}
          rel={project.liveUrl ? 'noopener noreferrer' : undefined}
          onClick={(e) => onActionClick(e, 'Live Demo', project.liveUrl, project.title)}
          className="exhibit-btn exhibit-btn--secondary"
          data-magnetic
        >
          <ExternalLink size={16} aria-hidden="true" />
          <span>Live Demo</span>
          {!project.liveUrl ? (
            <span className="exhibit-btn__badge">Placeholder</span>
          ) : (
            <ArrowUpRight size={15} className="exhibit-btn__arrow" aria-hidden="true" />
          )}
        </a>
      )}

      {project.documentationUrl && (
        <a
          href={project.documentationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="exhibit-btn exhibit-btn--secondary"
          data-magnetic
        >
          <BookOpen size={16} aria-hidden="true" />
          <span>Technical Docs</span>
          <ArrowUpRight size={15} className="exhibit-btn__arrow" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
