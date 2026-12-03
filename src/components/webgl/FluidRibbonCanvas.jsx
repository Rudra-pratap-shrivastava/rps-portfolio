import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const FLUID_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FLUID_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 st = (uv - 0.5) * vec2(aspect, 1.0);

    float n1 = noise(st * 2.4 + vec2(uTime * 0.14, -uTime * 0.1));
    float n2 = noise(st * 4.2 - vec2(uTime * 0.18, uTime * 0.12) + n1 * 0.8);

    vec2 mousePos = (uMouse - 0.5) * vec2(aspect, 1.0);
    float mouseDist = length(st - mousePos);
    float mouseWave = exp(-mouseDist * 2.6) * sin(mouseDist * 14.0 - uTime * 3.0) * 0.08;

    float contour = smoothstep(0.42, 0.62, n2 + mouseWave);
    float ribbon = smoothstep(0.015, 0.0, abs(fract((n1 + n2) * 2.5 + mouseWave) - 0.5));

    vec3 matteBlack = vec3(0.027, 0.027, 0.035);
    vec3 charcoal = vec3(0.065, 0.072, 0.09);
    vec3 lime = vec3(0.75, 1.0, 0.0);

    vec3 color = mix(matteBlack, charcoal, contour * 0.65);
    color += lime * ribbon * 0.16;

    float vignette = smoothstep(1.25, 0.25, length(uv - 0.5));
    color *= vignette;

    gl_FragColor = vec4(color, 0.82);
  }
`;

/**
 * Lightweight 2-triangle GLSL fluid shader backdrop.
 * Owns its <canvas> in JSX so React reconciliation stays rock solid.
 */
export default function FluidRibbonCanvas({ className = '' }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || prefersReducedMotion) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setSize(container.clientWidth, Math.max(container.clientHeight, 1), false);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uResolution: {
        value: new THREE.Vector2(container.clientWidth, Math.max(container.clientHeight, 1)),
      },
    };

    const geo = new THREE.PlaneGeometry(2, 2);
    const mat = new THREE.ShaderMaterial({
      vertexShader: FLUID_VERTEX,
      fragmentShader: FLUID_FRAGMENT,
      uniforms,
      transparent: true,
    });
    scene.add(new THREE.Mesh(geo, mat));

    const mouseTarget = { x: 0.5, y: 0.5 };
    const handlePointerMove = (e) => {
      mouseTarget.x = e.clientX / window.innerWidth;
      mouseTarget.y = 1 - e.clientY / window.innerHeight;
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(w, h);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('resize', handleResize);

    let isInViewport = false;
    let isTabVisible = !document.hidden;
    let rafId = null;
    let elapsed = 0;
    let lastNow = performance.now();

    const tick = (now) => {
      if (!isInViewport || !isTabVisible) {
        rafId = null;
        return;
      }
      const delta = Math.min((now - lastNow) * 0.001, 0.1);
      lastNow = now;
      elapsed += delta;

      uniforms.uTime.value = elapsed;
      uniforms.uMouse.value.x += (mouseTarget.x - uniforms.uMouse.value.x) * 0.05;
      uniforms.uMouse.value.y += (mouseTarget.y - uniforms.uMouse.value.y) * 0.05;
      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId === null && isInViewport && isTabVisible) {
        lastNow = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isInViewport = entries[0]?.isIntersecting ?? false;
        if (isInViewport) startLoop();
        else stopLoop();
      },
      { threshold: 0.02 }
    );
    observer.observe(container);

    const handleVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible && isInViewport) startLoop();
      else stopLoop();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      stopLoop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
    };
  }, [prefersReducedMotion]);

  return (
    <div ref={containerRef} className={className} aria-hidden="true">
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  );
}
