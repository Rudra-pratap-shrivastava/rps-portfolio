import { useEffect, useRef, useState } from 'react';
import { Cpu, Pause, Play, Radio } from 'lucide-react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './Ev3VideoPlayer.css';

/**
 * Mechanical-bezel video presentation dedicated exclusively to the
 * LEGO EV3 Racing Robot project.
 * - Lazy-loads video source when approaching viewport
 * - Autoplays muted + looped + inline when visible
 * - Pauses automatically when out of viewport or tab hidden
 * - Surrounds the portrait video with illustrative schematic & track loop panels
 *   in the Projects exhibit layout without fabricating live sensor telemetry
 */
export default function Ev3VideoPlayer({
  src,
  poster,
  telemetry = {
    unitId: 'EV3-UNIT-02',
    system: 'MOTORS B/C + COLOR S2',
    runtime: 'PYTHON / PYBRICKS',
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

  const centerVideoHud = (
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

  if (isDesktopPinned) {
    return centerVideoHud;
  }

  return (
    <div className="ev3-showcase-stage">
      {/* Left Illustrative Engineering Schematic Panel */}
      <aside className="ev3-side-panel ev3-side-panel--left" aria-label="EV3 chassis illustrative schematic">
        <div className="ev3-side-panel__head">
          <span className="ev3-side-panel__tag">ILLUSTRATIVE SCHEMATIC</span>
          <Cpu size={14} className="ev3-side-panel__icon" aria-hidden="true" />
        </div>

        <svg viewBox="0 0 220 185" fill="none" className="ev3-schematic-svg" aria-hidden="true">
          <rect x="64" y="42" width="92" height="98" rx="8" stroke="rgba(212,215,223,0.45)" strokeWidth="1.4" />
          <rect x="78" y="56" width="64" height="30" rx="4" stroke="#bfff00" strokeOpacity="0.65" strokeWidth="1.2" />
          <circle cx="94" cy="108" r="5" fill="#5eead4" fillOpacity="0.65" />
          <circle cx="110" cy="108" r="5" fill="#bfff00" fillOpacity="0.85" />
          <circle cx="126" cy="108" r="5" fill="#5eead4" fillOpacity="0.65" />

          {/* Four Wheels */}
          <rect x="42" y="46" width="16" height="32" rx="4" fill="rgba(191,255,0,0.12)" stroke="#bfff00" strokeOpacity="0.55" />
          <rect x="162" y="46" width="16" height="32" rx="4" fill="rgba(191,255,0,0.12)" stroke="#bfff00" strokeOpacity="0.55" />
          <rect x="42" y="106" width="16" height="32" rx="4" fill="rgba(212,215,223,0.12)" stroke="rgba(212,215,223,0.45)" />
          <rect x="162" y="106" width="16" height="32" rx="4" fill="rgba(212,215,223,0.12)" stroke="rgba(212,215,223,0.45)" />

          {/* Front Port S2 Colour Sensor Indicator */}
          <path d="M98 42 V25 H122 V42" stroke="#5eead4" strokeWidth="1.3" strokeDasharray="3 3" />
          <circle cx="110" cy="24" r="5" stroke="#5eead4" strokeWidth="1.4" />

          <text x="110" y="164" textAnchor="middle" fill="#8b919d" fontSize="8.8" fontFamily="monospace">
            MOTORS B/C • 56MM WHEEL • 114MM TRACK
          </text>
        </svg>

        <ul className="ev3-spec-list">
          <li>
            <span>Platform</span>
            <strong>LEGO EV3 (B &amp; C)</strong>
          </li>
          <li>
            <span>Sensor</span>
            <strong>Colour Sensor (S2)</strong>
          </li>
          <li>
            <span>Stack</span>
            <strong>Python / Pybricks</strong>
          </li>
        </ul>
      </aside>

      {/* Center Portrait Real Hardware Video */}
      <div className="ev3-showcase-center">{centerVideoHud}</div>

      {/* Right Concept Track & Autonomous Loop Diagram */}
      <aside className="ev3-side-panel ev3-side-panel--right" aria-label="Autonomous track concept diagram">
        <div className="ev3-side-panel__head">
          <span className="ev3-side-panel__tag">CONCEPT DIAGRAM</span>
          <Radio size={14} className="ev3-side-panel__icon" aria-hidden="true" />
        </div>

        <svg viewBox="0 0 220 148" fill="none" className="ev3-track-svg" aria-hidden="true">
          <rect
            x="24"
            y="24"
            width="172"
            height="98"
            rx="49"
            stroke="rgba(212,215,223,0.28)"
            strokeWidth="12"
          />
          <rect
            x="24"
            y="24"
            width="172"
            height="98"
            rx="49"
            stroke="#5eead4"
            strokeOpacity="0.65"
            strokeWidth="1.6"
            strokeDasharray="6 5"
          />
          <circle
            className="ev3-track-marker"
            cx="72"
            cy="24"
            r="5.5"
            fill="#bfff00"
          />
          <text x="110" y="71" textAnchor="middle" fill="#f3f4ef" fontSize="10" fontFamily="monospace">
            CLOSED CIRCUIT
          </text>
          <text x="110" y="86" textAnchor="middle" fill="#8b919d" fontSize="8.5" fontFamily="monospace">
            CORNERING RESPONSE
          </text>
        </svg>

        <div className="ev3-loop-steps">
          <div className="ev3-loop-step">
            <span className="ev3-loop-step__num">01</span>
            <span>Read colour &amp; reflection on Port S2</span>
          </div>
          <div className="ev3-loop-step">
            <span className="ev3-loop-step__num">02</span>
            <span>Compute Pybricks steering response</span>
          </div>
          <div className="ev3-loop-step">
            <span className="ev3-loop-step__num">03</span>
            <span>Drive Motors B &amp; C or Commander App</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
