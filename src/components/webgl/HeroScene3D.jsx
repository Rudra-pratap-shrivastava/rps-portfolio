import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

const METABALL_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uMouse;

  varying vec3 vWorldPos;
  varying vec3 vNormalDir;
  varying float vDisplacement;

  // 3-octave organic liquid noise with slow shape-state morphing
  float liquidField(vec3 dir, float t) {
    float morph = sin(t * 0.28) * 0.5 + 0.5;

    float lobeA = sin(dir.x * 2.2 + t * 0.85) * cos(dir.y * 2.4 - t * 0.65) * sin(dir.z * 2.0 + t * 0.55);
    float lobeB = cos(dir.x * 3.1 - dir.z * 2.6 + t * 0.72) * sin(dir.y * 3.4 + t * 0.92);
    float fineRipple = sin((dir.x + dir.y - dir.z) * 5.2 + t * 1.35) * 0.22;

    return mix(lobeA, lobeB, morph) + fineRipple;
  }

  void main() {
    vec3 dir = normalize(position);
    float baseField = liquidField(dir, uTime);

    // Smooth cursor-oriented liquid bulge
    vec3 mouseDir = normalize(vec3(uMouse.x, uMouse.y, 0.75));
    float pointerAlignment = max(dot(dir, mouseDir), 0.0);
    float pointerPull = pow(pointerAlignment, 3.0) * 0.16;

    float disp = (baseField * 0.23 + pointerPull) * (1.0 - uScroll * 0.22);
    vec3 displaced = position + normal * disp;

    vDisplacement = disp;
    vNormalDir = normalize(normalMatrix * normal);

    vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPosition.xyz;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const METABALL_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec3 uCamPos;

  varying vec3 vWorldPos;
  varying float vDisplacement;

  void main() {
    // Screen-space normals give crisp liquid reflections across displaced vertices
    vec3 normal = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos)));
    vec3 viewDir = normalize(uCamPos - vWorldPos);

    vec3 keyLight = normalize(vec3(2.5 + uMouse.x * 1.8, 2.3 + uMouse.y * 1.5, 3.2));
    vec3 fillLight = normalize(vec3(-2.4, -1.4, 2.0));

    float diff = max(dot(normal, keyLight), 0.0);
    vec3 halfVec = normalize(keyLight + viewDir);
    float spec = pow(max(dot(normal, halfVec), 0.0), 54.0);

    float ndotv = max(dot(normal, viewDir), 0.0);
    float fresnel = pow(1.0 - ndotv, 2.5);
    float innerCore = smoothstep(0.15, 0.85, ndotv);

    // Dark translucent-feeling obsidian core + metallic reflections + neon-lime rim
    vec3 deepObsidian = vec3(0.025, 0.028, 0.036);
    vec3 darkCharcoal = vec3(0.07, 0.075, 0.095);
    vec3 brushedSteel = vec3(0.46, 0.50, 0.57);
    vec3 offWhite = vec3(0.94, 0.96, 0.92);
    vec3 neonLime = vec3(0.75, 1.0, 0.0);

    float surfaceShade = diff * 0.62 + smoothstep(-0.14, 0.28, vDisplacement) * 0.32;
    vec3 body = mix(deepObsidian, darkCharcoal, innerCore);
    body = mix(body, brushedSteel, surfaceShade * (1.0 - innerCore * 0.45));

    // Controlled secondary studio fill
    float backRim = pow(max(dot(normal, fillLight), 0.0), 3.0);
    body += vec3(0.24, 0.27, 0.32) * backRim * 0.34;

    // Specular + luminous neon-lime rim
    float rimPulse = 0.82 + 0.18 * sin(uTime * 1.4 + vDisplacement * 7.0);
    vec3 color = body + offWhite * spec * 0.68 + neonLime * fresnel * 0.98 * rimPulse;

    gl_FragColor = vec4(color, 1.0);
  }
`;

const PARTICLE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uScroll;
  uniform vec2 uMouse;
  uniform vec3 uCursorWorld;

  attribute float aScale;
  attribute float aPhase;
  attribute float aKind;

  varying float vAlpha;
  varying float vKind;
  varying float vProximity;

  void main() {
    vec3 p = position;

    // Organic orbital drift per depth & phase
    p.y += sin(uTime * 0.55 + aPhase) * 0.22;
    p.x += cos(uTime * 0.42 + aPhase * 1.3) * 0.18;
    p.z += sin(uTime * 0.36 + aPhase * 0.8) * 0.16;

    // Subtle cursor-proximity repulsion & swirl in 3D space
    vec3 toParticle = p - uCursorWorld;
    float distToCursor = length(toParticle.xy);
    float influence = smoothstep(2.1, 0.0, distToCursor);
    vec2 pushDir = distToCursor > 0.001 ? normalize(toParticle.xy) : vec2(0.0, 1.0);

    // Alternating subtle push/swirl based on particle kind
    p.xy += pushDir * influence * (0.42 * aScale) * (0.65 + 0.35 * sin(aPhase + uTime));
    p.z += influence * 0.35 - uScroll * 1.65;
    p.x += uMouse.x * 0.15 * aScale;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp(((15.0 + influence * 7.0) * aScale * uPixelRatio) / max(-mvPos.z, 1.0), 1.5, 10.0);

    vKind = aKind;
    vProximity = influence;
    vAlpha = (0.34 + 0.42 * sin(uTime * 0.95 + aPhase) + influence * 0.35) * (1.0 - uScroll * 0.42);
  }
`;

const PARTICLE_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  varying float vKind;
  varying float vProximity;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;

    float glow = smoothstep(0.5, 0.05, dist);
    vec3 lime = vec3(0.75, 1.0, 0.0);
    vec3 steel = vec3(0.76, 0.79, 0.84);
    float limeMix = clamp(step(0.68, vKind) + vProximity * 0.75, 0.0, 1.0);
    vec3 color = mix(steel, lime, limeMix);

    gl_FragColor = vec4(color, glow * clamp(vAlpha, 0.12, 0.92));
  }
`;

/**
 * Real-time Three.js Hero environment:
 * - Custom GLSL organic liquid metaball
 * - 3 angled orbital curves + satellite nodes
 * - Cursor-proximity 3D particle system
 * - GSAP ScrollTrigger camera & scene transformation
 * - Lifecycle-aware rendering (pauses off-screen / hidden tab / reduced motion)
 */
export default function HeroScene3D({ heroRef, onStatusChange }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const statusCallbackRef = useRef(onStatusChange);
  statusCallbackRef.current = onStatusChange;

  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const reportStatus = (nextStatus) => {
      if (typeof statusCallbackRef.current === 'function') {
        statusCallbackRef.current(nextStatus);
      }
    };

    reportStatus('initializing');

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      reportStatus('fallback');
      return undefined;
    }

    const widthNow = window.innerWidth;
    const isMobile = widthNow < 768;
    const isTablet = widthNow >= 768 && widthNow < 1024;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 1.75);

    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(container.clientWidth, Math.max(container.clientHeight, 1), false);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      50
    );
    camera.position.set(0, 0.1, isMobile ? 6.9 : 5.8);

    const group = new THREE.Group();
    const getBaseX = () => (window.innerWidth < 768 ? 0 : 1.25);
    const getBaseY = () => (window.innerWidth < 768 ? 0.35 : 0.05);
    group.position.set(getBaseX(), getBaseY(), 0);
    scene.add(group);

    // 1. Organic Liquid Metaball
    const detailLevel = isMobile ? 22 : isTablet ? 34 : 48;
    const sculptureGeo = new THREE.IcosahedronGeometry(1.36, detailLevel);
    const sculptureUniforms = {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uCamPos: { value: camera.position.clone() },
    };
    const sculptureMat = new THREE.ShaderMaterial({
      vertexShader: METABALL_VERTEX,
      fragmentShader: METABALL_FRAGMENT,
      uniforms: sculptureUniforms,
    });
    const sculptureMesh = new THREE.Mesh(sculptureGeo, sculptureMat);
    group.add(sculptureMesh);

    // 2. Subtle Wireframe Shell
    const cageGeo = new THREE.IcosahedronGeometry(1.94, 1);
    const cageMat = new THREE.MeshBasicMaterial({
      color: 0x7b8291,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    group.add(cageMesh);

    // 3. Multi-Orbit Geometry System (3 thin rings + satellite nodes)
    const ringGeo1 = new THREE.TorusGeometry(2.26, 0.0075, 10, 120);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0xbfff00,
      transparent: true,
      opacity: 0.42,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.set(Math.PI * 0.36, 0.25, 0);
    group.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(2.62, 0.0065, 10, 120);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0x9ca3af,
      transparent: true,
      opacity: 0.26,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.set(-Math.PI * 0.28, -0.42, 0.2);
    group.add(ring2);

    const ringGeo3 = new THREE.TorusGeometry(2.96, 0.0055, 10, 120);
    const ringMat3 = new THREE.MeshBasicMaterial({
      color: 0xbfff00,
      transparent: true,
      opacity: 0.18,
    });
    const ring3 = new THREE.Mesh(ringGeo3, ringMat3);
    ring3.rotation.set(Math.PI * 0.18, 0.72, -0.35);
    group.add(ring3);

    // Subtle orbital satellite nodes
    const nodeGeo = new THREE.OctahedronGeometry(0.05, 0);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0xbfff00 });
    const satNode1 = new THREE.Mesh(nodeGeo, nodeMat);
    satNode1.position.set(2.26, 0, 0);
    ring1.add(satNode1);

    const satNode2 = new THREE.Mesh(nodeGeo, nodeMat);
    satNode2.position.set(-2.62, 0, 0);
    ring2.add(satNode2);

    // 4. Cursor-Reactive Particle Constellation (count scaled by viewport tier)
    const particleCount = isMobile ? 130 : isTablet ? 220 : 380;
    const positions = new Float32Array(particleCount * 3);
    const scales = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);
    const kinds = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i += 1) {
      const i3 = i * 3;
      const radius = 2.05 + Math.random() * 4.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i3] = radius * Math.sin(phi) * Math.cos(theta) * 1.25;
      positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.85;
      positions[i3 + 2] = radius * Math.cos(phi) * 0.8 - 0.6;

      scales[i] = 0.5 + Math.random() * 1.4;
      phases[i] = Math.random() * Math.PI * 2;
      kinds[i] = Math.random();
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    particleGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    particleGeo.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));

    const particleUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uScroll: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uCursorWorld: { value: new THREE.Vector3(0, 0, 0) },
    };
    const particleMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      uniforms: particleUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Preallocated scratch vectors to avoid GC churn inside animation loop
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };
    const scrollState = { target: 0, smooth: 0 };
    const lookTarget = new THREE.Vector3();

    const handlePointerMove = (e) => {
      pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerTarget.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const handleResize = () => {
      if (!container) return;
      const width = container.clientWidth;
      const height = Math.max(container.clientHeight, 1);
      const mobileNow = window.innerWidth < 768;
      camera.aspect = width / height;
      camera.position.z = mobileNow ? 6.9 : 5.8;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('resize', handleResize);

    // GSAP ScrollTrigger drives hero-to-about camera & scene transformation cleanly
    const gsapCtx = gsap.context(() => {
      if (heroRef?.current) {
        ScrollTrigger.create({
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            scrollState.target = self.progress;
          },
        });
      }
    });

    // Context loss safety
    const handleContextLost = (e) => {
      e.preventDefault();
      stopLoop();
      reportStatus('fallback');
    };
    const handleContextRestored = () => {
      reportStatus('live');
      startLoop();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    let isInViewport = true;
    let isTabVisible = !document.hidden;
    let rafId = null;
    let elapsed = 0;
    let lastNow = performance.now();
    let hasReportedLive = false;

    const renderFrame = (timeSec) => {
      pointerSmooth.x += (pointerTarget.x - pointerSmooth.x) * 0.06;
      pointerSmooth.y += (pointerTarget.y - pointerSmooth.y) * 0.06;
      scrollState.smooth += (scrollState.target - scrollState.smooth) * 0.08;

      const s = scrollState.smooth;

      sculptureUniforms.uTime.value = timeSec;
      sculptureUniforms.uScroll.value = s;
      sculptureUniforms.uMouse.value.set(pointerSmooth.x, pointerSmooth.y);

      particleUniforms.uTime.value = timeSec;
      particleUniforms.uScroll.value = s;
      particleUniforms.uMouse.value.set(pointerSmooth.x, pointerSmooth.y);
      particleUniforms.uCursorWorld.value.set(
        pointerSmooth.x * 3.4,
        pointerSmooth.y * 2.2,
        0.2
      );

      const baseX = getBaseX();
      const baseY = getBaseY();
      group.position.x = baseX - s * 0.55;
      group.position.y = baseY + s * 0.72;
      group.rotation.y = timeSec * 0.16 + pointerSmooth.x * 0.35 + s * 1.15;
      group.rotation.x = pointerSmooth.y * 0.22 - s * 0.38;
      group.scale.setScalar(1 - s * 0.18);

      cageMesh.rotation.y = -timeSec * 0.11;
      cageMesh.rotation.z = timeSec * 0.07;

      // Distinct orbital speeds & scroll perspective shifts
      ring1.rotation.z = timeSec * 0.24;
      ring1.rotation.x = Math.PI * 0.36 + s * 0.32;
      ring2.rotation.z = -timeSec * 0.17;
      ring2.rotation.y = -0.42 - s * 0.28;
      ring3.rotation.z = timeSec * 0.11;
      ring3.rotation.x = Math.PI * 0.18 - s * 0.24;

      camera.position.x = pointerSmooth.x * 0.28;
      camera.position.y = 0.1 + pointerSmooth.y * 0.2 + s * 0.35;
      lookTarget.set(baseX * 0.35, 0, 0);
      camera.lookAt(lookTarget);
      sculptureUniforms.uCamPos.value.copy(camera.position);

      renderer.render(scene, camera);

      if (!hasReportedLive) {
        hasReportedLive = true;
        reportStatus('live');
      }
    };

    const tick = (now) => {
      if (!isInViewport || !isTabVisible || prefersReducedMotion) {
        rafId = null;
        return;
      }
      const delta = Math.min((now - lastNow) * 0.001, 0.1);
      lastNow = now;
      elapsed += delta;
      renderFrame(elapsed);
      rafId = window.requestAnimationFrame(tick);
    };

    function startLoop() {
      if (prefersReducedMotion) {
        renderFrame(0.6);
        return;
      }
      if (rafId === null && isInViewport && isTabVisible) {
        lastNow = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function stopLoop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isInViewport = entries[0]?.isIntersecting ?? true;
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

    startLoop();

    return () => {
      stopLoop();
      gsapCtx.revert();
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      sculptureGeo.dispose();
      sculptureMat.dispose();
      cageGeo.dispose();
      cageMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      ringGeo3.dispose();
      ringMat3.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
    };
  }, [prefersReducedMotion, heroRef]);

  return (
    <div ref={containerRef} className="hero-webgl-canvas" aria-hidden="true">
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  );
}
