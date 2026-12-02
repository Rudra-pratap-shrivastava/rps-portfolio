import { useEffect, useRef } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './CustomCursor.css';

/**
 * Desktop-only subtle custom cursor + magnetic button pull.
 * Automatically disabled on touch devices, smaller viewports, or reduced motion.
 */
export default function CustomCursor() {
  const isFinePointer = useMediaQuery('(hover: hover) and (pointer: fine) and (min-width: 1024px)');
  const prefersReducedMotion = useReducedMotion();
  const enabled = isFinePointer && !prefersReducedMotion;

  const dotRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    if (!enabled) {
      document.body.classList.remove('has-custom-cursor');
      return undefined;
    }

    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) {
      document.body.classList.remove('has-custom-cursor');
      return undefined;
    }

    document.body.classList.add('has-custom-cursor');

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let isVisible = false;
    let activeMagneticEl = null;
    let rafId = null;

    const lerp = (start, end, amt) => start + (end - start) * amt;

    const render = () => {
      ringX = lerp(ringX, mouseX, 0.18);
      ringY = lerp(ringY, mouseY, 0.18);

      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;

      rafId = window.requestAnimationFrame(render);
    };

    const handleMouseMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (!isVisible) {
        isVisible = true;
        dot.classList.add('is-visible');
        ring.classList.add('is-visible');
      }

      // Gentle magnetic attraction on elements marked with [data-magnetic]
      const target = e.target.closest('[data-magnetic]');
      if (target) {
        activeMagneticEl = target;
        const rect = target.getBoundingClientRect();
        const relX = e.clientX - (rect.left + rect.width / 2);
        const relY = e.clientY - (rect.top + rect.height / 2);
        target.style.transform = `translate3d(${relX * 0.16}px, ${relY * 0.16}px, 0)`;
      } else if (activeMagneticEl) {
        activeMagneticEl.style.transform = '';
        activeMagneticEl = null;
      }

      // Hover state detection for interactive controls
      const interactive = e.target.closest('a, button, input, textarea, [data-cursor="interactive"]');
      ring.classList.toggle('is-hovering', Boolean(interactive));
      dot.classList.toggle('is-hovering', Boolean(interactive));
    };

    const handleMouseLeave = () => {
      isVisible = false;
      dot.classList.remove('is-visible');
      ring.classList.remove('is-visible');
      if (activeMagneticEl) {
        activeMagneticEl.style.transform = '';
        activeMagneticEl = null;
      }
    };

    const handleMouseDown = () => ring.classList.add('is-pressed');
    const handleMouseUp = () => ring.classList.remove('is-pressed');

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);

    rafId = window.requestAnimationFrame(render);

    return () => {
      document.body.classList.remove('has-custom-cursor');
      if (activeMagneticEl) activeMagneticEl.style.transform = '';
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <div ref={ringRef} className="custom-cursor__ring" aria-hidden="true" />
      <div ref={dotRef} className="custom-cursor__dot" aria-hidden="true" />
    </>
  );
}
