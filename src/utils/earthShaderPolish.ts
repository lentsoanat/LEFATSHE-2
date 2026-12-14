/**
 * Lazy-loaded original GLSL visual polish effects for desktop / high-tier WebGL2 devices.
 *
 * Contains three subtle, lightweight effects:
 *  1. Atmospheric horizon halo shell around the 3D globe (Rayleigh-inspired Fresnel scatter)
 *  2. Gentle ocean surface specular shimmer (masked strictly to ocean water)
 *  3. Softer deep-space horizon sky dome for Planet Lab
 *
 * Loaded dynamically ONLY when `shouldLoadShaderPolish()` passes. Never imported in
 * 2D mode, mobile/eco tiers, software WebGL, or reduced-motion sessions.
 */
import * as THREE from 'three';
import type { VisualTheme } from '../types/atlas';

const GLOBE_ATMO_VERTEX = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vViewVec;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewVec = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const GLOBE_ATMO_FRAGMENT = /* glsl */ `
  uniform vec3 uZenithColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform float uIntensity;
  uniform float uTime;
  varying vec3 vWorldNormal;
  varying vec3 vViewVec;

  void main() {
    vec3 n = normalize(vWorldNormal);
    vec3 v = normalize(vViewVec);
    // BackSide shell: dot(-n, v) peaks near center and drops toward outer rim
    float ndv = clamp(dot(-n, v), 0.0, 1.0);
    float rim = pow(clamp(1.0 - ndv, 0.0, 1.0), 3.1);
    float outerFade = smoothstep(0.0, 0.34, ndv);
    float sunFactor = clamp(dot(n, normalize(uSunDir)) * 0.5 + 0.5, 0.0, 1.0);
    float pulse = 0.96 + 0.04 * sin(uTime * 0.45);
    vec3 scatterCol = mix(uZenithColor, uHorizonColor, smoothstep(0.2, 0.9, sunFactor));
    float alpha = rim * outerFade * uIntensity * (0.65 + 0.45 * sunFactor) * pulse;
    gl_FragColor = vec4(scatterCol, clamp(alpha, 0.0, 0.72));
  }
`;

const OCEAN_SHIMMER_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewVec;
  varying vec3 vLocalPos;
  void main() {
    vUv = uv;
    vLocalPos = normalize(position);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewVec = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const OCEAN_SHIMMER_FRAGMENT = /* glsl */ `
  uniform sampler2D uWaterMask;
  uniform float uMaskReady;
  uniform vec3 uSunDir;
  uniform vec3 uGlintColor;
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewVec;
  varying vec3 vLocalPos;

  void main() {
    float waterSample = texture2D(uWaterMask, vUv).r;
    float isOcean = mix(0.35, smoothstep(0.35, 0.72, waterSample), uMaskReady);
    if (isOcean < 0.02) discard;

    vec3 n = normalize(vWorldNormal);
    vec3 v = normalize(vViewVec);
    vec3 l = normalize(uSunDir);

    // Subtle dual-harmonic capillary shimmer perturbed across ocean latitude/longitude
    float lon = atan(vLocalPos.z, vLocalPos.x);
    float lat = asin(clamp(vLocalPos.y, -1.0, 1.0));
    float waveA = sin(lon * 26.0 + lat * 14.0 + uTime * 0.85);
    float waveB = cos(lon * 19.0 - lat * 23.0 - uTime * 0.62);
    float microRipple = (waveA * 0.5 + waveB * 0.5) * 0.035;

    vec3 perturbedN = normalize(n + vec3(microRipple, microRipple * 0.6, -microRipple));
    vec3 halfVec = normalize(l + v);
    float spec = pow(max(dot(perturbedN, halfVec), 0.0), 42.0);
    float grazing = pow(clamp(1.0 - max(dot(n, v), 0.0), 0.0, 1.0), 2.4);
    float sunLit = smoothstep(-0.15, 0.55, dot(n, l));

    float shimmer = (spec * 0.82 + grazing * 0.14 * (0.5 + 0.5 * waveA)) * sunLit * isOcean * uOpacity;
    if (shimmer < 0.004) discard;
    gl_FragColor = vec4(uGlintColor, clamp(shimmer, 0.0, 0.42));
  }
`;

const PLANET_SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PLANET_SKY_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uZenith;
  uniform vec3 uMidSky;
  uniform vec3 uHorizon;
  varying vec3 vDir;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  void main() {
    vec3 d = normalize(vDir);
    float elev = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);

    vec3 baseSky = mix(uHorizon, uMidSky, smoothstep(0.18, 0.56, elev));
    baseSky = mix(baseSky, uZenith, smoothstep(0.52, 0.94, elev));

    // Soft atmospheric nebula veil band
    float band = exp(-pow((d.y + 0.08 * sin(d.x * 2.5 + uTime * 0.04)) * 3.4, 2.0));
    baseSky += vec3(0.035, 0.085, 0.14) * band;

    // Sparse delicate twinkling stars
    vec3 cell = floor(d * 88.0);
    float rnd = hash31(cell);
    float starMask = step(0.9945, rnd);
    float twinkle = 0.65 + 0.35 * sin(uTime * (0.9 + fract(rnd * 37.0) * 1.4) + rnd * 62.8);
    baseSky += vec3(0.75, 0.88, 1.0) * starMask * twinkle * 0.55 * smoothstep(0.25, 0.85, elev);

    gl_FragColor = vec4(baseSky, 0.88);
  }
`;

export interface GlobePolishHandle {
  atmosphereMesh: THREE.Mesh;
  shimmerMesh: THREE.Mesh;
  updateTheme: (theme: VisualTheme) => void;
  setWaterMask: (texture: THREE.Texture, ready: boolean) => void;
  setTime: (seconds: number) => void;
  dispose: () => void;
}

export function createGlobeShaderPolish(initialWaterMask: THREE.Texture): GlobePolishHandle {
  const atmoGeo = new THREE.SphereGeometry(1.096, 44, 32);
  const atmoMat = new THREE.ShaderMaterial({
    uniforms: {
      uZenithColor: { value: new THREE.Color('#0ea5e9') },
      uHorizonColor: { value: new THREE.Color('#7dd3fc') },
      uSunDir: { value: new THREE.Vector3(0.72, 0.42, 0.56).normalize() },
      uIntensity: { value: 0.42 },
      uTime: { value: 0 },
    },
    vertexShader: GLOBE_ATMO_VERTEX,
    fragmentShader: GLOBE_ATMO_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
  });
  const atmosphereMesh = new THREE.Mesh(atmoGeo, atmoMat);
  atmosphereMesh.renderOrder = 2;

  const shimmerGeo = new THREE.SphereGeometry(1.0032, 48, 36);
  const shimmerMat = new THREE.ShaderMaterial({
    uniforms: {
      uWaterMask: { value: initialWaterMask },
      uMaskReady: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.66, 0.38, 0.64).normalize() },
      uGlintColor: { value: new THREE.Color('#bae6fd') },
      uTime: { value: 0 },
      uOpacity: { value: 0.34 },
    },
    vertexShader: OCEAN_SHIMMER_VERTEX,
    fragmentShader: OCEAN_SHIMMER_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const shimmerMesh = new THREE.Mesh(shimmerGeo, shimmerMat);
  shimmerMesh.renderOrder = 2;

  const updateTheme = (theme: VisualTheme) => {
    if (theme === 'light') {
      atmoMat.uniforms.uZenithColor.value.set('#38bdf8');
      atmoMat.uniforms.uHorizonColor.value.set('#bae6fd');
      atmoMat.uniforms.uIntensity.value = 0.28;
      shimmerMat.uniforms.uGlintColor.value.set('#ffffff');
      shimmerMat.uniforms.uOpacity.value = 0.26;
    } else if (theme === 'photoreal') {
      atmoMat.uniforms.uZenithColor.value.set('#0284c7');
      atmoMat.uniforms.uHorizonColor.value.set('#a5f3fc');
      atmoMat.uniforms.uIntensity.value = 0.46;
      shimmerMat.uniforms.uGlintColor.value.set('#e0f2fe');
      shimmerMat.uniforms.uOpacity.value = 0.36;
    } else {
      atmoMat.uniforms.uZenithColor.value.set('#0ea5e9');
      atmoMat.uniforms.uHorizonColor.value.set('#67e8f9');
      atmoMat.uniforms.uIntensity.value = 0.38;
      shimmerMat.uniforms.uGlintColor.value.set('#93c5fd');
      shimmerMat.uniforms.uOpacity.value = 0.3;
    }
  };

  return {
    atmosphereMesh,
    shimmerMesh,
    updateTheme,
    setWaterMask: (texture, ready) => {
      shimmerMat.uniforms.uWaterMask.value = texture;
      shimmerMat.uniforms.uMaskReady.value = ready ? 1 : 0;
    },
    setTime: (seconds) => {
      atmoMat.uniforms.uTime.value = seconds;
      shimmerMat.uniforms.uTime.value = seconds;
    },
    dispose: () => {
      atmoGeo.dispose();
      atmoMat.dispose();
      shimmerGeo.dispose();
      shimmerMat.dispose();
    },
  };
}

export interface PlanetLabSkyHandle {
  skyMesh: THREE.Mesh;
  setTime: (seconds: number) => void;
  dispose: () => void;
}

export function createPlanetLabSkyDome(): PlanetLabSkyHandle {
  const geo = new THREE.SphereGeometry(52, 32, 24);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uZenith: { value: new THREE.Color('#040915') },
      uMidSky: { value: new THREE.Color('#09162d') },
      uHorizon: { value: new THREE.Color('#102647') },
    },
    vertexShader: PLANET_SKY_VERTEX,
    fragmentShader: PLANET_SKY_FRAGMENT,
    side: THREE.BackSide,
    depthWrite: false,
    transparent: true,
  });
  const skyMesh = new THREE.Mesh(geo, mat);
  skyMesh.renderOrder = -10;

  return {
    skyMesh,
    setTime: (seconds) => {
      mat.uniforms.uTime.value = seconds;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
