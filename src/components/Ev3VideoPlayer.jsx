import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Radio } from 'lucide-react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './Ev3VideoPlayer.css';

/**
 * Mechanical-bezel video presentation dedicated exclusively to the
 * LEGO EV3 Racing Robot project.
 * - Lazy-loads video source when approaching viewport
 * - Autoplays muted + looped + inline when visible
 * - Pauses automatically when out of viewport or tab hidden
 * - Falls back gracefully to poster image if video fails to load
 */
export default function Ev3VideoPlayer({
  src,
  poster,
  telemetry = {
    unitId: 'EV3-UNIT-02',
    system: 'MOTOR + SENSOR LOOP',
    runtime: 'PYTHON / EV3DEV',
  },
  isCardActive = true,
  isDesktopPinned = false,
}) {
  const wrapperRef = useRef(null);
  const videoRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const [shouldLoad, setShouldLoad] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  // 1. Lazy-load source when approaching viewport
  useEffect(() => {
    if (isCardActive && !shouldLoad) {
      setShouldLoad(true);
      return undefined;
    }
    const el = wrapperRef.current;
    if (!el || shouldLoad) return undefined;

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldLoad(true);
          preloadObserver.disconnect();
        }
      },
      { rootMargin: '320px 0px' }
    );

    preloadObserver.observe(el);
    return () => preloadObserver.disconnect();
  }, [isCardActive, shouldLoad]);

  // 2. Track actual visibility (>= 25% in viewport)
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return undefined;

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        setIsVisible(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.25 }
    );

    visibilityObserver.observe(el);
    return () => visibilityObserver.disconnect();
  }, []);

  // 3. Synchronize play/pause with visibility and tab visibility
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !shouldLoad || videoFailed) return undefined;

    const syncPlayback = () => {
      if (!video) return;
      const activeNow =
        isVisible && (!isDesktopPinned || isCardActive) && !userPaused && !document.hidden;

      if (activeNow) {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            setIsPlaying(false);
          });
        }
      } else if (!video.paused) {
        video.pause();
      }
    };

    syncPlayback();

    const handleVisibilityChange = () => syncPlayback();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [shouldLoad, isVisible, isCardActive, isDesktopPinned, userPaused, videoFailed]);

  const togglePlayback = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const video = videoRef.current;
    if (!video || videoFailed) return;

    if (!shouldLoad) {
      setShouldLoad(true);
    }

    if (video.paused) {
      setUserPaused(false);
      const p = video.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    } else {
      setUserPaused(true);
      video.pause();
    }
  };

  return (
    <div ref={wrapperRef} className="ev3-hud-frame">
      <span className="ev3-corner ev3-corner--tl" aria-hidden="true" />
      <span className="ev3-corner ev3-corner--tr" aria-hidden="true" />
      <span className="ev3-corner ev3-corner--bl" aria-hidden="true" />
      <span className="ev3-corner ev3-corner--br" aria-hidden="true" />

      <div className="ev3-hud-bar ev3-hud-bar--top">
        <div className="ev3-hud-badge">
          <span
            className={`ev3-hud-dot ${isPlaying ? 'is-live' : ''}`}
            aria-hidden="true"
          />
          <span>{telemetry.unitId}</span>
        </div>
        <div className="ev3-hud-meta">
          <Radio size={12} aria-hidden="true" />
          <span>{telemetry.system}</span>
        </div>
      </div>

      {videoFailed ? (
        <img
          src={poster}
          alt="LEGO Mindstorms EV3 Racing Robot"
          className="ev3-video-element"
        />
      ) : (
        <video
          ref={videoRef}
          className="ev3-video-element"
          poster={poster}
          muted
          loop
          playsInline
          preload={shouldLoad ? 'metadata' : 'none'}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onError={() => setVideoFailed(true)}
          aria-label="LEGO EV3 Racing Robot demonstration video"
        >
          {shouldLoad && <source src={src} type="video/mp4" />}
        </video>
      )}

      {!prefersReducedMotion && isPlaying && !videoFailed && (
        <div className="ev3-scan-line" aria-hidden="true" />
      )}

      <div className="ev3-hud-bar ev3-hud-bar--bottom">
        <span className="ev3-hud-runtime">{telemetry.runtime}</span>

        {!videoFailed && (
          <button
            type="button"
            onClick={togglePlayback}
            className="ev3-control-btn"
            aria-label={isPlaying ? 'Pause EV3 robot video' : 'Play EV3 robot video'}
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} />}
            <span>{isPlaying ? 'LIVE' : 'PAUSED'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
