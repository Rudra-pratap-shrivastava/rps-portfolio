import { useState } from 'react';
import Ev3VideoPlayer from '../Ev3VideoPlayer';

/**
 * Presentation-only media renderer for a project exhibit.
 * Consumes read-only project fields without modifying source data.
 */
export default function ProjectMedia({ project, layoutVariant }) {
  const [imgFailed, setImgFailed] = useState(false);
  const hasVideo = Boolean(project.video);

  return (
    <div className={`exhibit-media exhibit-media--${layoutVariant}`}>
      <div className="exhibit-media__mask">
        {hasVideo ? (
          <div className="exhibit-media__video-frame">
            <Ev3VideoPlayer
              src={project.video}
              poster={project.videoPoster || project.image}
              telemetry={project.hudTelemetry}
              isCardActive
              isDesktopPinned={false}
            />
          </div>
        ) : imgFailed ? (
          <div className="exhibit-media__fallback" role="img" aria-label={project.imageAlt}>
            <span className="exhibit-media__fallback-index">{project.indexLabel}</span>
            <span className="exhibit-media__fallback-title">{project.title}</span>
          </div>
        ) : (
          <img
            src={project.image}
            alt={project.imageAlt}
            className="exhibit-media__img"
            loading="lazy"
            width="800"
            height="500"
            onError={() => setImgFailed(true)}
          />
        )}
      </div>

      {layoutVariant === 'editorial-split' && (
        <div className="exhibit-media__caption" aria-hidden="true">
          <span>CONCEPT ARCHITECTURE</span>
          <span>{project.indexLabel}</span>
        </div>
      )}
    </div>
  );
}
