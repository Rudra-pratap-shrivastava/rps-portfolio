import { ArrowUpRight, ExternalLink, Github } from 'lucide-react';

/**
 * Preserves existing project GitHub and Live Demo action behavior,
 * including placeholder toast guidance when URLs are empty.
 */
export default function ProjectActions({ project, onActionClick }) {
  return (
    <div className="exhibit-actions">
      <a
        href={project.githubUrl || '#projects'}
        target={project.githubUrl ? '_blank' : undefined}
        rel={project.githubUrl ? 'noopener noreferrer' : undefined}
        onClick={(e) => onActionClick(e, 'GitHub', project.githubUrl, project.title)}
        className="exhibit-btn exhibit-btn--secondary"
        data-magnetic
      >
        <Github size={16} aria-hidden="true" />
        <span>GitHub</span>
        {!project.githubUrl ? (
          <span className="exhibit-btn__badge">Placeholder</span>
        ) : (
          <ArrowUpRight size={15} className="exhibit-btn__arrow" aria-hidden="true" />
        )}
      </a>

      <a
        href={project.liveUrl || '#projects'}
        target={project.liveUrl ? '_blank' : undefined}
        rel={project.liveUrl ? 'noopener noreferrer' : undefined}
        onClick={(e) => onActionClick(e, 'Live Demo', project.liveUrl, project.title)}
        className="exhibit-btn exhibit-btn--primary"
        data-magnetic
      >
        <ExternalLink size={16} aria-hidden="true" />
        <span>Live Demo</span>
        {!project.liveUrl ? (
          <span className="exhibit-btn__badge exhibit-btn__badge--dark">Placeholder</span>
        ) : (
          <ArrowUpRight size={15} className="exhibit-btn__arrow" aria-hidden="true" />
        )}
      </a>
    </div>
  );
}
