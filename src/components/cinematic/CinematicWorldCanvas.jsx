import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { bellEnvelope, clamp01, smoothstep } from './cinematicConfig';
import {
  buildAsteroidField,
  buildBlackHoleSystem,
  buildDeepCosmicUniverse,
  buildOceanHorizon,
  buildRockyLandscape,
  buildSpacePlanet,
  buildUnderwaterEnvironment,
} from './scenes/worldBuilders';

/**
 * Single continuous Three.js WebGL stage rendering all cosmic scenes
 * synchronized to normalized master scroll progress (progressRef.current).
 * - Guaranteed single primary Black Hole (zero planet/hole overlap)
 * - 3-layer deterministic starfield + subtle nebulae + velocity-stretched portal trails
 * - ACESFilmicToneMapping + dynamic exposure balancing
 */
export default function CinematicWorldCanvas({
  progressRef,
  renderTriggerRef,
  portalOverlayRef,
  onWebglFallback,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const fallbackRef = useRef(onWebglFallback);
  fallbackRef.current = onWebglFallback;

  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      if (typeof fallbackRef.current === 'function') fallbackRef.current();
      return undefined;
    }

    const vw = window.innerWidth;
    const isMobile = vw < 768;
    const isTablet = vw >= 768 && vw < 1024;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.6);

    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(container.clientWidth, Math.max(container.clientHeight, 1), false);
    renderer.setClearColor(0x02040a, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(0x02040a, 0.02);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      110
    );
    camera.position.set(0, 0.15, 5.2);

    const ambient = new THREE.AmbientLight(0x8fa8cc, 0.68);
    scene.add(ambient);

    const cosmicUniverse = buildDeepCosmicUniverse(isMobile, isTablet);
    const rocky = buildRockyLandscape(isMobile);
    const spacePlanet = buildSpacePlanet(isMobile);
    const blackHole = buildBlackHoleSystem(isMobile);
    const asteroids = buildAsteroidField(isMobile);
    const underwater = buildUnderwaterEnvironment(isMobile);
    const horizon = buildOceanHorizon();

    scene.add(
      cosmicUniverse.group,
      rocky.group,
      spacePlanet.group,
      blackHole.group,
      asteroids.group,
      underwater.group,
      horizon.group
    );

    // Preallocated scratch colors & vectors for zero GC pressure in rAF
    const bgRocky = new THREE.Color(0x090b10);
    const bgSpace = new THREE.Color(0x02040a);
    const bgNewUniverse = new THREE.Color(0x061124);
    const bgSea = new THREE.Color(0x071b33);
    const bgDusk = new THREE.Color(0x08132b);
    const bgHeroBridge = new THREE.Color(0x070a0f);
    const currentBg = new THREE.Color();
    const lookAtVec = new THREE.Vector3();

    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };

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

    const handleContextLost = (e) => {
      e.preventDefault();
      stopLoop();
      if (typeof fallbackRef.current === 'function') fallbackRef.current();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);

    let isInViewport = true;
    let isTabVisible = !document.hidden;
    let rafId = null;
    let elapsed = 0;
    let lastNow = performance.now();
    let smoothProgress = progressRef.current || 0;

    const renderScene = (timeSec) => {
      const targetP = progressRef.current || 0;
      const jumpDelta = Math.abs(targetP - smoothProgress);
      const lerpStep = prefersReducedMotion || jumpDelta > 0.25 ? 1 : 0.14;
      smoothProgress += (targetP - smoothProgress) * lerpStep;
      const p = smoothProgress;

      pointerSmooth.x += (pointerTarget.x - pointerSmooth.x) * 0.06;
      pointerSmooth.y += (pointerTarget.y - pointerSmooth.y) * 0.06;

      // 1. Background, Fog & Controlled Exposure across scenes
      const toSpace = smoothstep(0.07, 0.15, p);
      const toNewUni = smoothstep(0.39, 0.45, p);
      const toSea = smoothstep(0.56, 0.65, p);
      const toDusk = smoothstep(0.79, 0.87, p);
      const toHeroBridge = smoothstep(0.91, 1.0, p);

      currentBg
        .copy(bgRocky)
        .lerp(bgSpace, toSpace)
        .lerp(bgNewUniverse, toNewUni)
        .lerp(bgSea, toSea)
        .lerp(bgDusk, toDusk)
        .lerp(bgHeroBridge, toHeroBridge);

      renderer.setClearColor(currentBg, 1);
      fog.color.copy(currentBg);
      fog.density =
        0.028 * (1 - toSpace) +
        0.008 * toNewUni * (1 - toSea) +
        0.036 * toSea * (1 - toDusk) +
        0.01 * toDusk;

      // Portal crossing intensity (peaks smoothly at p = 0.385 without prolonged whiteout)
      const portalPulse = bellEnvelope(p, 0.35, 0.385, 0.395, 0.425);
      renderer.toneMappingExposure = 1.12 + portalPulse * 0.34 + toNewUni * (1 - toSea) * 0.08;

      if (portalOverlayRef?.current) {
        const refrOp = portalPulse * 0.42;
        portalOverlayRef.current.style.opacity = refrOp.toFixed(3);
        portalOverlayRef.current.style.transform = `scale(${(0.92 + portalPulse * 0.25).toFixed(3)})`;
      }

      // 2. Non-overlapping Scene Envelopes (Planet exits completely BEFORE Black Hole enters!)
      const e1 = 1 - smoothstep(0.1, 0.145, p); // Scene 01: Rocky canyon
      const e2 = bellEnvelope(p, 0.115, 0.155, 0.205, 0.235); // Scene 02: Ringed Planet
      const e3 = bellEnvelope(p, 0.238, 0.275, 0.365, 0.398); // Scene 03: SINGLE Black Hole
      const e4 = bellEnvelope(p, 0.42, 0.465, 0.555, 0.6); // Scene 04: New Universe + Asteroids
      const e5 = bellEnvelope(p, 0.565, 0.63, 0.785, 0.84); // Scene 05: Underwater Caustics
      const e6 = smoothstep(0.785, 0.86, p); // Scene 06: Ocean Horizon

      // --- MULTI-LAYER COSMIC STARFIELD & NEBULA ---
      const starOp =
        smoothstep(0.05, 0.13, p) * (1 - smoothstep(0.55, 0.63, p)) +
        smoothstep(0.84, 0.94, p) * 0.72;
      const newUniStarBoost = 1 + smoothstep(0.39, 0.46, p) * (1 - toSea) * 0.38;

      // Scroll-driven forward travel distance + acceleration during portal crossing
      const portalAccel = smoothstep(0.33, 0.46, p);
      const travelDist = p * 22 + portalAccel * 18;
      const lensStrength = bellEnvelope(p, 0.25, 0.34, 0.38, 0.415) * 1.15;

      cosmicUniverse.group.visible = starOp > 0.01;
      if (cosmicUniverse.group.visible) {
        cosmicUniverse.farStars.uniforms.uTime.value = timeSec;
        cosmicUniverse.farStars.uniforms.uOpacity.value = clamp01(starOp);
        cosmicUniverse.farStars.uniforms.uBoost.value = newUniStarBoost;
        cosmicUniverse.farStars.uniforms.uTravelZ.value = travelDist;
        cosmicUniverse.farStars.uniforms.uLensStrength.value = lensStrength * 0.65;

        cosmicUniverse.midStars.uniforms.uTime.value = timeSec;
        cosmicUniverse.midStars.uniforms.uOpacity.value = clamp01(starOp);
        cosmicUniverse.midStars.uniforms.uBoost.value = newUniStarBoost;
        cosmicUniverse.midStars.uniforms.uTravelZ.value = travelDist;
        cosmicUniverse.midStars.uniforms.uLensStrength.value = lensStrength;

        // Near-field velocity-stretched trails during approach, portal crossing, and cosmic tunnel
        const trailOp = bellEnvelope(p, 0.29, 0.36, 0.42, 0.49);
        const speedStretch = 0.12 + bellEnvelope(p, 0.32, 0.38, 0.41, 0.47) * 3.8;
        cosmicUniverse.streakUniforms.uOpacity.value = trailOp * 0.9;
        cosmicUniverse.streakUniforms.uTravelZ.value = travelDist;
        cosmicUniverse.streakUniforms.uStretch.value = speedStretch;

        // Subtle atmospheric nebulae (visible in deep space & richer in new universe)
        const nebulaOp = bellEnvelope(p, 0.14, 0.24, 0.54, 0.61);
        cosmicUniverse.nebulaUniforms.uTime.value = timeSec;
        cosmicUniverse.nebulaUniforms.uOpacity.value = nebulaOp;
        cosmicUniverse.nebulaUniforms.uNewUniverse.value = toNewUni * (1 - toSea);
      }

      // --- SCENE 01: Rocky Landscape ---
      rocky.group.visible = e1 > 0.01;
      if (rocky.group.visible) {
        const s1 = smoothstep(0.0, 0.14, p);
        rocky.terrainMat.opacity = e1;
        rocky.pebbleMat.opacity = e1;
        rocky.shaftMat.uniforms.uOpacity.value = e1 * (1 - smoothstep(0.04, 0.1, p));
        rocky.mistMat.uniforms.uOpacity.value = e1 * (1 - smoothstep(0.04, 0.11, p));
        rocky.mistMat.uniforms.uTime.value = timeSec;
        rocky.valleyKey.intensity = 34 * e1 * (1 - s1 * 0.78);
        rocky.valleyRim.intensity = 0.85 * e1;
        rocky.shardMat.opacity = e1;
        rocky.shard.position.y = -0.55 + Math.sin(timeSec * 1.4) * 0.12 + s1 * 0.8;
        rocky.shard.rotation.y = timeSec * 0.8;
        rocky.group.position.y = -s1 * 3.8;
        rocky.group.position.z = s1 * 9.5;
      }

      // --- SCENE 02: Ringed Planet & Astronaut (cleanly exits at p = 0.235) ---
      spacePlanet.group.visible = e2 > 0.01;
      if (spacePlanet.group.visible) {
        const s2 = smoothstep(0.115, 0.235, p);
        spacePlanet.planetMat.uniforms.uOpacity.value = e2;
        spacePlanet.ringMat.uniforms.uOpacity.value = e2;

        const planetBaseX = isMobile ? 1.65 : 3.4;
        spacePlanet.planetGroup.position.set(
          planetBaseX + s2 * (isMobile ? 1.5 : 2.6) + pointerSmooth.x * 0.25,
          -0.35 + s2 * 0.45 + pointerSmooth.y * 0.18,
          -7.5 + s2 * 4.5
        );
        spacePlanet.planetGroup.rotation.y = s2 * 0.55 + timeSec * 0.04;
        spacePlanet.planetGroup.scale.setScalar((isMobile ? 0.68 : 0.86) + s2 * 0.3);

        spacePlanet.astro.group.visible = e2 > 0.04;
        spacePlanet.astro.materials.forEach((m) => {
          m.opacity = e2;
          m.transparent = e2 < 0.99;
        });
        spacePlanet.astro.group.position.set(
          (isMobile ? 0.75 : 1.45) - s2 * (isMobile ? 0.45 : 0.9),
          0.35 + Math.sin(timeSec * 0.9) * 0.12,
          -4.8 + s2 * 2.1
        );
        spacePlanet.astro.group.rotation.y = -0.5 + s2 * 0.7;
      }

      // --- SCENE 03: SINGLE BLACK HOLE APPROACH & PORTAL CROSSING ---
      blackHole.group.visible = e3 > 0.01;
      if (blackHole.group.visible) {
        const s3 = smoothstep(0.238, 0.398, p);
        // Smooth physical approach keeping photon sphere strictly outside core silhouette
        const bhZ = -11.8 + s3 * 9.8;
        const bhScale = (isMobile ? 0.7 : 0.9) + Math.pow(s3, 1.35) * 1.15;

        blackHole.bhPivot.position.set(pointerSmooth.x * 0.16, 0.05 + pointerSmooth.y * 0.12, bhZ);
        blackHole.bhPivot.scale.setScalar(bhScale);

        // Billboard photon/lensing shell always faces camera cleanly
        blackHole.horizonBill.quaternion.copy(camera.quaternion);

        blackHole.coreMat.opacity = e3;
        blackHole.coreMat.depthWrite = e3 > 0.65;
        blackHole.horizonMat.uniforms.uTime.value = timeSec;
        blackHole.horizonMat.uniforms.uOpacity.value = e3;
        blackHole.diskInner.mat.uniforms.uTime.value = timeSec;
        blackHole.diskInner.mat.uniforms.uOpacity.value = e3;
        blackHole.diskOuter.mat.uniforms.uTime.value = timeSec;
        blackHole.diskOuter.mat.uniforms.uOpacity.value = e3 * 0.88;

        // Subtle perspective tilt evolution as camera approaches accretion plane
        blackHole.diskInner.mesh.rotation.x = Math.PI * 0.43 - s3 * 0.14;
        blackHole.diskOuter.mesh.rotation.x = Math.PI * 0.445 - s3 * 0.14;
      }

      // --- SCENE 04: New Cosmic Universe — Floating Asteroids & Astronaut ---
      asteroids.group.visible = e4 > 0.01;
      if (asteroids.group.visible) {
        const s4 = smoothstep(0.42, 0.59, p);
        asteroids.rockMat.opacity = e4;
        asteroids.rockRim.intensity = 2.4 * e4;
        asteroids.rocks.forEach((rock) => {
          const [bx, by, bz] = rock.userData.basePos;
          const ph = rock.userData.phase;
          rock.position.set(
            bx - (s4 - 0.3) * 2.4 + pointerSmooth.x * 0.25,
            by + Math.sin(timeSec * 0.5 + ph) * 0.2,
            bz + s4 * 3.8
          );
          rock.rotation.x = timeSec * 0.18 + ph;
          rock.rotation.y = timeSec * 0.22 + s4 * 1.5;
        });

        asteroids.astro.materials.forEach((m) => {
          m.opacity = e4;
          m.transparent = e4 < 0.99;
        });
        asteroids.astro.group.position.set(
          (isMobile ? 1.1 : 1.9) - s4 * (isMobile ? 1.6 : 2.6),
          -0.35 + Math.sin(timeSec * 0.8) * 0.15,
          -3.6 + s4 * 1.5
        );
        asteroids.astro.group.rotation.z = 0.15 - s4 * 0.35;
      }

      // --- SCENE 05: Deep Blue Underwater World ---
      underwater.group.visible = e5 > 0.01;
      if (underwater.group.visible) {
        underwater.floorMat.uniforms.uTime.value = timeSec;
        underwater.floorMat.uniforms.uOpacity.value = e5;
        underwater.rayMat.uniforms.uTime.value = timeSec;
        underwater.rayMat.uniforms.uOpacity.value = e5;
        underwater.bMat.opacity = e5 * 0.55;
        underwater.bubbles.position.y = ((timeSec * 0.25) % 2) - 1;
      }

      // --- SCENE 06: Final Dusk Ocean Horizon & Standing Astronaut ---
      horizon.group.visible = e6 > 0.01;
      if (horizon.group.visible) {
        const s6 = smoothstep(0.79, 1.0, p);
        const exitSoften = 1 - smoothstep(0.94, 1.0, p) * 0.55;
        horizon.skyMat.uniforms.uOpacity.value = e6 * (0.45 + 0.55 * exitSoften);
        horizon.mtnMat.opacity = e6 * 0.95 * exitSoften;
        horizon.waterMat.uniforms.uTime.value = timeSec;
        horizon.waterMat.uniforms.uOpacity.value = e6 * exitSoften;
        horizon.horizonLight.intensity = 1.8 * e6 * exitSoften;
        horizon.astro.materials.forEach((m) => {
          m.opacity = e6;
          m.transparent = e6 < 0.99;
        });
        const finaleAstroX = isMobile ? 0.85 : 2.35;
        horizon.astro.group.scale.setScalar(isMobile ? 0.62 : 0.82);
        horizon.astro.group.position.set(
          finaleAstroX - (1 - s6) * 0.2,
          isMobile ? -1.32 : -1.22,
          0.35
        );
      }

      // 3. Continuous scroll-driven Camera Choreography + dynamic FOV during portal crossing
      const fovBoost = bellEnvelope(p, 0.31, 0.385, 0.405, 0.465) * 11.0;
      const targetFov = 46 + fovBoost;
      if (Math.abs(camera.fov - targetFov) > 0.02) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }

      const camX = pointerSmooth.x * (isMobile ? 0.08 : 0.26);
      const camY =
        0.15 -
        smoothstep(0.0, 0.14, p) * 0.18 +
        smoothstep(0.56, 0.65, p) * 0.15 +
        pointerSmooth.y * (isMobile ? 0.06 : 0.16);
      const camZ =
        5.2 -
        smoothstep(0.0, 0.14, p) * 0.55 -
        bellEnvelope(p, 0.28, 0.38, 0.41, 0.47) * 0.85 +
        smoothstep(0.79, 0.9, p) * 0.45;

      camera.position.set(camX, camY, camZ);
      lookAtVec.set(pointerSmooth.x * 0.14, -0.04 + pointerSmooth.y * 0.09, -8.5);
      camera.lookAt(lookAtVec);

      renderer.render(scene, camera);
    };

    const tick = (now) => {
      if (!isInViewport || !isTabVisible || prefersReducedMotion) {
        rafId = null;
        return;
      }
      const delta = Math.min((now - lastNow) * 0.001, 0.1);
      lastNow = now;
      elapsed += delta;
      renderScene(elapsed);
      rafId = window.requestAnimationFrame(tick);
    };

    function startLoop() {
      if (prefersReducedMotion) {
        renderScene(0.5);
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
      { threshold: 0.01 }
    );
    observer.observe(container);

    const handleVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible && isInViewport) startLoop();
      else stopLoop();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    startLoop();
    if (renderTriggerRef) {
      renderTriggerRef.current = () => {
        if (prefersReducedMotion || Math.abs((progressRef.current || 0) - smoothProgress) > 0.25) {
          renderScene(elapsed || 0.5);
        }
      };
    }

    return () => {
      if (renderTriggerRef) renderTriggerRef.current = null;
      stopLoop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', handleContextLost);

      cosmicUniverse.dispose();
      rocky.dispose();
      spacePlanet.dispose();
      blackHole.dispose();
      asteroids.dispose();
      underwater.dispose();
      horizon.dispose();
      ambient.dispose();
      renderer.dispose();
    };
  }, [prefersReducedMotion, progressRef, portalOverlayRef]);

  return (
    <div ref={containerRef} className="cinematic-canvas-wrap" aria-hidden="true">
      <canvas ref={canvasRef} className="cinematic-canvas" />
    </div>
  );
}
