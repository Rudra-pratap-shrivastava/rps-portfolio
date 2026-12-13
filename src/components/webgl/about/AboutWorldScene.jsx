import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

const WORLD_PARTICLE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uEnvelope;
  uniform vec2 uMouse;
  uniform vec3 uCursorWorld;

  attribute float aScale;
  attribute float aPhase;
  attribute float aTone;

  varying float vAlpha;
  varying float vTone;
  varying float vProx;

  void main() {
    vec3 p = position;

    // Slow organic underwater/deep-space drift across depth layers
    float depthFactor = clamp((p.z + 12.0) / 14.0, 0.25, 1.15);
    p.x += sin(uTime * 0.28 + aPhase) * 0.34 * depthFactor + uMouse.x * 0.28 * depthFactor;
    p.y += cos(uTime * 0.24 + aPhase * 1.2) * 0.28 * depthFactor + uMouse.y * 0.22 * depthFactor;
    p.z += sin(uTime * 0.2 + aPhase * 0.7) * 0.24;

    // Gentle cursor proximity response
    vec2 delta = p.xy - uCursorWorld.xy;
    float dist = length(delta);
    float prox = smoothstep(2.6, 0.0, dist);
    vec2 repel = dist > 0.001 ? normalize(delta) : vec2(0.0, 1.0);
    p.xy += repel * prox * 0.38 * depthFactor;
    p.z += prox * 0.25;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp(((16.0 + prox * 6.0) * aScale * uPixelRatio) / max(-mvPos.z, 1.2), 1.5, 9.5);

    vTone = aTone;
    vProx = prox;
    float baseAlpha = 0.26 + 0.32 * (0.5 + 0.5 * sin(uTime * 0.8 + aPhase));
    vAlpha = (baseAlpha + prox * 0.28) * uEnvelope * (0.45 + 0.55 * depthFactor);
  }
`;

const WORLD_PARTICLE_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  varying float vTone;
  varying float vProx;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;

    float soft = smoothstep(0.5, 0.04, d);

    // Controlled Ice Cyan (#75D9DC), Ocean Blue (#477B9E), Soft Violet (#A89BEA)
    vec3 oceanBlue = vec3(0.278, 0.482, 0.620);
    vec3 iceCyan = vec3(0.459, 0.851, 0.863);
    vec3 softViolet = vec3(0.659, 0.608, 0.918);

    vec3 col = mix(oceanBlue, iceCyan, smoothstep(0.15, 0.65, vTone));
    col = mix(col, softViolet, smoothstep(0.68, 0.95, vTone));
    col = mix(col, iceCyan, vProx * 0.55);

    gl_FragColor = vec4(col, soft * clamp(vAlpha, 0.0, 0.88));
  }
`;

/**
 * Builds the multi-depth particle ecosystem using a single BufferGeometry.
 */
function createParticleEcosystem(count, pixelRatio) {
  const positions = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  const phases = new Float32Array(count);
  const tones = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * 16.5;
    positions[i3 + 1] = (Math.random() - 0.5) * 10.5;
    positions[i3 + 2] = -11.5 + Math.random() * 13.5;

    scales[i] = 0.55 + Math.random() * 1.45;
    phases[i] = Math.random() * Math.PI * 2;
    tones[i] = Math.random();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aTone', new THREE.BufferAttribute(tones, 1));

  const uniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: pixelRatio },
    uEnvelope: { value: 0 },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uCursorWorld: { value: new THREE.Vector3(0, 0, 0) },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: WORLD_PARTICLE_VERTEX,
    fragmentShader: WORLD_PARTICLE_FRAGMENT,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geometry, material);

  return {
    points,
    uniforms,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * Builds restrained abstract translucent crystalline & orbital structures.
 */
function createAbstractStructures(isMobile) {
  const root = new THREE.Group();
  const disposables = [];

  // 1. Central translucent crystalline chamber core (no extra transmission FBO pass)
  const coreGeo = new THREE.IcosahedronGeometry(1.55, isMobile ? 0 : 1);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x161a24,
    emissive: 0x0f1a1c,
    emissiveIntensity: 0.65,
    roughness: 0.14,
    metalness: 0.55,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.set(1.6, 0.2, -1.8);
  root.add(coreMesh);
  disposables.push(coreGeo, coreMat);

  // Subtle crystalline edges in restrained neutral teal
  const edgeGeo = new THREE.EdgesGeometry(coreGeo);
  const edgeMat = new THREE.LineBasicMaterial({
    color: 0x5eead4,
    transparent: true,
    opacity: 0.32,
  });
  const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
  coreMesh.add(edgeLines);
  disposables.push(edgeGeo, edgeMat);

  // 2. Smooth organic spatial torus-knot curve
  const ribbonGeo = new THREE.TorusKnotGeometry(2.25, 0.022, isMobile ? 72 : 128, 10, 2, 3);
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0x2c3340,
    emissive: 0xbfff00,
    emissiveIntensity: 0.18,
    roughness: 0.25,
    metalness: 0.65,
    transparent: true,
    opacity: 0.42,
  });
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbonMesh.position.set(-1.35, -0.35, -3.4);
  root.add(ribbonMesh);
  disposables.push(ribbonGeo, ribbonMat);

  // 3. Thin orbital architecture rings
  const ringGeo = new THREE.TorusGeometry(3.15, 0.008, 8, 110);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x5eead4,
    transparent: true,
    opacity: 0.2,
  });
  const orbitRing = new THREE.Mesh(ringGeo, ringMat);
  orbitRing.rotation.set(Math.PI * 0.35, 0.3, 0);
  orbitRing.position.set(0.2, 0, -2.6);
  root.add(orbitRing);
  disposables.push(ringGeo, ringMat);

  // 4. Distant floating translucent prism monoliths
  const shardGeo = new THREE.OctahedronGeometry(0.45, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0x161a24,
    emissive: 0x5eead4,
    emissiveIntensity: 0.14,
    roughness: 0.22,
    metalness: 0.45,
    transparent: true,
    opacity: 0.36,
  });
  disposables.push(shardGeo, shardMat);

  const shardSpecs = isMobile
    ? [
        { pos: [-2.4, 1.5, -4.8], scale: 0.9 },
        { pos: [2.6, -1.6, -5.4], scale: 1.1 },
      ]
    : [
        { pos: [-3.6, 1.8, -4.5], scale: 1.05 },
        { pos: [3.4, -1.7, -5.2], scale: 1.15 },
        { pos: [-2.1, -2.1, -6.6], scale: 0.8 },
        { pos: [2.5, 2.2, -7.2], scale: 0.9 },
      ];

  const shards = shardSpecs.map((spec, idx) => {
    const mesh = new THREE.Mesh(shardGeo, shardMat);
    mesh.position.set(...spec.pos);
    mesh.scale.setScalar(spec.scale);
    mesh.userData = { baseY: spec.pos[1], phase: idx * 1.4 };
    root.add(mesh);
    return mesh;
  });

  return {
    root,
    coreMesh,
    edgeMat,
    coreMat,
    ribbonMesh,
    ribbonMat,
    orbitRing,
    ringMat,
    shards,
    shardMat,
    dispose() {
      disposables.forEach((item) => item.dispose());
    },
  };
}

/**
 * Builds the atmospheric cyan / violet / deep-navy lighting system.
 */
function createWorldLighting(scene) {
  const ambient = new THREE.AmbientLight(0x181c24, 1.05);
  const dirLight = new THREE.DirectionalLight(0x64748b, 1.0);
  dirLight.position.set(2, 4, 5);

  const cyanKey = new THREE.PointLight(0x5eead4, 16, 22, 1.8);
  cyanKey.position.set(3.2, 1.6, 2.2);

  const violetFill = new THREE.PointLight(0xbfff00, 10, 22, 1.8);
  violetFill.position.set(-3.4, -1.8, 1.4);

  scene.add(ambient, dirLight, cyanKey, violetFill);

  return {
    ambient,
    dirLight,
    cyanKey,
    violetFill,
    dispose() {
      ambient.dispose();
      dirLight.dispose();
      cyanKey.dispose();
      violetFill.dispose();
    },
  };
}

/**
 * Computes smooth entry (Hero -> About) and exit (About -> Education) envelope.
 * Returns 0 at extreme boundaries, ramping cleanly to 1 through the middle chapters.
 */
function computeScrollEnvelope(progress) {
  const fadeIn = THREE.MathUtils.smoothstep(progress, 0.02, 0.2);
  const fadeOut = 1 - THREE.MathUtils.smoothstep(progress, 0.78, 0.98);
  return Math.max(0.08, Math.min(1, fadeIn * fadeOut));
}

export default function AboutWorldScene({ sectionRef, onStatusChange }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const statusRef = useRef(onStatusChange);
  statusRef.current = onStatusChange;

  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const reportStatus = (status) => {
      if (typeof statusRef.current === 'function') {
        statusRef.current(status);
      }
    };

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

    const vw = window.innerWidth;
    const isMobile = vw < 768;
    const isTablet = vw >= 768 && vw < 1024;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.65);

    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(container.clientWidth, Math.max(container.clientHeight, 1), false);
    renderer.setClearColor(0x080a0f, 0);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(0x080a0f, 0.072);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      40
    );
    camera.position.set(0, 0.15, isMobile ? 8.2 : 7.4);

    const particleCount = isMobile ? 120 : isTablet ? 240 : 460;
    const particleSystem = createParticleEcosystem(particleCount, pixelRatio);
    scene.add(particleSystem.points);

    const structures = createAbstractStructures(isMobile);
    scene.add(structures.root);

    const lights = createWorldLighting(scene);

    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };
    const scrollState = { target: 0.15, smooth: 0.15 };
    const cameraTarget = new THREE.Vector3(0, 0, -2.5);

    const handlePointerMove = (e) => {
      if (window.innerWidth < 768) return;
      pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerTarget.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('resize', handleResize);

    // Scroll-linked camera & atmosphere journey across Hero -> About -> Education
    const gsapCtx = gsap.context(() => {
      if (sectionRef?.current) {
        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            scrollState.target = self.progress;
          },
        });
      }
    });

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

    let isInViewport = false;
    let isTabVisible = !document.hidden;
    let rafId = null;
    let elapsed = 0;
    let lastNow = performance.now();
    let hasReportedLive = false;

    const renderFrame = (timeSec) => {
      const touchDriftX = isMobile ? Math.sin(timeSec * 0.25) * 0.25 : pointerTarget.x;
      const touchDriftY = isMobile ? Math.cos(timeSec * 0.2) * 0.18 : pointerTarget.y;

      pointerSmooth.x += (touchDriftX - pointerSmooth.x) * 0.05;
      pointerSmooth.y += (touchDriftY - pointerSmooth.y) * 0.05;
      scrollState.smooth += (scrollState.target - scrollState.smooth) * 0.08;

      const p = scrollState.smooth;
      const envelope = prefersReducedMotion ? 0.85 : computeScrollEnvelope(p);

      // Update particles & atmospheric fog
      particleSystem.uniforms.uTime.value = timeSec;
      particleSystem.uniforms.uEnvelope.value = envelope;
      particleSystem.uniforms.uMouse.value.set(pointerSmooth.x, pointerSmooth.y);
      particleSystem.uniforms.uCursorWorld.value.set(pointerSmooth.x * 4.2, pointerSmooth.y * 2.5, 0);

      fog.density = 0.045 + envelope * 0.042;

      // Update lighting intensity across entry -> center -> Education exit
      lights.cyanKey.intensity = 18 * envelope;
      lights.cyanKey.position.x = 3.2 + pointerSmooth.x * 1.1 + Math.sin(timeSec * 0.4) * 0.5;
      lights.cyanKey.position.y = 1.6 + pointerSmooth.y * 0.9;

      lights.violetFill.intensity = 14 * envelope;
      lights.violetFill.position.x = -3.4 - pointerSmooth.x * 0.8;
      lights.violetFill.position.y = -1.8 + Math.cos(timeSec * 0.35) * 0.6;
      lights.dirLight.intensity = 0.65 + 0.55 * envelope;

      // Abstract structures organic movement + scroll opacity modulation
      structures.coreMat.opacity = 0.46 * envelope;
      structures.edgeMat.opacity = 0.34 * envelope;
      structures.ribbonMat.opacity = 0.44 * envelope;
      structures.ringMat.opacity = 0.22 * envelope;
      structures.shardMat.opacity = 0.38 * envelope;

      structures.coreMesh.rotation.y = timeSec * 0.14 + p * 1.1;
      structures.coreMesh.rotation.x = Math.sin(timeSec * 0.22) * 0.22 + pointerSmooth.y * 0.15;
      structures.coreMesh.position.y = 0.2 + Math.sin(timeSec * 0.45) * 0.16;

      structures.ribbonMesh.rotation.z = timeSec * 0.09 - p * 0.85;
      structures.ribbonMesh.rotation.y = timeSec * 0.11;

      structures.orbitRing.rotation.z = timeSec * 0.12 + p * 0.5;
      structures.orbitRing.rotation.x = Math.PI * 0.35 + pointerSmooth.y * 0.1;

      structures.shards.forEach((shard) => {
        const { baseY, phase } = shard.userData;
        shard.position.y = baseY + Math.sin(timeSec * 0.5 + phase) * 0.22;
        shard.rotation.y = timeSec * 0.2 + phase;
        shard.rotation.x = timeSec * 0.12;
      });

      // Continuous restrained scroll-linked camera travel
      const baseZ = isMobile ? 8.4 : 7.6;
      const travelZ = baseZ - Math.sin(Math.min(1, p) * Math.PI) * 2.55;
      camera.position.z = travelZ;
      camera.position.x = pointerSmooth.x * (isMobile ? 0.14 : 0.35) + (p - 0.5) * 0.45;
      camera.position.y = 0.15 + pointerSmooth.y * (isMobile ? 0.1 : 0.24) - (p - 0.5) * 0.4;

      cameraTarget.set(pointerSmooth.x * 0.2, -0.15 * (p - 0.5), -2.5);
      camera.lookAt(cameraTarget);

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
        renderFrame(0.8);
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
        isInViewport = entries[0]?.isIntersecting ?? false;
        if (isInViewport) startLoop();
        else stopLoop();
      },
      { threshold: 0.01, rootMargin: '120px 0px' }
    );
    observer.observe(sectionRef?.current || container);

    const handleVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible && isInViewport) startLoop();
      else stopLoop();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    // Render one immediate initial frame so status updates accurately even before scroll enters
    renderFrame(0.2);

    return () => {
      stopLoop();
      gsapCtx.revert();
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      particleSystem.dispose();
      structures.dispose();
      lights.dispose();
      renderer.dispose();
    };
  }, [prefersReducedMotion, sectionRef]);

  return (
    <div ref={containerRef} className="about-webgl-wrap" aria-hidden="true">
      <canvas ref={canvasRef} className="about-webgl-canvas" />
    </div>
  );
}
