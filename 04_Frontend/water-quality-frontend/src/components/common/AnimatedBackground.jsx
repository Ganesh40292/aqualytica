import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * AnimatedBackground (ThreeDBackground) — Aqualytica
 * Hydrodynamic wave field + ambient dissolved-ion particles.
 *
 * Fixed, full-viewport, pointer-events: none, z-index: 0.
 * Give your dashboard wrapper `relative z-10` so it paints above this layer.
 *
 * Optional live data (all fields optional, updates smoothly without re-mounting):
 *   <AnimatedBackground telemetry={{ status: 'within' | 'above', tds: 320, turbidity: 1.2, temperature: 26 }} />
 *   status       'above' shifts the water to amber and makes it choppier
 *   tds          mg/L  -> number of visible particles
 *   turbidity    NTU   -> particle size
 *   temperature  °C    -> flow speed
 */

const COLORS = {
  midnight: '#020617',
  abyss: '#0f172a',
  cobalt: '#1e40af',
  cyan: '#06b6d4',
  teal: '#14b8a6',
  alert: '#f59e0b',
};

const MAX_RIPPLES = 10;
const PLANE_SIZE = { x: 72, y: 60 };
const PARTICLE_BOX = { x: 76, minY: -6, rangeY: 26, minZ: -34, rangeZ: 44 };
const PIXEL_RATIO_CAP = [1, 1.25, 2]; // indexed by quality level

const WAVE_CHUNK = /* glsl */ `
#define MAX_RIPPLES ${MAX_RIPPLES}
uniform float uTime;
uniform float uAmp;
uniform vec4 uRipples[MAX_RIPPLES]; // xy = origin (plane space), z = start time, w = strength

float waveHeight(vec2 p) {
  float t = uTime;
  vec2 w = p + vec2(sin(p.y * 0.21 + t * 0.30), cos(p.x * 0.19 + t * 0.26)) * 1.4;

  float h = 0.0;
  h += sin(w.x * 0.34 + t * 0.62) * 0.55;
  h += cos(w.y * 0.29 + t * 0.47) * 0.45;
  h += sin((w.x + w.y) * 0.21 - t * 0.51) * 0.35;
  h += sin(w.x * 0.83 - w.y * 0.61 + t * 0.93) * 0.16;
  h += cos(length(w) * 0.48 - t * 0.71) * 0.24;
  h *= uAmp;

  for (int i = 0; i < MAX_RIPPLES; i++) {
    vec4 r = uRipples[i];
    float age = uTime - r.z;
    if (age < 0.0 || age > 6.0 || r.w <= 0.0) continue;
    float d = distance(p, r.xy);
    float front = age * 4.5;
    float gate = 1.0 - smoothstep(front - 0.8, front + 0.6, d);
    float band = exp(-pow(max(front - d, 0.0) * 0.32, 2.0));
    h += r.w * gate * band * exp(-age * 0.85) * exp(-d * 0.06) * sin(d * 1.5 - age * 6.0);
  }
  return h;
}
`;

const surfaceVertex = (isPoints) => /* glsl */ `
${WAVE_CHUNK}
uniform vec2 uHalf;
uniform float uPixelRatio;
uniform float uPointSize;
varying float vH;
varying float vFade;

void main() {
  vec3 pos = position;
  float h = waveHeight(pos.xy);
  pos.z = h;
  vH = smoothstep(-1.0, 1.3, h);

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  float edge = 1.0 - smoothstep(0.62, 1.0, max(abs(position.x) / uHalf.x, abs(position.y) / uHalf.y));
  float depth = 1.0 - smoothstep(34.0, 64.0, -mv.z);
  vFade = edge * depth;
  ${
    isPoints
      ? 'gl_PointSize = clamp(uPointSize * uPixelRatio * (26.0 / -mv.z) * (0.8 + vH * 0.9), 1.0, 12.0 * uPixelRatio);'
      : ''
  }
}
`;

const surfaceFragment = (isPoints) => /* glsl */ `
uniform vec3 uAbyss;
uniform vec3 uCobalt;
uniform vec3 uCyan;
uniform vec3 uTeal;
uniform vec3 uAlert;
uniform float uStatus;
uniform float uOpacity;
varying float vH;
varying float vFade;

void main() {
  vec3 col = mix(uAbyss, uCobalt, smoothstep(0.0, 0.5, vH));
  col = mix(col, mix(uCyan, uAlert, uStatus), smoothstep(0.45, 0.95, vH));
  col += mix(uTeal, uAlert, uStatus) * pow(vH, 4.0) * 0.35;
  col += vec3(0.75, 0.95, 1.0) * smoothstep(0.86, 1.0, vH) * 0.45; // crest foam

  float a = vFade * uOpacity * (0.18 + 0.82 * pow(vH, 1.4));
  ${
    isPoints
      ? `float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float s = smoothstep(0.5, 0.05, d);
  a *= s;
  col *= 1.0 + s * 0.6;`
      : ''
  }
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}
`;

const particleVertex = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime;
uniform float uPixelRatio;
uniform float uSize;
uniform float uDensity;
uniform float uStatus;
uniform vec3 uCyan;
uniform vec3 uTeal;
uniform vec3 uAlert;
varying vec3 vColor;
varying float vAlpha;

const float MIN_Y = ${PARTICLE_BOX.minY.toFixed(1)};
const float RANGE_Y = ${PARTICLE_BOX.rangeY.toFixed(1)};

void main() {
  float t = uTime;
  vec3 p = position;

  float rise = t * (0.25 + aSeed.x * 0.5);
  p.y = mod(p.y - MIN_Y + rise, RANGE_Y) + MIN_Y;
  float y01 = (p.y - MIN_Y) / RANGE_Y;

  p.x += sin(t * 0.23 + aSeed.y * 40.0 + p.y * 0.15) * 1.6 + sin(t * 0.61 + aSeed.z * 30.0) * 0.5;
  p.z += cos(t * 0.19 + aSeed.z * 40.0 + p.y * 0.12) * 1.6 + cos(t * 0.53 + aSeed.w * 30.0) * 0.5;
  p += 0.12 * vec3(
    sin(t * 2.1 + aSeed.x * 90.0),
    sin(t * 1.7 + aSeed.y * 90.0),
    sin(t * 1.9 + aSeed.z * 90.0)
  );

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  float life = smoothstep(0.0, 0.12, y01) * (1.0 - smoothstep(0.82, 1.0, y01));
  float pulse = 0.55 + 0.45 * sin(t * 1.4 + aSeed.w * 60.0);
  float visible = 1.0 - smoothstep(uDensity - 0.08, uDensity, aSeed.y);
  vAlpha = life * pulse * (0.35 + 0.65 * aSeed.x) * visible;
  vColor = mix(mix(uCyan, uTeal, aSeed.z), uAlert, uStatus * 0.8);

  gl_PointSize = clamp(uSize * (0.6 + aSeed.y * 1.4) * uPixelRatio * (28.0 / -mv.z), 1.0, 14.0 * uPixelRatio);
}
`;

const particleFragment = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float s = smoothstep(0.5, 0.0, d);
  s *= s;
  gl_FragColor = vec4(vColor * (1.0 + s), vAlpha * s);
  #include <colorspace_fragment>
}
`;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export default function AnimatedBackground({ telemetry }) {
  const mountRef = useRef(null);
  const telemetryRef = useRef({ status: 'within', tds: 300, turbidity: 1, temperature: 25 });

  // Live data flows through a ref: the scene never re-mounts when readings change.
  useEffect(() => {
    telemetryRef.current = { ...telemetryRef.current, ...(telemetry || {}) };
  }, [telemetry]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const touchOnly = window.matchMedia?.('(hover: none)').matches ?? false;
    const isNarrow = window.innerWidth < 768;
    const segments = isNarrow ? 64 : 80;
    const particleCount = isNarrow ? 400 : 560;
    const timeScale = reducedMotion ? 0.3 : 1;
    let quality = 2;

    // ----- Renderer -----
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined; // WebGL unavailable: the CSS backdrop still shows
    }
    renderer.setClearColor(new THREE.Color(COLORS.midnight), 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, PIXEL_RATIO_CAP[quality]));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.display = 'block';
    mount.appendChild(renderer.domElement);

    // ----- Scene / camera -----
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 140);
    const camBase = new THREE.Vector3(0, 4, 18);
    const lookTarget = new THREE.Vector3(0, 1, -6);
    camera.position.copy(camBase);
    camera.lookAt(lookTarget);

    // ----- Shared uniforms -----
    const shared = {
      uTime: { value: 0 },
      uAmp: { value: 0.9 },
      uStatus: { value: 0 },
      uDensity: { value: 0.9 },
      uRipples: {
        value: Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -1000, 0)),
      },
      uHalf: { value: new THREE.Vector2(PLANE_SIZE.x / 2, PLANE_SIZE.y / 2) },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uAbyss: { value: new THREE.Color(COLORS.abyss) },
      uCobalt: { value: new THREE.Color(COLORS.cobalt) },
      uCyan: { value: new THREE.Color(COLORS.cyan) },
      uTeal: { value: new THREE.Color(COLORS.teal) },
      uAlert: { value: new THREE.Color(COLORS.alert) },
    };

    // ----- Wave surface -----
    const planeGeo = new THREE.PlaneGeometry(PLANE_SIZE.x, PLANE_SIZE.y, segments, segments);
    planeGeo.deleteAttribute('normal');
    planeGeo.deleteAttribute('uv');
    const pointGeo = planeGeo.clone(); // non-indexed: one point per lattice vertex
    pointGeo.setIndex(null);

    const baseBlend = {
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    };

    const wireMat = new THREE.ShaderMaterial({
      ...baseBlend,
      wireframe: true,
      uniforms: { ...shared, uOpacity: { value: 0.9 }, uPointSize: { value: 0 } },
      vertexShader: surfaceVertex(false),
      fragmentShader: surfaceFragment(false),
    });

    const surfacePointMat = new THREE.ShaderMaterial({
      ...baseBlend,
      uniforms: { ...shared, uOpacity: { value: 1.0 }, uPointSize: { value: 2.6 } },
      vertexShader: surfaceVertex(true),
      fragmentShader: surfaceFragment(true),
    });

    const surface = new THREE.Group();
    surface.rotation.x = -Math.PI / 3;
    surface.position.set(0, -5, -4);
    const wireMesh = new THREE.Mesh(planeGeo, wireMat);
    const surfacePoints = new THREE.Points(pointGeo, surfacePointMat);
    wireMesh.frustumCulled = false; // vertices move in the shader
    surfacePoints.frustumCulled = false;
    surface.add(wireMesh, surfacePoints);
    scene.add(surface);

    // ----- Molecular particles -----
    const particleGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(particleCount * 3);
    const pSeed = new Float32Array(particleCount * 4);
    for (let i = 0; i < particleCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * PARTICLE_BOX.x;
      pPos[i * 3 + 1] = PARTICLE_BOX.minY + Math.random() * PARTICLE_BOX.rangeY;
      pPos[i * 3 + 2] = PARTICLE_BOX.minZ + Math.random() * PARTICLE_BOX.rangeZ;
      pSeed[i * 4] = Math.random();
      pSeed[i * 4 + 1] = Math.random();
      pSeed[i * 4 + 2] = Math.random();
      pSeed[i * 4 + 3] = Math.random();
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    particleGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 4));

    const particleMat = new THREE.ShaderMaterial({
      ...baseBlend,
      uniforms: {
        uTime: shared.uTime,
        uPixelRatio: shared.uPixelRatio,
        uDensity: shared.uDensity,
        uStatus: shared.uStatus,
        uCyan: shared.uCyan,
        uTeal: shared.uTeal,
        uAlert: shared.uAlert,
        uSize: { value: 3.0 },
      },
      vertexShader: particleVertex,
      fragmentShader: particleFragment,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    particles.frustumCulled = false;
    scene.add(particles);

    // ----- Interaction state -----
    const mouse = { x: 0, y: 0 };
    const smooth = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const worldPlane = new THREE.Plane();
    const planeNormal = new THREE.Vector3();
    const hit = new THREE.Vector3();
    const ripples = shared.uRipples.value;
    let rippleIdx = 0;
    let lastSpawn = 0;
    let lastX = 0;
    let lastY = 0;
    let hasLast = false;
    let elapsed = 0;

    const spawnRipple = (clientX, clientY, strength, minGap) => {
      const now = performance.now();
      if (now - lastSpawn < minGap) return;

      ndc.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      surface.updateMatrixWorld();
      planeNormal.set(0, 0, 1).applyQuaternion(surface.quaternion);
      worldPlane.setFromNormalAndCoplanarPoint(planeNormal, surface.position);
      if (!raycaster.ray.intersectPlane(worldPlane, hit)) return;
      surface.worldToLocal(hit);

      if (Math.abs(hit.x) > PLANE_SIZE.x * 0.47 || Math.abs(hit.y) > PLANE_SIZE.y * 0.47) return;
      if (hasLast && minGap > 0 && Math.hypot(hit.x - lastX, hit.y - lastY) < 1.2) return;

      ripples[rippleIdx].set(hit.x, hit.y, elapsed, strength);
      rippleIdx = (rippleIdx + 1) % MAX_RIPPLES;
      lastSpawn = now;
      lastX = hit.x;
      lastY = hit.y;
      hasLast = true;
    };

    const onPointerMove = (e) => {
      if (reducedMotion) return;
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
      spawnRipple(e.clientX, e.clientY, 0.55, 60);
    };
    const onPointerDown = (e) => {
      if (reducedMotion) return;
      spawnRipple(e.clientX, e.clientY, 1.0, 0);
    };
    const onMouseLeave = () => {
      mouse.x = 0;
      mouse.y = 0;
    };
    // Phones: tilt the device to move the camera (iOS may need a permission prompt)
    const onTilt = (e) => {
      if (reducedMotion || e.gamma == null) return;
      mouse.x = clamp(e.gamma / 30, -1, 1);
      mouse.y = clamp((e.beta - 45) / -30, -1, 1);
    };

    // ----- Resize / quality -----
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const aspect = w / h;
      camera.aspect = aspect;
      camera.fov = aspect < 1 ? 70 : 55;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, PIXEL_RATIO_CAP[quality]));
      renderer.setSize(w, h);
      shared.uPixelRatio.value = renderer.getPixelRatio();
    };
    onResize();

    const applyQuality = () => {
      onResize();
      particleGeo.setDrawRange(0, quality === 0 ? Math.floor(particleCount * 0.6) : particleCount);
    };

    // ----- Loop -----
    const cur = { status: 0, density: 0.9, size: 1, speed: 1 };
    let fpsAcc = 0;
    let fpsFrames = 0;
    let rafId = 0;
    let last = 0;

    const frame = (now) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      // ease live readings toward their targets
      const tel = telemetryRef.current;
      const ks = 1 - Math.exp(-dt * 1.6);
      cur.status += ((tel.status === 'above' ? 1 : 0) - cur.status) * ks;
      cur.density += (Math.min(1.1, 0.35 + (tel.tds ?? 300) / 900) - cur.density) * ks;
      cur.size += (1 + (clamp(tel.turbidity ?? 1, 0, 10) / 10) * 0.8 - cur.size) * ks;
      cur.speed += (0.8 + clamp(((tel.temperature ?? 25) - 15) / 30, 0, 1) * 0.6 - cur.speed) * ks;

      shared.uStatus.value = cur.status;
      shared.uDensity.value = cur.density;
      shared.uAmp.value = 0.9 + 0.55 * cur.status;
      particleMat.uniforms.uSize.value = 3.0 * cur.size;

      elapsed += dt * timeScale * cur.speed * (1 + 0.5 * cur.status);
      shared.uTime.value = elapsed;

      if (!reducedMotion) {
        const k = 1 - Math.exp(-dt * 3);
        smooth.x += (mouse.x - smooth.x) * k;
        smooth.y += (mouse.y - smooth.y) * k;
        camera.position.x = camBase.x + smooth.x * 2.2 + Math.sin(elapsed * 0.1) * 0.4;
        camera.position.y = camBase.y + smooth.y * 1.0;
        camera.lookAt(lookTarget);
      }

      // adaptive quality: step down if the average frame rate stays under ~40 fps
      fpsAcc += dt;
      fpsFrames += 1;
      if (fpsAcc > 2) {
        if (fpsFrames / fpsAcc < 40 && quality > 0) {
          quality -= 1;
          applyQuality();
        }
        fpsAcc = 0;
        fpsFrames = 0;
      }

      renderer.render(scene, camera);
    };

    const start = () => {
      if (rafId) return;
      last = performance.now();
      rafId = requestAnimationFrame(frame);
    };
    const stop = () => {
      if (!rafId) return;
      cancelAnimationFrame(rafId);
      rafId = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const onContextLost = (e) => {
      e.preventDefault();
      stop();
    };
    const onContextRestored = () => start();

    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.documentElement.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('visibilitychange', onVisibility);
    if (touchOnly) window.addEventListener('deviceorientation', onTilt);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    renderer.render(scene, camera);
    if (!document.hidden) start();

    // ----- Cleanup -----
    return () => {
      stop();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.documentElement.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('deviceorientation', onTilt);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      planeGeo.dispose();
      pointGeo.dispose();
      particleGeo.dispose();
      wireMat.dispose();
      surfacePointMat.dispose();
      particleMat.dispose();
      scene.clear();

      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        background: COLORS.midnight,
      }}
    >
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 30%, rgba(30,64,175,0.16) 0%, rgba(2,6,23,0) 48%, rgba(2,6,23,0.78) 100%)',
        }}
      />
    </div>
  );
}

export { AnimatedBackground as ThreeDBackground };

