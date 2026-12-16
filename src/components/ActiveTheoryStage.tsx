import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ActiveTheoryStageProps {
  scrollProgressRef: React.MutableRefObject<number>;
  scrollVelocityRef: React.MutableRefObject<number>;
  contactOpen: boolean;
  onReady?: () => void;
}

/**
 * Generates an iridescent dark-studio cubemap environment for authentic
 * Active Theory liquid-glass / chrome chromatic refraction.
 */
function createIridescentStudioEnv(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#020609');

  const strips: {
    pos: [number, number, number];
    rot: [number, number, number];
    scale: [number, number, number];
    color: string;
  }[] = [
    // Signature cyan-ice lower-left optical rim light
    { pos: [-7, -3.5, 5], rot: [0.3, 0.7, 0.4], scale: [9, 1.8, 0.2], color: '#00ffff' },
    // Electric cobalt right specular bar
    { pos: [7.5, -2.0, 4.5], rot: [0.1, -0.8, -0.2], scale: [8.5, 2.2, 0.2], color: '#5d74ff' },
    // Pure ice-white overhead key strip
    { pos: [0, 8.5, 4], rot: [Math.PI / 2.2, 0, 0], scale: [12, 1.5, 0.2], color: '#d8f8ff' },
    // Warm photothermal flame-amber edge rim
    { pos: [-6, 6, -4], rot: [0.4, 0.5, -0.3], scale: [7, 1.4, 0.2], color: '#ff7030' },
    // Magenta-violet back refraction strip
    { pos: [5, 5, -6], rot: [-0.3, -0.6, 0.3], scale: [8, 1.8, 0.2], color: '#d64cff' },
    // Emerald mid-band reflection
    { pos: [0, -7, -5], rot: [-Math.PI / 2.4, 0, 0.2], scale: [10, 1.6, 0.2], color: '#1de09e' },
  ];

  const planeGeo = new THREE.PlaneGeometry(1, 1);
  for (const s of strips) {
    const mat = new THREE.MeshBasicMaterial({ color: s.color, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(planeGeo, mat);
    mesh.position.set(...s.pos);
    mesh.rotation.set(...s.rot);
    mesh.scale.set(...s.scale);
    envScene.add(mesh);
  }

  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  planeGeo.dispose();
  return rt.texture;
}

/**
 * Builds Dr. Niu's official continuous `N + Open Spectral Ring` emblem in high-subdivision 3D,
 * with refractive liquid glass/chrome core + custom Fresnel chromatic edge-glow shell.
 */
function buildOfficialEmblemGroup(envMap: THREE.Texture) {
  const group = new THREE.Group();

  // Exact silhouette matching lab-logo-official.jpg:
  // Pristine circular open ring curving seamlessly into N's bottom-right bend -> diagonal -> left stem
  const mainPoints: THREE.Vector3[] = [];
  const startDeg = -46;
  const endDeg = -362;
  const ringSamples = 64;
  const R = 1.4;
  for (let i = 0; i <= ringSamples; i++) {
    const deg = startDeg + ((endDeg - startDeg) * i) / ringSamples;
    const rad = (deg * Math.PI) / 180;
    mainPoints.push(new THREE.Vector3(Math.cos(rad) * R, Math.sin(rad) * R, 0));
  }
  // Smooth tangential bend inward from 3:30-4:00 into N's lower-right foot -> diagonal -> peak -> left leg
  mainPoints.push(
    new THREE.Vector3(1.24, -0.34, 0.02),
    new THREE.Vector3(0.86, -0.54, 0.04),
    new THREE.Vector3(0.4, -0.54, 0.04),
    new THREE.Vector3(0.18, -0.34, 0.03),
    new THREE.Vector3(-0.04, 0.05, 0.02),
    new THREE.Vector3(-0.26, 0.44, 0.02),
    new THREE.Vector3(-0.33, 0.48, 0.02),
    new THREE.Vector3(-0.39, 0.3, 0.01),
    new THREE.Vector3(-0.49, -0.14, 0),
    new THREE.Vector3(-0.58, -0.54, 0)
  );

  const mainCurve = new THREE.CatmullRomCurve3(mainPoints, false, 'centripetal', 0.45);
  const tubeRadius = 0.088;
  const mainTubeGeo = new THREE.TubeGeometry(mainCurve, 260, tubeRadius, 24, false);

  // Right upper stem of the N emerging smoothly from the lower-right bend
  const rightStemCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.17, -0.28, 0.04),
      new THREE.Vector3(0.28, 0.04, 0.03),
      new THREE.Vector3(0.41, 0.46, 0.02),
    ],
    false,
    'centripetal',
    0.5
  );
  const rightTubeGeo = new THREE.TubeGeometry(rightStemCurve, 44, tubeRadius, 24, false);

  // Clean spherical endcaps at the 3 open tips
  const capGeo = new THREE.SphereGeometry(tubeRadius, 20, 20);
  const capPositions = [
    mainCurve.getPoint(0),
    mainCurve.getPoint(1),
    rightStemCurve.getPoint(1),
  ];

  // Primary refractive obsidian-glass / liquid-chrome material
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0b1620'),
    metalness: 0.26,
    roughness: 0.05,
    transmission: 0.72,
    thickness: 1.5,
    ior: 1.54,
    iridescence: 1.0,
    iridescenceIOR: 1.4,
    iridescenceThicknessRange: [180, 620],
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMap,
    envMapIntensity: 2.6,
    transparent: true,
    opacity: 1,
  });

  // Additive Fresnel spectral edge-glow shell (paints cyan/cobalt/amber grazing rims like Active Theory)
  const fresnelUniforms = {
    uTime: { value: 0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uOpacity: { value: 1 },
  };
  const fresnelMat = new THREE.ShaderMaterial({
    uniforms: fresnelUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vPos = position;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uPointer;
      uniform float uOpacity;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vPos;
      void main() {
        float ndv = clamp(dot(normalize(vNormalW), normalize(vViewDir)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 2.35);
        float angle = atan(vPos.y, vPos.x);
        float phase = angle * 1.15 - uTime * 0.45 + uPointer.x * 1.1;
        vec3 cyan = vec3(0.0, 0.96, 1.0);
        vec3 cobalt = vec3(0.42, 0.48, 1.0);
        vec3 warm = vec3(1.0, 0.45, 0.18);
        vec3 emerald = vec3(0.12, 0.92, 0.65);

        float w1 = 0.5 + 0.5 * sin(phase);
        float w2 = 0.5 + 0.5 * cos(phase * 0.8 + 1.4);
        vec3 col = mix(cyan, cobalt, w1);
        col = mix(col, emerald, smoothstep(0.55, 0.98, w2) * 0.48);
        col = mix(col, warm, smoothstep(0.65, 1.0, sin(angle + 2.2 - uTime * 0.25)) * 0.42);

        // Extra intense lower-left cyan & ice-white optical refraction matching Active Theory hero rim
        float bottomCyan = smoothstep(-0.15, -1.35, vPos.y) * smoothstep(0.6, -0.85, vPos.x);
        col += cyan * bottomCyan * 1.45 + vec3(0.55, 0.72, 1.0) * smoothstep(-0.2, -1.2, vPos.y) * 0.45;

        gl_FragColor = vec4(col * (0.95 + fresnel * 2.2), min(1.0, (0.2 + fresnel * 1.15) * uOpacity));
      }
    `,
  });

  const addDualMesh = (geo: THREE.BufferGeometry, pos?: THREE.Vector3) => {
    const core = new THREE.Mesh(geo, glassMat);
    const rim = new THREE.Mesh(geo, fresnelMat);
    rim.scale.setScalar(1.028);
    if (pos) {
      core.position.copy(pos);
      rim.position.copy(pos);
    }
    group.add(core);
    group.add(rim);
  };

  addDualMesh(mainTubeGeo);
  addDualMesh(rightTubeGeo);
  for (const p of capPositions) {
    addDualMesh(capGeo, p);
  }

  return { group, glassMat, fresnelMat, fresnelUniforms };
}

/**
 * Builds the twin sweeping intertwined metallic-iridescent optical ribbons
 * descending gracefully beneath the hero emblem (Active Theory signature Act I silhouette).
 */
function buildHeroRibbons(envMap: THREE.Texture) {
  const group = new THREE.Group();
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#18242e'),
    metalness: 0.92,
    roughness: 0.14,
    iridescence: 1.0,
    iridescenceIOR: 1.35,
    iridescenceThicknessRange: [200, 560],
    clearcoat: 1.0,
    envMap,
    envMapIntensity: 2.2,
    transparent: true,
    opacity: 0.95,
  });

  const leftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.05, -0.15, -0.16),
    new THREE.Vector3(-1.02, -1.4, -0.04),
    new THREE.Vector3(-0.12, -2.75, 0.14),
    new THREE.Vector3(0.82, -4.15, 0.06),
    new THREE.Vector3(1.45, -5.6, -0.18),
  ]);
  const rightCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.05, -0.15, -0.16),
    new THREE.Vector3(1.08, -1.45, 0.08),
    new THREE.Vector3(0.12, -2.78, -0.14),
    new THREE.Vector3(-0.86, -4.2, -0.05),
    new THREE.Vector3(-1.5, -5.6, 0.14),
  ]);

  const g1 = new THREE.TubeGeometry(leftCurve, 100, 0.042, 14, false);
  const g2 = new THREE.TubeGeometry(rightCurve, 100, 0.042, 14, false);
  group.add(new THREE.Mesh(g1, ribbonMat));
  group.add(new THREE.Mesh(g2, ribbonMat));
  return { group, ribbonMat };
}

/**
 * Builds Act III's central vertical iridescent optical crystal spine + glowing 1,600-particle nebula.
 */
function buildShowcaseHelix(envMap: THREE.Texture) {
  const group = new THREE.Group();

  const spineMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#171a28'),
    metalness: 0.88,
    roughness: 0.16,
    iridescence: 1.0,
    iridescenceIOR: 1.48,
    iridescenceThicknessRange: [220, 720],
    envMap,
    envMapIntensity: 2.4,
    transparent: true,
    opacity: 0.95,
  });

  // Sculpted organic crystalline vertebrae segments along the vertical optical axis
  const segCount = 15;
  for (let i = 0; i < segCount; i++) {
    const t = i / (segCount - 1);
    const y = (t - 0.5) * 9.5;
    const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.55 + Math.sin(t * Math.PI) * 0.24, 0.14, 48, 10, 2, 3), spineMat);
    knot.position.set(Math.sin(t * Math.PI * 2) * 0.12, y, Math.cos(t * Math.PI * 2) * 0.12);
    knot.scale.set(1.0, 0.52, 0.85);
    knot.rotation.set(t * 1.4, i * 0.65, Math.sin(i) * 0.22);
    group.add(knot);
  }

  // Twin luminous helical optical threads wrapping the spine
  const threadPts1: THREE.Vector3[] = [];
  const threadPts2: THREE.Vector3[] = [];
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    const ang = t * Math.PI * 6;
    const y = (t - 0.5) * 10.2;
    threadPts1.push(new THREE.Vector3(Math.cos(ang) * 1.15, y, Math.sin(ang) * 1.15));
    threadPts2.push(new THREE.Vector3(Math.cos(ang + Math.PI) * 1.15, y, Math.sin(ang + Math.PI) * 1.15));
  }
  const threadMat = new THREE.MeshBasicMaterial({
    color: '#7ef9ff',
    transparent: true,
    opacity: 0.35,
  });
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(threadPts1), 100, 0.015, 6, false), threadMat));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(threadPts2), 100, 0.015, 6, false), threadMat));

  // 1,600-particle iridescent nebula swirling around the showcase spine
  const pCount = 1600;
  const positions = new Float32Array(pCount * 3);
  const colors = new Float32Array(pCount * 3);
  const sizes = new Float32Array(pCount);
  const palette = [
    new THREE.Color('#00ffff'),
    new THREE.Color('#7b8aff'),
    new THREE.Color('#e0589c'),
    new THREE.Color('#ff8c38'),
    new THREE.Color('#c8f7ff'),
    new THREE.Color('#25e2a4'),
  ];

  for (let i = 0; i < pCount; i++) {
    const t = Math.random();
    const ang = t * Math.PI * 10 + (Math.random() - 0.5) * 2.4;
    const rad = 0.8 + Math.pow(Math.random(), 0.72) * 3.8;
    positions[i * 3] = Math.cos(ang) * rad;
    positions[i * 3 + 1] = (t - 0.5) * 10.6 + (Math.random() - 0.5) * 0.9;
    positions[i * 3 + 2] = Math.sin(ang) * rad - 0.6;
    const c = palette[i % palette.length];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
    sizes[i] = 1.6 + Math.random() * 4.4;
  }

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  pGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const nebulaUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
  };
  const pMat = new THREE.ShaderMaterial({
    uniforms: nebulaUniforms,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSize;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec3 pos = position;
        pos.y += sin(uTime * 0.45 + position.x * 1.4) * 0.12;
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aSize * uPixelRatio * (18.0 / max(2.0, -mvPosition.z));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float glow = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(vColor, glow * 0.85 * uOpacity);
      }
    `,
  });

  const points = new THREE.Points(pGeo, pMat);
  group.add(points);

  return { group, spineMat, threadMat, nebulaUniforms };
}

/**
 * Builds Act IV's dark optical containment chamber (spectrometer cage, curved fiber cables,
 * real-time rippling reflective obsidian water shader, and placeholder for the suspended 3D particle N core).
 */
function buildContainmentChamber(envMap: THREE.Texture) {
  const group = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#283744'),
    metalness: 0.86,
    roughness: 0.24,
    envMap,
    envMapIntensity: 2.4,
    transparent: true,
    opacity: 1,
  });

  // Upper & lower industrial containment rings
  const topRing1 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.06, 16, 72), steelMat);
  topRing1.rotation.x = Math.PI / 2;
  topRing1.position.y = 2.05;
  group.add(topRing1);

  const topRing2 = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.08, 16, 72), steelMat);
  topRing2.rotation.x = Math.PI / 2;
  topRing2.position.y = 2.38;
  group.add(topRing2);

  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.09, 16, 72), steelMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = -1.65;
  group.add(baseRing);

  const baseRingInner = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.045, 12, 64), steelMat);
  baseRingInner.rotation.x = Math.PI / 2;
  baseRingInner.position.y = -1.52;
  group.add(baseRingInner);

  // Vertical structural spectrometer cage columns
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 3.85, 8), steelMat);
    col.position.set(Math.cos(a) * 2.18, 0.22, Math.sin(a) * 2.18);
    group.add(col);
  }

  // 14 draped catenary fiber-optic cables hanging gracefully around the chamber
  const cableMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1b2732'),
    metalness: 0.74,
    roughness: 0.3,
    envMap,
    envMapIntensity: 2.0,
    transparent: true,
    opacity: 1,
  });
  for (let i = 0; i < 14; i++) {
    const a1 = (i / 14) * Math.PI * 2;
    const a2 = a1 + 0.55 + (i % 3) * 0.25;
    const rTop = 2.55 + (i % 3) * 0.45;
    const rBot = 2.05 + (i % 2) * 0.25;
    const sag = -0.35 - (i % 4) * 0.45;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a1) * rTop, 2.65, Math.sin(a1) * rTop),
      new THREE.Vector3(Math.cos((a1 + a2) * 0.5) * (rTop * 1.08), sag + 1.4, Math.sin((a1 + a2) * 0.5) * (rTop * 1.08)),
      new THREE.Vector3(Math.cos(a2) * rBot, -1.62, Math.sin(a2) * rBot),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.018 + (i % 2) * 0.01, 6, false), cableMat));
  }

  // Real-time GLSL rippling dark reflective obsidian water plane underneath the containment chamber
  const waterUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float w1 = sin(pos.x * 1.45 + uTime * 1.15) * 0.045;
        float w2 = cos(pos.z * 1.8 - uTime * 0.95) * 0.04;
        float w3 = sin((pos.x + pos.z) * 2.6 + uTime * 1.6) * 0.02;
        pos.y += w1 + w2 + w3;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec2 uPointer;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        vec2 p = vWorldPos.xz;
        float r = length(p);

        // Multi-directional ripple gradients for specular water caustics
        float g1 = sin(p.x * 2.8 + uTime * 1.5) * cos(p.y * 2.2 - uTime * 1.1);
        float g2 = sin(p.x * 6.2 - p.y * 4.5 + uTime * 2.3) * 0.5;
        float g3 = cos(r * 3.2 - uTime * 1.8) * 0.45;
        float ripple = g1 + g2 + g3;

        // Deep obsidian teal water base + vivid central reflection of the glowing particle N core
        vec3 baseWater = vec3(0.025, 0.068, 0.086);
        float centerReflect = exp(-r * r * 0.11);
        float specMask = smoothstep(0.18, 1.35, ripple);
        float fineGlint = smoothstep(0.75, 1.55, ripple);

        vec3 cyanRefl = vec3(0.12, 0.88, 1.0) * centerReflect * (0.42 + specMask * 0.78);
        vec3 violetRefl = vec3(0.52, 0.44, 1.0) * exp(-length(p - vec2(0.35, 0.45)) * 0.55) * (0.34 + specMask * 0.85);
        vec3 flameRefl = vec3(1.0, 0.48, 0.22) * exp(-length(p - vec2(-0.85, 0.2)) * 0.68) * fineGlint * 0.58;

        // Ambient teal atmospheric sweep on lower-left matching Active Theory containment chamber
        float leftGlow = smoothstep(4.2, -5.5, p.x) * exp(-abs(p.y) * 0.18) * 0.38;
        vec3 col = baseWater + cyanRefl + violetRefl + flameRefl + vec3(0.06, 0.34, 0.38) * leftGlow;

        // Smooth radial horizon fade into #020508 void
        float fade = smoothstep(13.5, 2.0, r);
        gl_FragColor = vec4(col, fade * uOpacity);
      }
    `,
  });

  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(24, 24, 72, 72), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -2.05;
  group.add(waterMesh);

  // Subtle ambient glowing particle core container (populated once /logo-glass.webp loads)
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, 0.18, 0);
  group.add(coreGroup);

  return { group, coreGroup, steelMat, cableMat, waterUniforms };
}

/**
 * Builds Act V's translucent rotating 3D latitude-longitude wireframe globe
 * displayed behind the Contact overlay (`CJLU -> HANGZHOU -> XIASHA`).
 */
function buildContactGlobe() {
  const geo = new THREE.SphereGeometry(3.05, 24, 16);
  const wire = new THREE.WireframeGeometry(geo);
  geo.dispose();
  const mat = new THREE.LineBasicMaterial({
    color: '#6ce8f2',
    transparent: true,
    opacity: 0,
  });
  const lines = new THREE.LineSegments(wire, mat);
  lines.rotation.z = 0.22;
  return { lines, mat };
}

export default function ActiveTheoryStage({
  scrollProgressRef,
  scrollVelocityRef,
  contactOpen,
  onReady,
}: ActiveTheoryStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const contactRef = useRef(contactOpen);

  useEffect(() => {
    contactRef.current = contactOpen;
  }, [contactOpen]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.setClearColor('#020508', 1);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#02060a', 0.042);

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      60
    );
    camera.position.set(0, 0, 7.6);

    const envMap = createIridescentStudioEnv(renderer);
    scene.environment = envMap;

    // Dramatic nocturnal optical lighting rig
    const keyLight = new THREE.DirectionalLight('#b8f6ff', 2.4);
    keyLight.position.set(4, 6, 6);
    scene.add(keyLight);

    const cyanRimLight = new THREE.PointLight('#00ffff', 22, 16);
    cyanRimLight.position.set(-3.2, -2.4, 3.2);
    scene.add(cyanRimLight);

    const cobaltLight = new THREE.PointLight('#6c7bff', 18, 16);
    cobaltLight.position.set(3.4, 1.4, 3.0);
    scene.add(cobaltLight);

    const flameAccentLight = new THREE.PointLight('#ff6a2b', 12, 14);
    flameAccentLight.position.set(-2.5, 3.2, -1.5);
    scene.add(flameAccentLight);

    // 1. Act I & II Hero Official Emblem + Twin Intertwined Ribbons
    const heroAnchor = new THREE.Group();
    const emblem = buildOfficialEmblemGroup(envMap);
    const ribbons = buildHeroRibbons(envMap);
    heroAnchor.add(emblem.group);
    heroAnchor.add(ribbons.group);
    scene.add(heroAnchor);

    // 2. Act II Rising Bokeh Dust Field (golden-olive & cyan sparks)
    const bokehCount = 340;
    const bPos = new Float32Array(bokehCount * 3);
    const bCol = new Float32Array(bokehCount * 3);
    const bSize = new Float32Array(bokehCount);
    const bPalette = [
      new THREE.Color('#b6c848'),
      new THREE.Color('#64f4ff'),
      new THREE.Color('#ffffff'),
      new THREE.Color('#ff8438'),
    ];
    for (let i = 0; i < bokehCount; i++) {
      bPos[i * 3] = (Math.random() - 0.5) * 15;
      bPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
      bPos[i * 3 + 2] = -1.5 - Math.random() * 5.5;
      const c = bPalette[i % bPalette.length];
      bCol[i * 3] = c.r;
      bCol[i * 3 + 1] = c.g;
      bCol[i * 3 + 2] = c.b;
      bSize[i] = 1.8 + Math.random() * 4.5;
    }
    const bokehGeo = new THREE.BufferGeometry();
    bokehGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    bokehGeo.setAttribute('color', new THREE.BufferAttribute(bCol, 3));
    bokehGeo.setAttribute('aSize', new THREE.BufferAttribute(bSize, 1));
    const bokehUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0.3 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    };
    const bokehPoints = new THREE.Points(
      bokehGeo,
      new THREE.ShaderMaterial({
        uniforms: bokehUniforms,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute float aSize;
          uniform float uTime;
          uniform float uPixelRatio;
          varying vec3 vColor;
          void main() {
            vColor = color;
            vec3 pos = position;
            pos.y = mod(pos.y + uTime * 0.22 + 4.5, 9.0) - 4.5;
            vec4 mv = modelViewMatrix * vec4(pos, 1.0);
            gl_PointSize = aSize * uPixelRatio * (14.0 / max(2.0, -mv.z));
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uOpacity;
          varying vec3 vColor;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float a = smoothstep(0.5, 0.08, d);
            gl_FragColor = vec4(vColor, a * 0.72 * uOpacity);
          }
        `,
      })
    );
    scene.add(bokehPoints);

    // 3. Act III Showcase Helix Spine & Particle Nebula
    const showcaseHelix = buildShowcaseHelix(envMap);
    showcaseHelix.group.position.set(0, -14, -1.6);
    scene.add(showcaseHelix.group);

    // 4. Act IV Dark Containment Chamber + Water + Suspended 3D Particle N Core
    const chamber = buildContainmentChamber(envMap);
    chamber.group.position.set(0, -18, 0);
    scene.add(chamber.group);

    // Sample the 3D suspended particle-cloud N emblem directly from /logo-glass.webp!
    let coreParticleHome: Float32Array | null = null;
    let coreParticlePos: Float32Array | null = null;
    let coreParticleGeo: THREE.BufferGeometry | null = null;
    const coreUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    };

    const coreImg = new Image();
    coreImg.crossOrigin = 'anonymous';
    coreImg.src = '/logo-glass.webp';
    coreImg.onload = () => {
      const sampleRes = 156;
      const off = document.createElement('canvas');
      off.width = sampleRes;
      off.height = sampleRes;
      const octx = off.getContext('2d', { willReadFrequently: true });
      if (!octx) return;
      octx.drawImage(coreImg, 0, 0, sampleRes, sampleRes);
      const imgData = octx.getImageData(0, 0, sampleRes, sampleRes).data;

      const pts: number[] = [];
      const cols: number[] = [];
      const sz: number[] = [];
      const step = 3;
      for (let py = 0; py < sampleRes; py += step) {
        for (let px = 0; px < sampleRes; px += step) {
          const idx = (py * sampleRes + px) * 4;
          const a = imgData[idx + 3];
          if (a < 110) continue;
          const nx = (px / sampleRes - 0.5) * 3.15 + (Math.random() - 0.5) * 0.05;
          const ny = -(py / sampleRes - 0.5) * 3.15 + (Math.random() - 0.5) * 0.05;
          const nz = (Math.random() - 0.5) * 0.52;
          pts.push(nx, ny, nz);

          // Luminous desaturated pearl-cyan/violet-amber crystalline core look
          const r = Math.min(1, (imgData[idx] / 255) * 0.85 + 0.2);
          const g = Math.min(1, (imgData[idx + 1] / 255) * 0.85 + 0.2);
          const b = Math.min(1, (imgData[idx + 2] / 255) * 0.9 + 0.22);
          cols.push(r, g, b);
          sz.push(2.1 + Math.random() * 3.8);
        }
      }

      coreParticleHome = new Float32Array(pts);
      coreParticlePos = new Float32Array(pts);
      coreParticleGeo = new THREE.BufferGeometry();
      coreParticleGeo.setAttribute('position', new THREE.BufferAttribute(coreParticlePos, 3));
      coreParticleGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cols), 3));
      coreParticleGeo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(sz), 1));

      const coreMat = new THREE.ShaderMaterial({
        uniforms: coreUniforms,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute float aSize;
          uniform float uPixelRatio;
          varying vec3 vColor;
          void main() {
            vColor = color;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = aSize * uPixelRatio * (16.5 / max(2.0, -mv.z));
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uOpacity;
          varying vec3 vColor;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float ring = smoothstep(0.5, 0.1, d);
            gl_FragColor = vec4(vColor, ring * 0.92 * uOpacity);
          }
        `,
      });
      chamber.coreGroup.add(new THREE.Points(coreParticleGeo, coreMat));
      onReady?.();
    };
    coreImg.onerror = () => {
      onReady?.();
    };

    // 5. Act V Contact Wireframe Globe
    const globe = buildContactGlobe();
    scene.add(globe.lines);

    // Smooth pointer tracking
    const targetPtr = new THREE.Vector2(0, 0);
    const curPtr = new THREE.Vector2(0, 0);
    const onPointerMove = (e: PointerEvent) => {
      targetPtr.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetPtr.y = -(e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const smoothstep = (e0: number, e1: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };

    let alive = true;
    let rafId = 0;
    let contactBlend = 0;
    const clock = new THREE.Clock();

    const tick = () => {
      if (!alive) return;
      rafId = requestAnimationFrame(tick);

      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const p = scrollProgressRef.current;
      const vel = scrollVelocityRef.current;

      curPtr.lerp(targetPtr, Math.min(1, dt * 5.2));
      const targetContact = contactRef.current ? 1 : 0;
      contactBlend += (targetContact - contactBlend) * Math.min(1, dt * 4.5);

      // Update moving optical rim lights based on pointer
      cyanRimLight.position.x = -3.0 + curPtr.x * 2.6;
      cyanRimLight.position.y = -2.2 + curPtr.y * 2.2;
      cobaltLight.position.x = 3.2 - curPtr.x * 2.0;

      // Subtle cinematic camera parallax + gentle scroll velocity banking
      camera.position.x = curPtr.x * 0.34;
      camera.position.y = curPtr.y * 0.22;
      camera.position.z = 7.6 + contactBlend * 1.1;
      camera.rotation.z = -vel * 0.015;
      camera.lookAt(0, 0, 0);

      // --- ACT I (0.00 -> 0.16) & ACT II (0.16 -> 0.38): Hero Refractive Emblem ---
      const act2T = smoothstep(0.06, 0.27, p);
      const heroExit = smoothstep(0.32, 0.44, p);
      const heroVis = (1 - heroExit) * (1 - contactBlend * 0.55);

      heroAnchor.visible = heroVis > 0.01;
      if (heroAnchor.visible) {
        const hoverBob = prefersReduced ? 0 : Math.sin(t * 1.15) * 0.09;
        heroAnchor.position.y = 0.42 - act2T * 0.36 + hoverBob + heroExit * 7.2;
        heroAnchor.position.z = act2T * 1.15 - contactBlend * 1.4;

        // Iconic floating Active Theory scale at Act I (0.78), surging to 1.85 & rotating edge-on in Act II!
        const baseScale = 0.78 + act2T * 1.08;
        emblem.group.scale.setScalar(baseScale);
        emblem.group.rotation.y = act2T * 1.42 + curPtr.x * 0.28 + Math.sin(t * 0.45) * 0.05;
        emblem.group.rotation.x = -curPtr.y * 0.2 + act2T * 0.08;

        emblem.glassMat.opacity = heroVis;
        emblem.fresnelUniforms.uTime.value = t;
        emblem.fresnelUniforms.uPointer.value.copy(curPtr);
        emblem.fresnelUniforms.uOpacity.value = heroVis;

        // Twin lower ribbons gracefully descend & fade out as Act II kicks in
        const ribbonVis = (1 - smoothstep(0.04, 0.2, p)) * (1 - contactBlend);
        ribbons.group.visible = ribbonVis > 0.01;
        ribbons.group.position.y = -smoothstep(0.02, 0.2, p) * 2.8;
        ribbons.group.rotation.y = curPtr.x * 0.18;
        ribbons.ribbonMat.opacity = ribbonVis * 0.96;
      }

      // --- Bokeh Dust Field (strongest across Act II & transitions) ---
      bokehUniforms.uTime.value = t;
      bokehUniforms.uOpacity.value = (0.28 + smoothstep(0.08, 0.25, p) * 0.65) * (1 - contactBlend * 0.7);

      // --- ACT III (0.36 -> 0.78): Central Iridescent Spine Helix & Particle Nebula ---
      const act3In = smoothstep(0.32, 0.45, p);
      const act3Out = smoothstep(0.70, 0.84, p);
      const act3Vis = act3In * (1 - act3Out) * (1 - contactBlend * 0.8);

      showcaseHelix.group.visible = act3Vis > 0.01;
      if (showcaseHelix.group.visible) {
        // Glide vertically along the spine as user scrolls through cards
        const spineSlide = (p - 0.55) * 10.5;
        showcaseHelix.group.position.y = -spineSlide + (1 - act3In) * -7 + act3Out * 7;
        showcaseHelix.group.rotation.y = t * 0.24 + p * 6.5 + curPtr.x * 0.35;
        showcaseHelix.spineMat.opacity = act3Vis * 0.94;
        showcaseHelix.threadMat.opacity = act3Vis * 0.36;
        showcaseHelix.nebulaUniforms.uTime.value = t;
        showcaseHelix.nebulaUniforms.uOpacity.value = act3Vis;
      }

      // --- ACT IV (0.74 -> 1.00): Dark Containment Chamber + Suspended Particle N + Water ---
      const act4In = smoothstep(0.72, 0.89, p);
      const act4Vis = act4In * (1 - contactBlend * 0.85);
      chamber.group.visible = act4Vis > 0.01;
      if (chamber.group.visible) {
        chamber.group.position.y = -0.05 - (1 - act4In) * 6.2;
        chamber.group.rotation.y = curPtr.x * 0.14;
        chamber.steelMat.opacity = act4Vis;
        chamber.cableMat.opacity = act4Vis;
        chamber.waterUniforms.uTime.value = t;
        chamber.waterUniforms.uOpacity.value = act4Vis * 0.96;
        chamber.waterUniforms.uPointer.value.copy(curPtr);
        coreUniforms.uTime.value = t;
        coreUniforms.uOpacity.value = act4Vis;

        // Living 3D particle-cloud N core reacts to mouse hover inside the containment chamber!
        if (coreParticleHome && coreParticlePos && coreParticleGeo && !prefersReduced) {
          chamber.coreGroup.rotation.y = Math.sin(t * 0.42) * 0.28 + curPtr.x * 0.32;
          chamber.coreGroup.rotation.x = curPtr.y * 0.18;

          // Subtle breathing scatter burst near pointer in normalized chamber space
          const px3 = curPtr.x * 2.2;
          const py3 = curPtr.y * 1.9;
          const count = coreParticleHome.length / 3;
          for (let i = 0; i < count; i++) {
            const ix = i * 3;
            const hx = coreParticleHome[ix];
            const hy = coreParticleHome[ix + 1];
            const hz = coreParticleHome[ix + 2];

            const breathe = 1 + Math.sin(t * 1.2 + i * 0.13) * 0.035;
            let tx = hx * breathe;
            let ty = hy * breathe;
            let tz = hz + Math.sin(t * 1.5 + hx * 2.2) * 0.05;

            const dx = tx - px3;
            const dy = ty - py3;
            const dist = Math.hypot(dx, dy);
            if (dist < 1.05 && dist > 0.01) {
              const push = (1 - dist / 1.05) * 0.65;
              tx += (dx / dist) * push;
              ty += (dy / dist) * push;
              tz += push * 0.7;
            }

            coreParticlePos[ix] += (tx - coreParticlePos[ix]) * Math.min(1, dt * 6.5);
            coreParticlePos[ix + 1] += (ty - coreParticlePos[ix + 1]) * Math.min(1, dt * 6.5);
            coreParticlePos[ix + 2] += (tz - coreParticlePos[ix + 2]) * Math.min(1, dt * 6.5);
          }
          coreParticleGeo.attributes.position.needsUpdate = true;
        }
      }

      // --- ACT V: Contact Rotating Wireframe Optical Globe ---
      globe.lines.visible = contactBlend > 0.01;
      if (globe.lines.visible) {
        globe.mat.opacity = contactBlend * 0.28;
        globe.lines.rotation.y = t * 0.12 + curPtr.x * 0.25;
        globe.lines.rotation.x = 0.2 + curPtr.y * 0.14;
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [scrollProgressRef, scrollVelocityRef, onReady]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
