import * as THREE from 'three';

/**
 * Deterministic seeded PRNG (Mulberry32) so cosmic starfields and nebulae
 * remain stable without clustering or random popping across renders.
 */
function createSeededRandom(seed = 42197) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Reusable stylized procedural 3D astronaut figure.
 */
export function createAstronaut(scale = 1) {
  const group = new THREE.Group();
  const disposables = [];

  const suitMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee9,
    roughness: 0.45,
    metalness: 0.18,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x3b4252,
    roughness: 0.6,
    metalness: 0.35,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x0d213d,
    emissive: 0x286dca,
    emissiveIntensity: 0.42,
    roughness: 0.12,
    metalness: 0.85,
  });
  disposables.push(suitMat, trimMat, visorMat);

  const torsoGeo = new THREE.CapsuleGeometry(0.18, 0.28, 6, 12);
  const torso = new THREE.Mesh(torsoGeo, suitMat);
  group.add(torso);
  disposables.push(torsoGeo);

  const packGeo = new THREE.BoxGeometry(0.26, 0.34, 0.16);
  const pack = new THREE.Mesh(packGeo, trimMat);
  pack.position.set(0, 0.04, -0.17);
  group.add(pack);
  disposables.push(packGeo);

  const helmetGeo = new THREE.SphereGeometry(0.18, 16, 16);
  const helmet = new THREE.Mesh(helmetGeo, suitMat);
  helmet.position.set(0, 0.36, 0.01);
  group.add(helmet);
  disposables.push(helmetGeo);

  const visorGeo = new THREE.SphereGeometry(
    0.145,
    14,
    14,
    -Math.PI * 0.42,
    Math.PI * 0.84,
    Math.PI * 0.2,
    Math.PI * 0.6
  );
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 0.36, 0.065);
  group.add(visor);
  disposables.push(visorGeo);

  const limbGeo = new THREE.CapsuleGeometry(0.065, 0.22, 4, 8);
  disposables.push(limbGeo);

  const armL = new THREE.Mesh(limbGeo, suitMat);
  armL.position.set(-0.26, 0.08, 0.03);
  armL.rotation.set(-0.2, 0, 0.42);
  group.add(armL);

  const armR = new THREE.Mesh(limbGeo, suitMat);
  armR.position.set(0.26, 0.08, 0.03);
  armR.rotation.set(-0.2, 0, -0.42);
  group.add(armR);

  const legL = new THREE.Mesh(limbGeo, suitMat);
  legL.position.set(-0.1, -0.34, 0);
  legL.rotation.z = 0.08;
  group.add(legL);

  const legR = new THREE.Mesh(limbGeo, suitMat);
  legR.position.set(0.1, -0.34, 0);
  legR.rotation.z = -0.08;
  group.add(legR);

  group.scale.setScalar(scale);

  return {
    group,
    materials: [suitMat, trimMat, visorMat],
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * MULTI-LAYER DEEP COSMIC STARFIELD + SUBTLE VOLUMETRIC NEBULAE
 * - Near, Mid, and Far depth layers with deterministic seeded distribution
 * - Physically motivated velocity stretching during camera acceleration / portal crossing
 * - Subtle gravitational lensing warp around the central black hole
 */
export function buildDeepCosmicUniverse(isMobile, isTablet) {
  const group = new THREE.Group();
  const disposables = [];
  const rand = createSeededRandom(20261203);
  const pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.6);

  const farCount = isMobile ? 850 : isTablet ? 1450 : 2300;
  const midCount = isMobile ? 380 : isTablet ? 640 : 980;
  const nearCount = isMobile ? 110 : isTablet ? 180 : 280;

  function createStarLayer(count, zMin, zMax, spreadX, spreadY, sizeMin, sizeMax, layerParallax) {
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const brightness = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    // Astronomical star color palette: Starlight white, Ice cyan, Electric blue, rare Soft violet
    const cWhite = new THREE.Color(0xeaf7ff);
    const cCyan = new THREE.Color(0x68dfff);
    const cBlue = new THREE.Color(0x7aaeff);
    const cViolet = new THREE.Color(0x8c7bff);
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;
      // Cylindrical + spherical 3D distribution avoiding center camera tunnel dead-zone
      const r = 1.6 + Math.pow(rand(), 0.72) * spreadX;
      const theta = rand() * Math.PI * 2;
      positions[i3] = Math.cos(theta) * r;
      positions[i3 + 1] = Math.sin(theta) * r * (spreadY / spreadX);
      positions[i3 + 2] = zMin + rand() * (zMax - zMin);

      scales[i] = sizeMin + Math.pow(rand(), 2.2) * (sizeMax - sizeMin);
      brightness[i] = 0.52 + Math.pow(rand(), 1.2) * 0.48;

      const pick = rand();
      if (pick < 0.56) tmp.copy(cWhite);
      else if (pick < 0.8) tmp.copy(cBlue);
      else if (pick < 0.94) tmp.copy(cCyan);
      else tmp.copy(cViolet);

      colors[i3] = tmp.r;
      colors[i3 + 1] = tmp.g;
      colors[i3 + 2] = tmp.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aBrightness', new THREE.BufferAttribute(brightness, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    const uniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uBoost: { value: 1 },
      uPixelRatio: { value: pixelRatio },
      uTravelZ: { value: 0 },
      uParallax: { value: layerParallax },
      uLensStrength: { value: 0 },
      uDepthSpan: { value: Math.abs(zMax - zMin) },
      uZMin: { value: zMin },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uTravelZ;
        uniform float uParallax;
        uniform float uLensStrength;
        uniform float uDepthSpan;
        uniform float uZMin;

        attribute float aScale;
        attribute float aBrightness;
        attribute vec3 aColor;

        varying float vAlpha;
        varying vec3 vColor;

        void main() {
          vec3 p = position;

          // Continuous wrapping travel along +Z toward camera as visitor progresses
          float zOffset = mod((p.z - uZMin) + uTravelZ * uParallax, uDepthSpan);
          p.z = uZMin + zOffset;

          // Subtle gravitational lensing deflection around central black hole
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float radial = length(mv.xy);
          if (uLensStrength > 0.001 && mv.z < -1.0 && radial > 0.05) {
            float bend = (uLensStrength * 0.95) / (radial * radial + 0.65);
            mv.xy += normalize(mv.xy) * min(bend, 1.45);
          }

          gl_Position = projectionMatrix * mv;
          float distScale = 18.0 / max(-mv.z, 1.5);
          gl_PointSize = clamp(aScale * distScale * uPixelRatio, 1.35, 6.2);

          // Gentle natural scintillation without flickering
          float twinkle = 0.88 + 0.12 * sin(uTime * 0.85 + position.x * 1.7 + position.y * 2.1);
          vAlpha = aBrightness * twinkle;
          vColor = aColor;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        uniform float uBoost;
        varying float vAlpha;
        varying vec3 vColor;

        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;

          // Sharp distant point core + tight natural falloff (crisp multi-layer visibility without blobs)
          float core = exp(-d * 6.8);
          float halo = smoothstep(0.48, 0.0, d) * 0.45;
          float intensity = clamp((core + halo) * vAlpha * uBoost * uOpacity, 0.0, 1.0);

          gl_FragColor = vec4(vColor * (1.05 + core * 0.65), intensity);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geo, mat);
    group.add(points);
    disposables.push(geo, mat);
    return { points, uniforms };
  }

  const farStars = createStarLayer(farCount, -72, -16, 46, 28, 0.85, 2.1, 0.18);
  const midStars = createStarLayer(midCount, -32, -4, 24, 15, 1.15, 2.75, 0.55);

  // Near-field velocity-stretched star trails during Portal Crossing & Cosmic Tunnel
  const streakPos = new Float32Array(nearCount * 6);
  const streakColors = new Float32Array(nearCount * 6);
  const streakSpeeds = new Float32Array(nearCount * 2);
  const cIce = new THREE.Color(0x68dfff);
  const cStar = new THREE.Color(0xeaf7ff);
  const cMix = new THREE.Color();

  for (let i = 0; i < nearCount; i += 1) {
    const r = 1.2 + Math.pow(rand(), 0.78) * 10.5;
    const ang = rand() * Math.PI * 2;
    const x = Math.cos(ang) * r;
    const y = Math.sin(ang) * r * 0.68;
    const z = -22 + rand() * 26;
    const speed = 0.7 + rand() * 0.9;

    cMix.copy(cStar).lerp(cIce, rand() * 0.75);

    const i6 = i * 6;
    streakPos[i6] = x;
    streakPos[i6 + 1] = y;
    streakPos[i6 + 2] = z;
    streakPos[i6 + 3] = x;
    streakPos[i6 + 4] = y;
    streakPos[i6 + 5] = z;

    streakColors[i6] = cMix.r;
    streakColors[i6 + 1] = cMix.g;
    streakColors[i6 + 2] = cMix.b;
    streakColors[i6 + 3] = cMix.r * 0.25;
    streakColors[i6 + 4] = cMix.g * 0.4;
    streakColors[i6 + 5] = cMix.b * 0.7;

    streakSpeeds[i * 2] = 0; // head vertex
    streakSpeeds[i * 2 + 1] = speed; // tail vertex stretches backward along -Z
  }

  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
  streakGeo.setAttribute('aColor', new THREE.BufferAttribute(streakColors, 3));
  streakGeo.setAttribute('aTail', new THREE.BufferAttribute(streakSpeeds, 1));

  const streakUniforms = {
    uOpacity: { value: 0 },
    uTravelZ: { value: 0 },
    uStretch: { value: 0.08 },
  };

  const streakMat = new THREE.ShaderMaterial({
    uniforms: streakUniforms,
    vertexShader: /* glsl */ `
      uniform float uTravelZ;
      uniform float uStretch;
      attribute vec3 aColor;
      attribute float aTail;
      varying vec3 vColor;

      void main() {
        vec3 p = position;
        // Seamless looping depth travel along +Z
        p.z = -24.0 + mod((p.z + 24.0) + uTravelZ * 1.45, 28.0);
        // Physical streak length proportional to camera velocity (uStretch)
        p.z -= aTail * uStretch;

        vColor = aColor;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      void main() {
        gl_FragColor = vec4(vColor, clamp(uOpacity, 0.0, 0.92));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const nearStreaks = new THREE.LineSegments(streakGeo, streakMat);
  group.add(nearStreaks);
  disposables.push(streakGeo, streakMat);

  // Subtle layered procedural Nebula clouds (distant deep blue & soft violet atmosphere)
  const nebulaGeo = new THREE.PlaneGeometry(36, 20);
  const nebulaUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
    uNewUniverse: { value: 0 },
  };
  const nebulaMat = new THREE.ShaderMaterial({
    uniforms: nebulaUniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uNewUniverse;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 centered = vUv - 0.5;
        // Fade completely to 0 before reaching any edge of the quad (radius <= 0.47)
        float vignette = smoothstep(0.47, 0.08, length(centered));

        float n1 = fbm(vUv * 3.2 + vec2(uTime * 0.015, -uTime * 0.01));
        float n2 = fbm(vUv * 5.4 - vec2(uTime * 0.02, 0.0) + n1 * 0.6);

        vec3 deepBlue = vec3(0.06, 0.17, 0.34);
        vec3 cyanGlow = vec3(0.18, 0.52, 0.78);
        vec3 softViolet = vec3(0.36, 0.28, 0.68);

        vec3 col = mix(deepBlue, cyanGlow, smoothstep(0.38, 0.85, n1));
        col = mix(col, softViolet, smoothstep(0.48, 0.88, n2) * (0.45 + uNewUniverse * 0.45));

        float density = smoothstep(0.32, 0.82, n1 * 0.65 + n2 * 0.35);
        float alpha = density * vignette * uOpacity * (0.26 + uNewUniverse * 0.18);

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const nebula1 = new THREE.Mesh(nebulaGeo, nebulaMat);
  nebula1.position.set(-4.5, 1.8, -28);
  const nebula2 = new THREE.Mesh(nebulaGeo, nebulaMat);
  nebula2.position.set(5.2, -1.6, -34);
  nebula2.rotation.z = 0.45;
  group.add(nebula1, nebula2);
  disposables.push(nebulaGeo, nebulaMat);

  return {
    group,
    farStars,
    midStars,
    streakUniforms,
    nebulaUniforms,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * SCENE 01: Mysterious Rocky Canyon Landscape + Central Volumetric Light & Mist Vortex
 */
export function buildRockyLandscape(isMobile) {
  const group = new THREE.Group();
  const disposables = [];
  const rand = createSeededRandom(1103);

  const segs = isMobile ? 54 : 96;
  const terrainGeo = new THREE.PlaneGeometry(46, 56, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i += 1) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);

    const valleyNorm = Math.max(0, (Math.abs(x) - 3.6) / 14.0);
    const cliffBase = Math.pow(valleyNorm, 1.55) * 14.5;
    const ridge1 = Math.sin(x * 0.65 + z * 0.28) * Math.cos(z * 0.35 - x * 0.22);
    const ridge2 = Math.abs(Math.sin(x * 1.45 - z * 0.55)) * 1.45;
    const floorRipple = Math.sin(x * 1.8) * Math.cos(z * 1.6) * 0.14;

    const y = cliffBase * (0.78 + 0.35 * ridge1) + valleyNorm * ridge2 + floorRipple - 2.35;
    posAttr.setY(i, y);
  }
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0x202530,
    roughness: 0.92,
    metalness: 0.08,
    transparent: true,
    opacity: 1,
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.position.set(0, 0, -14);
  group.add(terrain);
  disposables.push(terrainGeo, terrainMat);

  const rockCount = isMobile ? 45 : 95;
  const pebbleGeo = new THREE.DodecahedronGeometry(0.18, 0);
  const pebbleMat = new THREE.MeshStandardMaterial({
    color: 0x181c23,
    roughness: 0.88,
    metalness: 0.12,
    transparent: true,
    opacity: 1,
  });
  const pebbles = new THREE.InstancedMesh(pebbleGeo, pebbleMat, rockCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < rockCount; i += 1) {
    const rx = (rand() - 0.5) * 11;
    const rz = -2 - rand() * 20;
    const sc = 0.35 + rand() * 1.4;
    dummy.position.set(rx, -2.18 + sc * 0.08, rz);
    dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    dummy.scale.set(sc * 1.2, sc * 0.65, sc);
    dummy.updateMatrix();
    pebbles.setMatrixAt(i, dummy.matrix);
  }
  group.add(pebbles);
  disposables.push(pebbleGeo, pebbleMat);

  // Volumetric vertical light shaft
  const shaftGeo = new THREE.ConeGeometry(4.2, 16, 32, 1, true);
  const shaftMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      void main() {
        float edge = pow(abs(vNormalView.z), 1.6);
        float verticalFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.2, vUv.y);
        float alpha = edge * verticalFade * 0.22 * uOpacity;
        gl_FragColor = vec4(0.84, 0.91, 1.0, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  shaft.position.set(0, 4.4, -13);
  group.add(shaft);
  disposables.push(shaftGeo, shaftMat);

  // Swirling mist particles
  const mistCount = isMobile ? 200 : 460;
  const mistPos = new Float32Array(mistCount * 3);
  const mistPhase = new Float32Array(mistCount);
  const mistScale = new Float32Array(mistCount);
  for (let i = 0; i < mistCount; i += 1) {
    const i3 = i * 3;
    const r = Math.pow(rand(), 0.7) * 2.4;
    const ang = rand() * Math.PI * 2;
    const y = (rand() - 0.3) * 5.2;
    mistPos[i3] = Math.cos(ang) * r;
    mistPos[i3 + 1] = y + 1.8;
    mistPos[i3 + 2] = -12.5 + Math.sin(ang) * r;
    mistPhase[i] = rand() * Math.PI * 2;
    mistScale[i] = 0.6 + rand() * 1.8;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  mistGeo.setAttribute('aPhase', new THREE.BufferAttribute(mistPhase, 1));
  mistGeo.setAttribute('aScale', new THREE.BufferAttribute(mistScale, 1));
  const mistMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPixelRatio;
      attribute float aPhase;
      attribute float aScale;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float angle = uTime * 0.42 + aPhase;
        float swirl = 0.32 * sin(p.y * 0.8 + uTime * 0.55);
        p.x += cos(angle) * swirl;
        p.z += sin(angle) * swirl;
        p.y += sin(uTime * 0.4 + aPhase) * 0.18;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((36.0 * aScale * uPixelRatio) / max(-mv.z, 1.0), 2.0, 24.0);
        vAlpha = 0.25 + 0.28 * sin(uTime + aPhase);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(0.86, 0.92, 0.99, soft * vAlpha * uOpacity * 0.52);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mistPoints = new THREE.Points(mistGeo, mistMat);
  group.add(mistPoints);
  disposables.push(mistGeo, mistMat);

  // Small floating crystal shard
  const shardGeo = new THREE.OctahedronGeometry(0.24, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0x286dca,
    emissive: 0x68dfff,
    emissiveIntensity: 0.95,
    roughness: 0.22,
    metalness: 0.65,
    transparent: true,
    opacity: 1,
  });
  const shard = new THREE.Mesh(shardGeo, shardMat);
  shard.position.set(0.35, -0.55, -7.8);
  shard.scale.set(0.65, 1.35, 0.55);
  group.add(shard);
  disposables.push(shardGeo, shardMat);

  const valleyKey = new THREE.PointLight(0xdce8ff, 34, 36, 1.5);
  valleyKey.position.set(0, 4.8, -11.5);
  const valleyRim = new THREE.DirectionalLight(0x8aa4cc, 0.85);
  valleyRim.position.set(0, 7, -18);
  group.add(valleyKey, valleyRim);
  disposables.push(valleyKey, valleyRim);

  return {
    group,
    terrainMat,
    pebbleMat,
    shaftMat,
    mistMat,
    shard,
    shardMat,
    valleyKey,
    valleyRim,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * SCENE 02: Ringed Planet on Right + Floating Astronaut (cleanly exits before Black Hole)
 */
export function buildSpacePlanet(isMobile) {
  const group = new THREE.Group();
  const disposables = [];

  const planetGroup = new THREE.Group();
  planetGroup.position.set(3.2, -0.35, -7.2);
  group.add(planetGroup);

  const planetGeo = new THREE.SphereGeometry(2.55, isMobile ? 32 : 56, isMobile ? 32 : 56);
  const planetMat = new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vec3 n = normalize(vNormalWorld);
        vec3 v = normalize(vViewDir);
        vec3 lightDir = normalize(vec3(-0.78, 0.52, 0.35));

        float lit = smoothstep(-0.14, 0.58, dot(n, lightDir));
        float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        float bands = 0.5 + 0.5 * sin(vLocalPos.y * 5.2 + sin(vLocalPos.x * 2.0) * 0.6);

        vec3 darkSide = vec3(0.015, 0.03, 0.06);
        vec3 iceBlue = vec3(0.28, 0.62, 0.92);
        vec3 brightLimb = vec3(0.86, 0.95, 1.0);

        vec3 col = mix(darkSide, iceBlue * (0.48 + 0.3 * bands), lit * 0.85);
        col += brightLimb * fresnel * (0.3 + 0.95 * lit);
        col += vec3(0.18, 0.45, 0.85) * fresnel * 0.4;

        gl_FragColor = vec4(col, uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const planetMesh = new THREE.Mesh(planetGeo, planetMat);
  planetGroup.add(planetMesh);
  disposables.push(planetGeo, planetMat);

  const ringGeo = new THREE.RingGeometry(3.15, 4.75, 96);
  const ringMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vPos;
      void main() {
        float r = length(vPos.xy);
        float t = clamp((r - 3.15) / (4.75 - 3.15), 0.0, 1.0);
        float edgeFade = smoothstep(0.0, 0.12, t) * smoothstep(1.0, 0.65, t);
        float bands = 0.45 + 0.55 * sin(t * 28.0) * cos(t * 11.0);
        vec3 ringCol = mix(vec3(0.45, 0.68, 0.95), vec3(0.85, 0.93, 1.0), bands);
        gl_FragColor = vec4(ringCol, edgeFade * (0.28 + 0.34 * bands) * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.set(Math.PI * 0.43, -0.35, 0.18);
  planetGroup.add(ringMesh);
  disposables.push(ringGeo, ringMat);

  const astro = createAstronaut(0.48);
  astro.group.position.set(1.25, 0.5, -4.6);
  astro.group.rotation.set(0.3, -0.5, -0.25);
  group.add(astro.group);

  return {
    group,
    planetGroup,
    planetMat,
    ringMat,
    astro,
    dispose() {
      astro.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * SCENE 03: SINGLE PHOTOREALISTIC BLACK HOLE SYSTEM
 * - One unified event horizon + seamless gravitational-lensing photon shell
 * - Multi-layered 3D accretion disk (inner hot plasma, mid turbulent disk, lensed arch)
 * - Doppler beaming (natural brightness asymmetry) & subtle curved light bending
 */
export function buildBlackHoleSystem(isMobile) {
  const group = new THREE.Group();
  const disposables = [];

  const bhPivot = new THREE.Group();
  bhPivot.position.set(0, 0.05, -10.5);
  group.add(bhPivot);

  // 1a. Single Event Horizon Core Sphere (occludes far half of 3D accretion disks naturally;
  // radius 1.01 sits strictly inside the photon sphere perspective silhouette at all camera distances)
  const coreGeo = new THREE.SphereGeometry(1.01, isMobile ? 36 : 56, isMobile ? 36 : 56);
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0x010205,
    transparent: true,
    opacity: 0,
    depthWrite: true,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.renderOrder = 1;
  bhPivot.add(coreMesh);
  disposables.push(coreGeo, coreMat);

  // 1b. Seamless Gravitational-Lensing & Photon Sphere Halo (additive, never clips disk depth)
  const horizonQuadGeo = new THREE.PlaneGeometry(7.2, 7.2);
  const horizonMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float angle = atan(p.y, p.x);

        // Matches outer horizon rim (1.09 / 3.6 ~= 0.303) just outside the 1.01 core sphere
        float shadowRadius = 0.303;
        float outsideMask = smoothstep(shadowRadius - 0.025, shadowRadius + 0.008, r);

        // Razor-thin photon sphere right outside event horizon with subtle relativistic plasma shimmer
        float shimmer = 0.92 + 0.08 * sin(angle * 3.0 - uTime * 1.45);
        float photonDist = abs(r - (shadowRadius + 0.014));
        float photonRing = exp(-photonDist * 72.0) * shimmer;

        // Subtle curved gravitational-lensing upper & lower light arches
        float archDist = abs(r - (shadowRadius + 0.088));
        float verticalBias = pow(abs(sin(angle)), 1.7);
        float lensedArch = exp(-archDist * 15.0) * (0.35 + 0.65 * verticalBias);

        // Restrained outer atmospheric light refraction falloff
        float outerHaze = exp(-max(r - shadowRadius, 0.0) * 5.5) * 0.25;

        // Asymmetric Doppler beaming
        float doppler = 0.84 + 0.28 * cos(angle + 2.7);

        vec3 starWhite = vec3(0.92, 0.97, 1.0);
        vec3 iceCyan = vec3(0.41, 0.87, 1.0);
        vec3 electricBlue = vec3(0.16, 0.43, 0.79);

        vec3 lightCol = mix(electricBlue, iceCyan, clamp(lensedArch * 1.4, 0.0, 1.0));
        lightCol = mix(lightCol, starWhite, clamp(photonRing * 1.15, 0.0, 1.0)) * doppler;

        float alpha = (photonRing * 0.92 + lensedArch * 0.54 + outerHaze) * outsideMask * uOpacity;
        alpha *= smoothstep(1.0, 0.68, r);

        gl_FragColor = vec4(lightCol, clamp(alpha, 0.0, 0.95));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const horizonBill = new THREE.Mesh(horizonQuadGeo, horizonMat);
  horizonBill.renderOrder = 2;
  bhPivot.add(horizonBill);
  disposables.push(horizonQuadGeo, horizonMat);

  // 2. Layered 3D Accretion Disk (Inner Hot Plasma + Mid Turbulent Disk)
  function createAccretionLayer(innerR, outerR, tiltX, tiltZ, speed, isInner) {
    const segs = isMobile ? 72 : 128;
    const geo = new THREE.RingGeometry(innerR, outerR, segs, 10);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uSpeed: { value: speed },
        uInner: { value: innerR },
        uOuter: { value: outerR },
        uIsInner: { value: isInner ? 1.0 : 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vPos;
        void main() {
          vPos = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uOpacity;
        uniform float uSpeed;
        uniform float uInner;
        uniform float uOuter;
        uniform float uIsInner;
        varying vec2 vPos;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          float r = length(vPos);
          float normR = clamp((r - uInner) / max(uOuter - uInner, 0.01), 0.0, 1.0);
          float angle = atan(vPos.y, vPos.x);

          // Multi-frequency continuous Keplerian-style spiral turbulence (no seam at -PI/PI)
          float c1 = cos(angle * 2.0 - uTime * uSpeed + normR * 9.0);
          float s1 = sin(angle * 3.0 - uTime * (uSpeed * 1.35) + normR * 14.0);
          float n = noise(vec2(cos(angle) * 2.5 + normR * 5.0, sin(angle) * 2.5 - uTime * 0.25));
          float turb = clamp(0.48 + 0.28 * c1 + 0.14 * s1 + 0.26 * (n - 0.5), 0.0, 1.0);

          // Gentle relativistic Doppler beaming (visible disk continuously around both sides)
          float doppler = 0.84 + 0.22 * cos(angle + 2.35);

          float innerEdge = smoothstep(0.0, 0.07, normR);
          float radialFalloff = exp(-normR * (uIsInner > 0.5 ? 3.4 : 2.1)) * smoothstep(1.0, 0.16, normR);

          vec3 cosmicBlue = vec3(0.08, 0.22, 0.48);
          vec3 electricBlue = vec3(0.22, 0.54, 0.92);
          vec3 iceCyan = vec3(0.48, 0.9, 1.0);
          vec3 hotWhite = vec3(0.94, 0.98, 1.0);

          vec3 col = mix(cosmicBlue, electricBlue, turb);
          col = mix(col, iceCyan, exp(-normR * 2.4) * (0.4 + 0.6 * turb));
          col = mix(col, hotWhite, exp(-normR * 6.5) * uIsInner);

          float alpha = innerEdge * radialFalloff * (0.45 + 0.55 * turb) * uOpacity;
          gl_FragColor = vec4(col * doppler, clamp(alpha, 0.0, 0.92));
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.set(tiltX, 0.08, tiltZ);
    bhPivot.add(mesh);
    disposables.push(geo, mat);
    return { mesh, mat };
  }

  const diskInner = createAccretionLayer(1.14, 3.35, Math.PI * 0.43, -0.14, 0.95, true);
  const diskOuter = createAccretionLayer(1.35, 4.95, Math.PI * 0.445, -0.12, 0.52, false);
  diskInner.mesh.renderOrder = 3;
  diskOuter.mesh.renderOrder = 3;

  return {
    group,
    bhPivot,
    coreMesh,
    coreMat,
    horizonBill,
    horizonMat,
    diskInner,
    diskOuter,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * SCENE 04/07: Floating Irregular Rock Fragments & Travelling Astronaut in the New Universe
 */
export function buildAsteroidField(isMobile) {
  const group = new THREE.Group();
  const disposables = [];

  const rockGeo = new THREE.IcosahedronGeometry(0.65, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x16243a,
    emissive: 0x102b50,
    emissiveIntensity: 0.45,
    roughness: 0.46,
    metalness: 0.42,
    flatShading: true,
    transparent: true,
    opacity: 0,
  });
  disposables.push(rockGeo, rockMat);

  const specs = isMobile
    ? [
        { pos: [1.35, 0.6, -3.5], scale: [1.1, 0.85, 1.0] },
        { pos: [-1.45, -0.7, -5.2], scale: [0.9, 1.05, 0.8] },
        { pos: [1.8, -1.1, -6.4], scale: [1.35, 1.0, 1.2] },
      ]
    : [
        { pos: [2.2, 0.65, -3.2], scale: [1.45, 1.0, 1.25] },
        { pos: [0.5, 1.15, -5.0], scale: [0.85, 0.7, 0.9] },
        { pos: [-2.4, -0.8, -4.6], scale: [1.1, 1.25, 0.95] },
        { pos: [3.4, -1.0, -5.8], scale: [1.7, 1.15, 1.4] },
        { pos: [-1.2, 1.5, -7.2], scale: [0.95, 0.8, 1.1] },
      ];

  const rocks = specs.map((s, idx) => {
    const mesh = new THREE.Mesh(rockGeo, rockMat);
    mesh.position.set(...s.pos);
    mesh.scale.set(...s.scale);
    mesh.userData = { basePos: [...s.pos], phase: idx * 1.7 };
    group.add(mesh);
    return mesh;
  });

  const astro = createAstronaut(0.42);
  astro.group.position.set(1.9, -0.35, -3.6);
  astro.group.rotation.set(0.2, -0.6, 0.15);
  group.add(astro.group);

  const rockRim = new THREE.DirectionalLight(0x68dfff, 0);
  rockRim.position.set(-4, 3, 2);
  group.add(rockRim);
  disposables.push(rockRim);

  return {
    group,
    rocks,
    rockMat,
    astro,
    rockRim,
    dispose() {
      astro.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * SCENE 05: Deep Blue Underwater-Like World (Caustic Seafloor + Volumetric God-Rays)
 */
export function buildUnderwaterEnvironment(isMobile) {
  const group = new THREE.Group();
  const disposables = [];
  const rand = createSeededRandom(5509);

  const floorGeo = new THREE.PlaneGeometry(42, 42, 1, 1);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vWorldXZ;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldXZ = wp.xz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vWorldXZ;

      float causticPattern(vec2 p, float t) {
        float w1 = sin(p.x * 1.4 + t * 0.8 + sin(p.y * 1.1 - t * 0.6));
        float w2 = cos(p.y * 1.5 - t * 0.7 + cos(p.x * 1.2 + t * 0.5));
        float c = abs(w1 + w2);
        return pow(smoothstep(1.3, 0.05, c), 2.4);
      }

      void main() {
        float c1 = causticPattern(vWorldXZ * 0.55, uTime);
        float c2 = causticPattern(vWorldXZ * 0.9 - vec2(1.4, 2.2), -uTime * 0.75);
        float caustic = clamp(c1 * 0.65 + c2 * 0.45, 0.0, 1.0);

        float distFade = smoothstep(20.0, 2.5, length(vWorldXZ - vec2(0.0, -6.0)));
        vec3 deepSea = vec3(0.02, 0.08, 0.16);
        vec3 cyanLight = vec3(0.24, 0.58, 0.82);

        vec3 col = mix(deepSea, cyanLight, caustic * 0.55);
        gl_FragColor = vec4(col, distFade * uOpacity * 0.92);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.set(0, -2.5, -6);
  group.add(floor);
  disposables.push(floorGeo, floorMat);

  const rayGeo = new THREE.PlaneGeometry(3.4, 14);
  const rayMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float beamX = smoothstep(0.0, 0.5, vUv.x) * smoothstep(1.0, 0.5, vUv.x);
        float beamY = smoothstep(0.0, 0.75, vUv.y);
        float shimmer = 0.75 + 0.25 * sin(uTime * 0.9 + vUv.x * 6.0);
        gl_FragColor = vec4(0.41, 0.87, 1.0, beamX * beamY * shimmer * 0.14 * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(rayGeo, rayMat);

  const rayPositions = [
    { x: -3.2, y: 2.2, z: -7.5, rz: -0.22 },
    { x: 1.4, y: 2.5, z: -9.0, rz: -0.18 },
    { x: 4.5, y: 2.0, z: -6.8, rz: -0.26 },
  ];
  rayPositions.forEach((rp) => {
    const ray = new THREE.Mesh(rayGeo, rayMat);
    ray.position.set(rp.x, rp.y, rp.z);
    ray.rotation.z = rp.rz;
    group.add(ray);
  });

  const bubbleCount = isMobile ? 90 : 200;
  const bPos = new Float32Array(bubbleCount * 3);
  for (let i = 0; i < bubbleCount; i += 1) {
    bPos[i * 3] = (rand() - 0.5) * 18;
    bPos[i * 3 + 1] = (rand() - 0.5) * 8;
    bPos[i * 3 + 2] = -2 - rand() * 12;
  }
  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  const bMat = new THREE.PointsMaterial({
    color: 0x68dfff,
    size: 0.06,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const bubbles = new THREE.Points(bGeo, bMat);
  group.add(bubbles);
  disposables.push(bGeo, bMat);

  return {
    group,
    floorMat,
    rayMat,
    bMat,
    bubbles,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * SCENE 06: Final Dusk Ocean Horizon, Distant Mountain Silhouettes,
 * Glowing Sun Reflection & Lone Standing Astronaut
 */
export function buildOceanHorizon() {
  const group = new THREE.Group();
  const disposables = [];

  const skyGeo = new THREE.PlaneGeometry(64, 28);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec3 zenith = vec3(0.02, 0.05, 0.14);
        vec3 midSky = vec3(0.09, 0.16, 0.34);
        vec3 horizon = vec3(0.26, 0.30, 0.54);

        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.45, vUv.y));
        col = mix(col, zenith, smoothstep(0.45, 0.95, vUv.y));

        vec2 sunPos = vec2(0.56, 0.34);
        float d = length((vUv - sunPos) * vec2(2.2, 1.0));
        float orb = smoothstep(0.048, 0.02, d);
        float halo = exp(-d * 5.8) * 0.42;

        col += vec3(0.88, 0.93, 1.0) * orb + vec3(0.45, 0.55, 0.85) * halo;
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.position.set(0, 5.4, -22);
  group.add(sky);
  disposables.push(skyGeo, skyMat);

  const mtnGeo = new THREE.PlaneGeometry(58, 4.5, 80, 1);
  const mtnPos = mtnGeo.attributes.position;
  for (let i = 0; i < mtnPos.count; i += 1) {
    const x = mtnPos.getX(i);
    const y = mtnPos.getY(i);
    if (y > 0) {
      const peak =
        Math.abs(Math.sin(x * 0.22 + 0.6)) * 1.45 +
        Math.abs(Math.cos(x * 0.52)) * 0.55 +
        Math.sin(x * 1.1) * 0.18;
      mtnPos.setY(i, peak - 0.5);
    }
  }
  const mtnMat = new THREE.MeshBasicMaterial({
    color: 0x101c34,
    transparent: true,
    opacity: 0,
  });
  const mountains = new THREE.Mesh(mtnGeo, mtnMat);
  mountains.position.set(0, -0.8, -19.5);
  group.add(mountains);
  disposables.push(mtnGeo, mtnMat);

  const waterGeo = new THREE.PlaneGeometry(60, 26, 1, 1);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec3 deepWater = vec3(0.025, 0.055, 0.14);
        vec3 farWater = vec3(0.14, 0.22, 0.42);
        vec3 col = mix(deepWater, farWater, smoothstep(0.0, 1.0, vUv.y));

        float r1 = sin(vUv.y * 74.0 + vUv.x * 16.0 - uTime * 1.15);
        float r2 = cos(vUv.y * 118.0 - vUv.x * 23.0 + uTime * 0.85);
        float ripple = 0.5 * r1 + 0.5 * r2;
        float glint = pow(smoothstep(0.28, 0.92, ripple), 1.6);

        float distX = abs(vUv.x - 0.56);
        float beamWidth = mix(0.13, 0.024, vUv.y);
        float reflection = exp(-(distX * distX) / (beamWidth * beamWidth));

        col += vec3(0.86, 0.91, 1.0) * reflection * (0.22 + 0.48 * glint);
        col += vec3(0.24, 0.38, 0.65) * glint * reflection * 0.14;

        float frontFade = smoothstep(0.0, 0.22, vUv.y);
        gl_FragColor = vec4(col, uOpacity * frontFade);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(0, -1.65, -8);
  group.add(water);
  disposables.push(waterGeo, waterMat);

  const astro = createAstronaut(0.82);
  astro.group.position.set(2.35, -1.22, 0.35);
  astro.group.rotation.set(0, -0.45, 0);
  group.add(astro.group);

  const horizonLight = new THREE.DirectionalLight(0xa5b4fc, 0);
  horizonLight.position.set(0.5, 2.5, -10);
  group.add(horizonLight);
  disposables.push(horizonLight);

  return {
    group,
    skyMat,
    mtnMat,
    waterMat,
    astro,
    horizonLight,
    dispose() {
      astro.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
