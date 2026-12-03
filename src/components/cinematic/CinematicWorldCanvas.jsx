import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { bellEnvelope, smoothstep } from './cinematicConfig';
import {
  buildAsteroidField,
  buildEnergyRingAndWarp,
  buildOceanHorizon,
  buildRockyLandscape,
  buildSpacePlanet,
  buildUnderwaterEnvironment,
} from './scenes/worldBuilders';

/**
 * Single continuous Three.js WebGL stage rendering all 6 cinematic worlds
 * driven directly by normalized master scroll progress (progressRef.current).
 */
export default function CinematicWorldCanvas({ progressRef, renderTriggerRef, onWebglFallback }) {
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

    const isMobile = window.innerWidth < 768;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.6);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(container.clientWidth, Math.max(container.clientHeight, 1), false);
    renderer.setClearColor(0x030407, 1);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(0x05070c, 0.028);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      90
    );
    camera.position.set(0, 0.15, 5.2);

    const ambient = new THREE.AmbientLight(0x8fa8cc, 0.65);
    scene.add(ambient);

    const rocky = buildRockyLandscape(isMobile);
    const spacePlanet = buildSpacePlanet(isMobile);
    const energyWarp = buildEnergyRingAndWarp(isMobile);
    const asteroids = buildAsteroidField(isMobile);
    const underwater = buildUnderwaterEnvironment(isMobile);
    const horizon = buildOceanHorizon();

    scene.add(
      rocky.group,
      spacePlanet.group,
      energyWarp.group,
      asteroids.group,
      underwater.group,
      horizon.group
    );

    // Preallocated scratch colors & vectors for zero GC pressure in rAF
    const bgRocky = new THREE.Color(0x0b0d12);
    const bgSpace = new THREE.Color(0x020307);
    const bgSea = new THREE.Color(0x061a32);
    const bgDusk = new THREE.Color(0x09132b);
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
      smoothProgress += (targetP - smoothProgress) * (prefersReducedMotion ? 1 : 0.12);
      const p = smoothProgress;

      pointerSmooth.x += (pointerTarget.x - pointerSmooth.x) * 0.06;
      pointerSmooth.y += (pointerTarget.y - pointerSmooth.y) * 0.06;

      // 1. Background & Fog color transitions across the 6 scenes
      const toSpace = smoothstep(0.08, 0.18, p);
      const toSea = smoothstep(0.56, 0.65, p);
      const toDusk = smoothstep(0.79, 0.87, p);

      currentBg.copy(bgRocky).lerp(bgSpace, toSpace).lerp(bgSea, toSea).lerp(bgDusk, toDusk);
      renderer.setClearColor(currentBg, 1);
      fog.color.copy(currentBg);
      fog.density = 0.032 * (1 - toSpace) + 0.042 * toSea * (1 - toDusk) + 0.012 * toDusk;

      // 2. Scene visibility envelopes
      const e1 = 1 - smoothstep(0.11, 0.17, p); // Rocky landscape
      const e2 = bellEnvelope(p, 0.12, 0.18, 0.24, 0.29); // Ringed planet
      const eStars = bellEnvelope(p, 0.08, 0.15, 0.55, 0.62); // Stars persist across 02-04
      const e3 = bellEnvelope(p, 0.24, 0.29, 0.37, 0.43); // Energy ring / black hole
      const eWarp = bellEnvelope(p, 0.34, 0.38, 0.41, 0.45); // Warp streaks
      const e4 = bellEnvelope(p, 0.41, 0.46, 0.55, 0.60); // Asteroids + reflection astronaut
      const e5 = bellEnvelope(p, 0.56, 0.63, 0.78, 0.84); // Underwater caustics
      const e6 = smoothstep(0.78, 0.86, p); // Final ocean horizon

      // --- SCENE 01: Rocky Landscape ---
      rocky.group.visible = e1 > 0.01;
      if (rocky.group.visible) {
        const s1 = smoothstep(0.0, 0.16, p);
        rocky.terrainMat.opacity = e1;
        rocky.pebbleMat.opacity = e1;
        rocky.shaftMat.uniforms.uOpacity.value = e1 * (1 - smoothstep(0.04, 0.11, p));
        rocky.mistMat.uniforms.uOpacity.value = e1 * (1 - smoothstep(0.04, 0.12, p));
        rocky.mistMat.uniforms.uTime.value = timeSec;
        rocky.valleyKey.intensity = 35 * e1 * (1 - s1 * 0.75);
        rocky.valleyRim.intensity = 0.85 * e1;
        rocky.shardMat.opacity = e1;
        rocky.shard.position.y = -0.55 + Math.sin(timeSec * 1.4) * 0.12 + s1 * 0.8;
        rocky.shard.rotation.y = timeSec * 0.8;
        // Valley sinks below as camera travels forward into space
        rocky.group.position.y = -s1 * 3.8;
        rocky.group.position.z = s1 * 9.5;
      }

      // --- SCENE 02: Ringed Planet & Stars ---
      spacePlanet.group.visible = e2 > 0.01 || eStars > 0.01;
      if (spacePlanet.group.visible) {
        const s2 = smoothstep(0.12, 0.28, p);
        spacePlanet.starMat.uniforms.uOpacity.value = eStars;
        spacePlanet.planetMat.uniforms.uOpacity.value = e2;
        spacePlanet.planetMat.uniforms.uTime.value = timeSec;
        spacePlanet.ringMat.uniforms.uOpacity.value = e2;

        const planetBaseX = isMobile ? 1.65 : 3.4;
        spacePlanet.planetGroup.position.set(
          planetBaseX - s2 * (isMobile ? 0.55 : 1.2) + pointerSmooth.x * 0.25,
          -0.35 + s2 * 0.4 + pointerSmooth.y * 0.18,
          -7.5 + s2 * 4.2
        );
        spacePlanet.planetGroup.rotation.y = s2 * 0.5 + timeSec * 0.04;
        spacePlanet.planetGroup.scale.setScalar((isMobile ? 0.68 : 0.85) + s2 * 0.35);

        spacePlanet.astro.group.visible = e2 > 0.05;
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

      // --- SCENE 03: Blue Energy Ring & Warp ---
      energyWarp.group.visible = e3 > 0.01 || eWarp > 0.01;
      if (energyWarp.group.visible) {
        const s3 = smoothstep(0.25, 0.42, p);
        energyWarp.coreMat.opacity = e3;
        energyWarp.diskMat.uniforms.uTime.value = timeSec;
        energyWarp.diskMat.uniforms.uOpacity.value = e3;
        energyWarp.haloMat.uniforms.uTime.value = timeSec;
        energyWarp.haloMat.uniforms.uOpacity.value = e3;

        const ringZ = -6.2 + s3 * 6.8;
        const ringScale = 0.8 + s3 * 1.65;
        energyWarp.coreMesh.position.z = ringZ;
        energyWarp.diskMesh.position.z = ringZ;
        energyWarp.haloMesh.position.z = ringZ;
        energyWarp.coreMesh.scale.setScalar(ringScale);
        energyWarp.diskMesh.scale.setScalar(ringScale);
        energyWarp.haloMesh.scale.setScalar(ringScale);
        energyWarp.diskMesh.rotation.x = Math.PI * 0.44 - s3 * 0.25;

        energyWarp.streakMat.opacity = eWarp * 0.85;
        energyWarp.streaks.position.z = smoothstep(0.32, 0.45, p) * 14;
        energyWarp.streaks.scale.z = 1 + eWarp * 1.35;
        energyWarp.streaks.rotation.z = timeSec * 0.15;
      }

      // --- SCENE 04: Floating Asteroids & Astronaut ---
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
          1.9 - s4 * 2.6,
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
        horizon.skyMat.uniforms.uOpacity.value = e6;
        horizon.mtnMat.opacity = e6 * 0.95;
        horizon.waterMat.uniforms.uTime.value = timeSec;
        horizon.waterMat.uniforms.uOpacity.value = e6;
        horizon.horizonLight.intensity = 1.8 * e6;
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

      // 3. Continuous scroll-driven Camera Choreography + subtle mouse parallax
      const camX = pointerSmooth.x * (isMobile ? 0.08 : 0.28);
      const camY =
        0.15 -
        smoothstep(0.0, 0.15, p) * 0.2 +
        smoothstep(0.56, 0.65, p) * 0.15 +
        pointerSmooth.y * (isMobile ? 0.06 : 0.18);
      const camZ = 5.2 - smoothstep(0.0, 0.14, p) * 0.6 + smoothstep(0.79, 0.9, p) * 0.4;

      camera.position.set(camX, camY, camZ);
      lookAtVec.set(pointerSmooth.x * 0.15, -0.05 + pointerSmooth.y * 0.1, -8);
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
        if (prefersReducedMotion) renderScene(0.5);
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

      rocky.dispose();
      spacePlanet.dispose();
      energyWarp.dispose();
      asteroids.dispose();
      underwater.dispose();
      horizon.dispose();
      ambient.dispose();
      renderer.dispose();
    };
  }, [prefersReducedMotion, progressRef]);

  return (
    <div ref={containerRef} className="cinematic-canvas-wrap" aria-hidden="true">
      <canvas ref={canvasRef} className="cinematic-canvas" />
    </div>
  );
}
