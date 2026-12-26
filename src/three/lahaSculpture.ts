import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { RegionId } from '../data/startups';

export type SculptureFinish = 'titanium' | 'obsidian' | 'sapphire';

export interface RegionalNodeSpec {
  id: RegionId;
  /** Angle around the orbital constellation ring (radians) */
  angle: number;
  /** Vertical offset relative to the orbital plane */
  elevation: number;
  /** Orbital radius */
  radius: number;
}

/**
 * 6 Saudi regional hubs arranged in a balanced 3D orbital constellation
 * around the central Laha titanium & sapphire emblem.
 */
export const REGIONAL_NODE_SPECS: RegionalNodeSpec[] = [
  { id: 'riyadh', angle: 0.34, elevation: 0.28, radius: 2.38 },
  { id: 'makkah', angle: 1.38, elevation: -0.26, radius: 2.44 },
  { id: 'eastern', angle: 2.42, elevation: 0.34, radius: 2.4 },
  { id: 'madinah', angle: 3.46, elevation: -0.18, radius: 2.38 },
  { id: 'qassim', angle: 4.5, elevation: 0.3, radius: 2.46 },
  { id: 'asir', angle: 5.52, elevation: -0.32, radius: 2.4 },
];

export interface FinishPalette {
  frameColor: number;
  armColor: number;
  chassisColor: number;
  glassColor: number;
  arcColor: number;
  arcEmissive: number;
  orbColor: number;
  rimLightColor: number;
  ringColor: number;
}

const DARK_FINISH_PALETTES: Record<SculptureFinish, FinishPalette> = {
  titanium: {
    frameColor: 0xd2d0cb,
    armColor: 0xe8e6e1,
    chassisColor: 0x3b3d44,
    glassColor: 0x101828,
    arcColor: 0x2997ff,
    arcEmissive: 0x0a66e6,
    orbColor: 0x5cc3ff,
    rimLightColor: 0x38a3ff,
    ringColor: 0x8f949e,
  },
  obsidian: {
    frameColor: 0x34363d,
    armColor: 0x626672,
    chassisColor: 0x17181c,
    glassColor: 0x080b12,
    arcColor: 0x5ac8fa,
    arcEmissive: 0x1680d8,
    orbColor: 0x7ad7ff,
    rimLightColor: 0x5ac8fa,
    ringColor: 0x4f535e,
  },
  sapphire: {
    frameColor: 0x26416b,
    armColor: 0x9ec5f8,
    chassisColor: 0x14223b,
    glassColor: 0x0a1c3a,
    arcColor: 0x64d2ff,
    arcEmissive: 0x1f92f5,
    orbColor: 0x9de6ff,
    rimLightColor: 0x64d2ff,
    ringColor: 0x5882ba,
  },
};

/**
 * Richer, high-contrast studio metal & sapphire tones calibrated for crisp legibility on pure white Daylight mode.
 */
const LIGHT_FINISH_PALETTES: Record<SculptureFinish, FinishPalette> = {
  titanium: {
    frameColor: 0x989ca6,
    armColor: 0xc2c6cf,
    chassisColor: 0x2b2d34,
    glassColor: 0x0e1a2e,
    arcColor: 0x0071e3,
    arcEmissive: 0x0052b0,
    orbColor: 0x0a84ff,
    rimLightColor: 0x0071e3,
    ringColor: 0x636874,
  },
  obsidian: {
    frameColor: 0x22242a,
    armColor: 0x454954,
    chassisColor: 0x111216,
    glassColor: 0x070a12,
    arcColor: 0x0071e3,
    arcEmissive: 0x0055c4,
    orbColor: 0x2997ff,
    rimLightColor: 0x0071e3,
    ringColor: 0x3b3f4a,
  },
  sapphire: {
    frameColor: 0x1a3560,
    armColor: 0x4d82c8,
    chassisColor: 0x0f1f3a,
    glassColor: 0x081730,
    arcColor: 0x0071e3,
    arcEmissive: 0x005ac2,
    orbColor: 0x38bdf8,
    rimLightColor: 0x0284c7,
    ringColor: 0x3b6399,
  },
};

/**
 * Soft procedural radial shadow texture for physically grounding the floating sculpture in Light Mode.
 */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, cx);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    grad.addColorStop(0.45, 'rgba(15, 23, 42, 0.14)');
    grad.addColorStop(0.8, 'rgba(15, 23, 42, 0.03)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const SOFTWARE_GL_REGEX =
  /swiftshader|llvmpipe|softpipe|mesa\s+offscreen|microsoft basic render|angle.*google.*swiftshader/i;

let cachedIsSoftwareGl: boolean | null = null;

/**
 * Detects software WebGL rasterizers via GPU renderer string (never User-Agent).
 */
export function detectSoftwareWebGL(
  existingGl?: WebGLRenderingContext | WebGL2RenderingContext | null
): boolean {
  if (cachedIsSoftwareGl !== null) return cachedIsSoftwareGl;
  if (typeof window === 'undefined') return false;

  let probeCanvas: HTMLCanvasElement | null = null;
  let gl = existingGl ?? null;

  try {
    if (!gl) {
      probeCanvas = document.createElement('canvas');
      gl =
        (probeCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
        (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
    }
    if (!gl) {
      cachedIsSoftwareGl = false;
      return false;
    }

    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(
      debugExt
        ? gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)
        : gl.getParameter(gl.RENDERER)
    );
    cachedIsSoftwareGl = SOFTWARE_GL_REGEX.test(rendererStr);
  } catch {
    cachedIsSoftwareGl = false;
  } finally {
    if (probeCanvas && gl) {
      const loseCtx = gl.getExtension('WEBGL_lose_context');
      loseCtx?.loseContext();
    }
  }

  return cachedIsSoftwareGl;
}

/**
 * Checks whether WebGL is supported in this browser environment.
 */
export function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    const loseCtx = gl.getExtension('WEBGL_lose_context');
    loseCtx?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Software-GL frame pacer: waits for rasterizer fence completion before scheduling
 * the next frame so software WebGL stays responsive and never starves the main thread.
 */
export function scheduleNextFrame(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  isSoftwareGl: boolean,
  cb: () => void
): () => void {
  let cancelled = false;
  let rafId = 0;
  let timerId = 0;

  if (!isSoftwareGl) {
    rafId = window.requestAnimationFrame(() => {
      if (!cancelled) cb();
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }

  const isWebGL2 =
    typeof WebGL2RenderingContext !== 'undefined' &&
    gl instanceof WebGL2RenderingContext;

  if (isWebGL2) {
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();

    const poll = () => {
      if (cancelled) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      if (!sync) {
        rafId = window.requestAnimationFrame(() => {
          if (!cancelled) cb();
        });
        return;
      }
      const status = gl.clientWaitSync(sync, 0, 0);
      if (
        status === gl.ALREADY_SIGNALED ||
        status === gl.CONDITION_SATISFIED ||
        status === gl.WAIT_FAILED
      ) {
        gl.deleteSync(sync);
        timerId = window.setTimeout(() => {
          if (!cancelled) cb();
        }, 16);
      } else {
        timerId = window.setTimeout(poll, 8);
      }
    };
    timerId = window.setTimeout(poll, 16);
  } else {
    timerId = window.setTimeout(() => {
      if (!cancelled) cb();
    }, 33);
  }

  return () => {
    cancelled = true;
    window.cancelAnimationFrame(rafId);
    window.clearTimeout(timerId);
  };
}

/**
 * Procedural brushed titanium micro-grain texture (zero external URLs).
 */
function createBrushedTitaniumTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y++) {
      const shade = 112 + Math.floor((Math.sin(y * 0.73) * 0.5 + 0.5) * 32);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, size, 1);
    }

    for (let i = 0; i < 240; i++) {
      const y = (i * 47) % size;
      const x = (i * 83) % size;
      const len = 40 + ((i * 29) % 140);
      const bright = i % 2 === 0 ? 156 : 96;
      ctx.fillStyle = `rgba(${bright},${bright},${bright},0.22)`;
      ctx.fillRect(x, y, len, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Helper to create a rounded rectangle THREE.Shape centered at (0, 0).
 */
function createRoundedRectShape(
  width: number,
  height: number,
  radius: number
): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.48, hh * 0.48);
  const shape = new THREE.Shape();

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  return shape;
}

/**
 * Helper to create a rounded square path (used as a hollow hole inside the titanium bezel frame).
 */
function createRoundedSquarePath(size: number, radius: number): THREE.Path {
  const half = size / 2;
  const r = Math.min(radius, half * 0.48);
  const path = new THREE.Path();

  path.moveTo(-half + r, -half);
  path.lineTo(half - r, -half);
  path.quadraticCurveTo(half, -half, half, -half + r);
  path.lineTo(half, half - r);
  path.quadraticCurveTo(half, half, half - r, half);
  path.lineTo(-half + r, half);
  path.quadraticCurveTo(-half, half, -half, half - r);
  path.lineTo(-half, -half + r);
  path.quadraticCurveTo(-half, -half, -half + r, -half);

  return path;
}

/**
 * Builds the extruded primary "ل / L" geometric monolith arm faithfully matching LahaLogo.tsx.
 */
function createLahaArmShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.46, 0.58);
  s.lineTo(-0.24, 0.58);
  s.lineTo(-0.24, -0.2);
  s.quadraticCurveTo(-0.24, -0.34, -0.1, -0.34);
  s.lineTo(0.46, -0.34);
  s.quadraticCurveTo(0.56, -0.34, 0.56, -0.45);
  s.quadraticCurveTo(0.56, -0.56, 0.46, -0.56);
  s.lineTo(-0.18, -0.56);
  s.quadraticCurveTo(-0.46, -0.56, -0.46, -0.26);
  s.closePath();
  return s;
}

export interface RegionalNodeHandle {
  id: RegionId;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  coreMaterial: THREE.MeshStandardMaterial;
  haloMesh: THREE.Mesh;
  haloMaterial: THREE.MeshStandardMaterial;
  hitMesh: THREE.Mesh;
  arcMesh: THREE.Mesh;
  arcMaterial: THREE.MeshBasicMaterial;
  basePosition: THREE.Vector3;
  angle: number;
}

export interface LahaSculptureUpdateState {
  /** 0 = fully assembled, 1 = exploded layers, >1 = intro assembly spread */
  explode: number;
  /** 0..1 visibility/ignition progression of regional nodes */
  constellationReveal: number;
  /** Active selected region in marketplace or 'all' */
  selectedRegion: RegionId | 'all';
  /** Currently hovered region from raycasting */
  hoveredRegion: RegionId | null;
  /** Target rotation from pointer tilt/drag */
  targetRotX: number;
  targetRotY: number;
  /** Continuous slow idle rotation speed */
  autoSpinSpeed: number;
  /** Optional sweeping studio key-light angle during intro */
  keyLightSweepAngle?: number;
}

export interface LahaSculptureController {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  rootGroup: THREE.Group;
  emblemGroup: THREE.Group;
  constellationGroup: THREE.Group;
  regionalNodes: RegionalNodeHandle[];
  hitMeshes: THREE.Mesh[];
  isSoftwareGl: boolean;
  setFinish: (finish: SculptureFinish) => void;
  setTheme: (isDark: boolean) => void;
  resize: (width: number, height: number) => void;
  update: (dt: number, elapsed: number, state: LahaSculptureUpdateState) => void;
  render: () => void;
  dispose: () => void;
}

export interface CreateLahaSculptureOptions {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  initialFinish?: SculptureFinish;
  initialIsDark?: boolean;
  mode: 'intro' | 'hero';
}

/**
 * Constructs the procedural 8-part Titanium & Sapphire Glass Laha 3D Emblem,
 * 6 interactive illuminated Saudi regional beacon nodes, dual gyroscopic rings,
 * RoomEnvironment studio IBL, and InstancedMesh ambient stardust.
 */
export function createLahaSculpture(
  options: CreateLahaSculptureOptions
): LahaSculptureController {
  const {
    canvas,
    width,
    height,
    mode,
    initialFinish = 'titanium',
    initialIsDark = true,
  } = options;

  const isSoftwareGl = detectSoftwareWebGL();
  const isHeroTransparent = mode === 'hero';
  let currentFinish: SculptureFinish = initialFinish;
  let currentIsDark = mode === 'intro' ? true : initialIsDark;

  const safeW = Math.max(width, 2);
  const safeH = Math.max(height, 2);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isSoftwareGl,
    alpha: isHeroTransparent,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });

  const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(safeW, safeH, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = currentIsDark ? 1.18 : 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false;
  if (isHeroTransparent) {
    renderer.setClearColor(0x000000, 0);
  }

  const scene = new THREE.Scene();
  if (isHeroTransparent) {
    scene.background = null;
    scene.fog = null;
  } else {
    scene.background = new THREE.Color(0x050507);
    scene.fog = new THREE.FogExp2(0x050507, 0.048);
  }

  const camera = new THREE.PerspectiveCamera(
    mode === 'intro' ? 35 : 37,
    safeW / safeH,
    0.1,
    60
  );
  camera.position.set(0, 0.14, mode === 'intro' ? 8.2 : 6.55);
  camera.lookAt(0, 0, 0);

  // Studio Image-Based Lighting (IBL) via RoomEnvironment for realistic metallic & crystal speculars
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = isSoftwareGl ? 0.95 : 1.18;
  roomEnv.dispose();
  pmremGenerator.dispose();

  // Balanced 3-Point Studio Lighting + Focal Sapphire Core Glow
  const hemiLight = new THREE.HemisphereLight(
    currentIsDark ? 0xdbeafe : 0xffffff,
    currentIsDark ? 0x11131a : 0xdde4ef,
    currentIsDark ? 0.88 : 1.18
  );
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff6eb, 2.55);
  keyLight.position.set(4.5, 5.2, 5.6);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38a3ff, 3.1);
  rimLight.position.set(-5.2, 2.5, -4.4);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xa5c8ff, 1.05);
  fillLight.position.set(-3.6, -3.0, 3.8);
  scene.add(fillLight);

  const corePointLight = new THREE.PointLight(0x2997ff, 2.4, 8.2, 1.8);
  corePointLight.position.set(0.4, 0.55, 1.1);
  scene.add(corePointLight);

  // Procedural brushed titanium texture (zero external URLs, zero 404s)
  const brushedTexture = createBrushedTitaniumTexture();
  const palette = (
    currentIsDark ? DARK_FINISH_PALETTES : LIGHT_FINISH_PALETTES
  )[initialFinish];

  const titaniumFrameMat = new THREE.MeshPhysicalMaterial({
    color: palette.frameColor,
    metalness: 0.92,
    roughness: 0.23,
    roughnessMap: brushedTexture,
    bumpMap: brushedTexture,
    bumpScale: 0.008,
    clearcoat: 0.36,
    clearcoatRoughness: 0.18,
  });

  const titaniumArmMat = new THREE.MeshPhysicalMaterial({
    color: palette.armColor,
    metalness: 0.94,
    roughness: 0.17,
    roughnessMap: brushedTexture,
    bumpMap: brushedTexture,
    bumpScale: 0.006,
    clearcoat: 0.45,
    clearcoatRoughness: 0.14,
  });

  const backChassisMat = new THREE.MeshStandardMaterial({
    color: palette.chassisColor,
    metalness: 0.85,
    roughness: 0.36,
    roughnessMap: brushedTexture,
  });

  const innerTrimMat = new THREE.MeshStandardMaterial({
    color: palette.arcColor,
    metalness: 0.78,
    roughness: 0.22,
    emissive: palette.arcEmissive,
    emissiveIntensity: 0.38,
  });

  const sapphireGlassMat = new THREE.MeshPhysicalMaterial({
    color: palette.glassColor,
    metalness: 0.15,
    roughness: 0.07,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 0.95,
    transparent: true,
    opacity: isSoftwareGl ? 0.88 : 0.82,
  });

  const cobaltArcMat = new THREE.MeshPhysicalMaterial({
    color: palette.arcColor,
    metalness: 0.35,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    emissive: palette.arcEmissive,
    emissiveIntensity: 0.98,
  });

  const orbCoreMat = new THREE.MeshStandardMaterial({
    color: palette.orbColor,
    metalness: 0.2,
    roughness: 0.1,
    emissive: palette.arcColor,
    emissiveIntensity: 1.65,
  });

  const orbitalRingMat = new THREE.MeshStandardMaterial({
    color: palette.ringColor,
    metalness: 0.88,
    roughness: 0.26,
  });

  // ===========================================================================
  // Scene Hierarchy Root
  // ===========================================================================
  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  // ===========================================================================
  // 1. Composite 8-Part Laha Titanium & Sapphire Glass Emblem
  // ===========================================================================
  const emblemGroup = new THREE.Group();
  rootGroup.add(emblemGroup);

  const outerFrameShape = createRoundedRectShape(2.14, 2.14, 0.52);
  outerFrameShape.holes.push(createRoundedSquarePath(1.74, 0.38));
  const outerFrameGeo = new THREE.ExtrudeGeometry(outerFrameShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: isSoftwareGl ? 2 : 5,
    curveSegments: isSoftwareGl ? 14 : 24,
  });
  outerFrameGeo.center();
  const outerFrameMesh = new THREE.Mesh(outerFrameGeo, titaniumFrameMat);
  emblemGroup.add(outerFrameMesh);

  const innerTrimShape = createRoundedRectShape(1.78, 1.78, 0.39);
  innerTrimShape.holes.push(createRoundedSquarePath(1.66, 0.35));
  const innerTrimGeo = new THREE.ExtrudeGeometry(innerTrimShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: isSoftwareGl ? 14 : 20,
  });
  innerTrimGeo.center();
  const innerTrimMesh = new THREE.Mesh(innerTrimGeo, innerTrimMat);
  innerTrimMesh.position.z = 0.04;
  emblemGroup.add(innerTrimMesh);

  const glassPlateShape = createRoundedRectShape(1.7, 1.7, 0.36);
  const glassPlateGeo = new THREE.ExtrudeGeometry(glassPlateShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: isSoftwareGl ? 2 : 4,
    curveSegments: isSoftwareGl ? 12 : 20,
  });
  glassPlateGeo.center();
  const glassPlateMesh = new THREE.Mesh(glassPlateGeo, sapphireGlassMat);
  glassPlateMesh.position.z = -0.02;
  emblemGroup.add(glassPlateMesh);

  const chassisShape = createRoundedRectShape(1.94, 1.94, 0.44);
  const chassisGeo = new THREE.ExtrudeGeometry(chassisShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: isSoftwareGl ? 12 : 20,
  });
  chassisGeo.center();
  const chassisMesh = new THREE.Mesh(chassisGeo, backChassisMat);
  chassisMesh.position.z = -0.18;
  emblemGroup.add(chassisMesh);

  const studGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.06, 12);
  studGeo.rotateX(Math.PI / 2);
  const studsGroup = new THREE.Group();
  (
    [
      [-0.78, 0.78],
      [0.78, 0.78],
      [-0.78, -0.78],
      [0.78, -0.78],
    ] as [number, number][]
  ).forEach(([x, y]) => {
    const stud = new THREE.Mesh(studGeo, titaniumArmMat);
    stud.position.set(x, y, -0.24);
    studsGroup.add(stud);
  });
  emblemGroup.add(studsGroup);

  const armShape = createLahaArmShape();
  const armGeo = new THREE.ExtrudeGeometry(armShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.034,
    bevelSegments: isSoftwareGl ? 2 : 5,
    curveSegments: isSoftwareGl ? 12 : 22,
  });
  armGeo.translate(0, 0, -0.08);
  const armMesh = new THREE.Mesh(armGeo, titaniumArmMat);
  armMesh.position.set(0, 0, 0.16);
  emblemGroup.add(armMesh);

  const arcCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 0.44, 0.19),
    new THREE.Vector3(0.32, 0.34, 0.24),
    new THREE.Vector3(0.46, 0.14, 0.22),
    new THREE.Vector3(0.42, -0.12, 0.17),
    new THREE.Vector3(0.18, -0.24, 0.15),
  ]);
  const arcGeo = new THREE.TubeGeometry(
    arcCurve,
    isSoftwareGl ? 24 : 44,
    0.072,
    isSoftwareGl ? 10 : 18,
    false
  );
  const arcMesh = new THREE.Mesh(arcGeo, cobaltArcMat);
  emblemGroup.add(arcMesh);

  const orbGroup = new THREE.Group();
  orbGroup.position.set(0.46, 0.48, 0.23);
  const orbCoreGeo = new THREE.SphereGeometry(
    0.135,
    isSoftwareGl ? 16 : 28,
    isSoftwareGl ? 16 : 28
  );
  const orbCoreMesh = new THREE.Mesh(orbCoreGeo, orbCoreMat);
  orbGroup.add(orbCoreMesh);
  const orbCollarGeo = new THREE.TorusGeometry(0.195, 0.018, 12, 32);
  const orbCollarMesh = new THREE.Mesh(orbCollarGeo, titaniumArmMat);
  orbCollarMesh.rotation.set(0.55, 0.4, 0);
  orbGroup.add(orbCollarMesh);
  emblemGroup.add(orbGroup);

  // ===========================================================================
  // 2. Dual Orbital Gimbal Rings + 6 Illuminated Saudi Regional Nodes
  // ===========================================================================
  const constellationGroup = new THREE.Group();
  rootGroup.add(constellationGroup);

  const innerOrbitGeo = new THREE.TorusGeometry(
    1.88,
    0.011,
    10,
    isSoftwareGl ? 48 : 96
  );
  const innerOrbitMesh = new THREE.Mesh(innerOrbitGeo, orbitalRingMat);
  innerOrbitMesh.rotation.set(Math.PI / 2 - 0.38, 0.24, 0);
  constellationGroup.add(innerOrbitMesh);

  const outerOrbitGeo = new THREE.TorusGeometry(
    2.42,
    0.014,
    10,
    isSoftwareGl ? 56 : 112
  );
  const outerOrbitMesh = new THREE.Mesh(outerOrbitGeo, orbitalRingMat);
  outerOrbitMesh.rotation.set(Math.PI / 2 + 0.22, -0.14, 0);
  constellationGroup.add(outerOrbitMesh);

  const nodeCoreGeo = new THREE.SphereGeometry(
    0.095,
    isSoftwareGl ? 12 : 20,
    isSoftwareGl ? 12 : 20
  );
  const nodeHaloGeo = new THREE.TorusGeometry(0.165, 0.014, 8, 28);
  const nodeHitGeo = new THREE.SphereGeometry(0.36, 10, 10);
  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });

  const regionalNodes: RegionalNodeHandle[] = [];
  const hitMeshes: THREE.Mesh[] = [];

  REGIONAL_NODE_SPECS.forEach((spec) => {
    const x = Math.cos(spec.angle) * spec.radius;
    const z = Math.sin(spec.angle) * spec.radius;
    const y = spec.elevation;
    const basePosition = new THREE.Vector3(x, y, z);

    const nodeGroup = new THREE.Group();
    nodeGroup.position.copy(basePosition);

    const coreMaterial = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      metalness: 0.25,
      roughness: 0.15,
      emissive: 0x2997ff,
      emissiveIntensity: 1.15,
      transparent: true,
      opacity: 1,
    });
    const coreMesh = new THREE.Mesh(nodeCoreGeo, coreMaterial);
    nodeGroup.add(coreMesh);

    const haloMaterial = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.85,
      roughness: 0.2,
      emissive: 0x0071e3,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.85,
    });
    const haloMesh = new THREE.Mesh(nodeHaloGeo, haloMaterial);
    haloMesh.rotation.set(Math.PI / 2.4, spec.angle, 0);
    nodeGroup.add(haloMesh);

    const hitMesh = new THREE.Mesh(nodeHitGeo, hitMaterial);
    hitMesh.userData.regionId = spec.id;
    nodeGroup.add(hitMesh);
    hitMeshes.push(hitMesh);

    const midPoint = basePosition
      .clone()
      .multiplyScalar(0.55)
      .add(new THREE.Vector3(0, spec.elevation >= 0 ? 0.36 : -0.32, 0.12));
    const linkCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(
        Math.cos(spec.angle) * 0.95,
        spec.elevation * 0.22,
        Math.sin(spec.angle) * 0.36
      ),
      midPoint,
      basePosition
    );
    const arcLinkGeo = new THREE.TubeGeometry(
      linkCurve,
      isSoftwareGl ? 14 : 24,
      0.008,
      6,
      false
    );
    const arcMaterial = new THREE.MeshBasicMaterial({
      color: 0x2997ff,
      transparent: true,
      opacity: 0.22,
    });
    const arcMesh = new THREE.Mesh(arcLinkGeo, arcMaterial);
    constellationGroup.add(arcMesh);
    constellationGroup.add(nodeGroup);

    regionalNodes.push({
      id: spec.id,
      group: nodeGroup,
      coreMesh,
      coreMaterial,
      haloMesh,
      haloMaterial,
      hitMesh,
      arcMesh,
      arcMaterial,
      basePosition,
      angle: spec.angle,
    });
  });

  // ===========================================================================
  // 3. InstancedMesh Ambient Micro-Stardust Field (1 Draw Call)
  // ===========================================================================
  const particleCount = isSoftwareGl ? 48 : mode === 'intro' ? 145 : 96;
  const particleGeo = new THREE.OctahedronGeometry(0.021, 0);
  const particleMat = new THREE.MeshBasicMaterial({
    color: 0x9ec5fe,
    transparent: true,
    opacity: 0.38,
  });
  const particleMesh = new THREE.InstancedMesh(
    particleGeo,
    particleMat,
    particleCount
  );
  const dummy = new THREE.Object3D();

  for (let i = 0; i < particleCount; i++) {
    const t = i / particleCount;
    const r = 2.7 + ((i * 73) % 100) * 0.034;
    const theta = t * Math.PI * 2 * 5.3 + i * 0.41;
    const y = (((i * 37) % 100) / 100 - 0.5) * 4.4;
    const scale = 0.52 + ((i * 19) % 100) * 0.011;

    dummy.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r - 0.7);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    particleMesh.setMatrixAt(i, dummy.matrix);
  }
  particleMesh.instanceMatrix.needsUpdate = true;
  particleMesh.computeBoundingSphere();
  scene.add(particleMesh);

  // Soft Apple-studio radial floor shadow plane (visible in Daylight hero mode to ground the floating object)
  const contactShadowTexture = createContactShadowTexture();
  const contactShadowGeo = new THREE.PlaneGeometry(4.2, 4.2);
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: isHeroTransparent && !currentIsDark ? 0.52 : 0,
  });
  const contactShadowMesh = new THREE.Mesh(contactShadowGeo, contactShadowMat);
  contactShadowMesh.rotation.x = -Math.PI / 2;
  contactShadowMesh.position.set(0, -1.78, 0);
  contactShadowMesh.visible = isHeroTransparent && !currentIsDark;
  scene.add(contactShadowMesh);

  // Explodable emblem part handles cached once (zero GC in loop)
  const explodeParts: Array<{
    obj: THREE.Object3D;
    base: THREE.Vector3;
    offset: THREE.Vector3;
  }> = [
    {
      obj: outerFrameMesh,
      base: new THREE.Vector3(0, 0, 0),
      offset: new THREE.Vector3(0, 0, 0.18),
    },
    {
      obj: innerTrimMesh,
      base: new THREE.Vector3(0, 0, 0.04),
      offset: new THREE.Vector3(0, 0, 0.44),
    },
    {
      obj: glassPlateMesh,
      base: new THREE.Vector3(0, 0, -0.02),
      offset: new THREE.Vector3(0, 0, -0.25),
    },
    {
      obj: chassisMesh,
      base: new THREE.Vector3(0, 0, -0.18),
      offset: new THREE.Vector3(0, 0, -0.78),
    },
    {
      obj: studsGroup,
      base: new THREE.Vector3(0, 0, 0),
      offset: new THREE.Vector3(0, 0, -1.05),
    },
    {
      obj: armMesh,
      base: new THREE.Vector3(0, 0, 0.16),
      offset: new THREE.Vector3(-0.22, -0.1, 0.68),
    },
    {
      obj: arcMesh,
      base: new THREE.Vector3(0, 0, 0),
      offset: new THREE.Vector3(0.28, 0.14, 0.94),
    },
    {
      obj: orbGroup,
      base: new THREE.Vector3(0.46, 0.48, 0.23),
      offset: new THREE.Vector3(0.42, 0.38, 1.15),
    },
  ];

  // Damped runtime state variables
  let currentExplode = mode === 'intro' ? 1.38 : 0;
  let currentRotX = 0;
  let currentRotY = mode === 'intro' ? -0.62 : 0.08;
  let idleAngle = 0;

  const applyAppearance = () => {
    const paletteMap = currentIsDark
      ? DARK_FINISH_PALETTES
      : LIGHT_FINISH_PALETTES;
    const p = paletteMap[currentFinish];

    titaniumFrameMat.color.setHex(p.frameColor);
    titaniumArmMat.color.setHex(p.armColor);
    backChassisMat.color.setHex(p.chassisColor);
    sapphireGlassMat.color.setHex(p.glassColor);
    innerTrimMat.color.setHex(p.arcColor);
    innerTrimMat.emissive.setHex(p.arcEmissive);
    cobaltArcMat.color.setHex(p.arcColor);
    cobaltArcMat.emissive.setHex(p.arcEmissive);
    orbCoreMat.color.setHex(p.orbColor);
    orbCoreMat.emissive.setHex(p.arcColor);
    rimLight.color.setHex(p.rimLightColor);
    corePointLight.color.setHex(p.arcColor);
    orbitalRingMat.color.setHex(p.ringColor);

    if (currentIsDark) {
      hemiLight.color.setHex(0xdbeafe);
      hemiLight.groundColor.setHex(0x11131a);
      hemiLight.intensity = 0.88;
      keyLight.intensity = 2.55;
      fillLight.intensity = 1.05;
      rimLight.intensity = 3.1;
      renderer.toneMappingExposure = 1.18;
      particleMat.color.setHex(0x9ec5fe);
      particleMat.opacity = 0.38;
      contactShadowMat.opacity = 0;
      contactShadowMesh.visible = false;
      for (let i = 0; i < regionalNodes.length; i++) {
        regionalNodes[i].haloMaterial.color.setHex(0xcbd5e1);
        regionalNodes[i].arcMaterial.color.setHex(0x2997ff);
      }
    } else {
      hemiLight.color.setHex(0xffffff);
      hemiLight.groundColor.setHex(0xdde4ef);
      hemiLight.intensity = 1.18;
      keyLight.intensity = 2.75;
      fillLight.intensity = 1.35;
      rimLight.intensity = 2.6;
      renderer.toneMappingExposure = 1.08;
      particleMat.color.setHex(0x0071e3);
      particleMat.opacity = 0.24;
      contactShadowMat.opacity = isHeroTransparent ? 0.52 : 0;
      contactShadowMesh.visible = isHeroTransparent;
      for (let i = 0; i < regionalNodes.length; i++) {
        regionalNodes[i].haloMaterial.color.setHex(0x475569);
        regionalNodes[i].arcMaterial.color.setHex(0x0066cc);
      }
    }
  };

  applyAppearance();

  const setFinish = (finish: SculptureFinish) => {
    currentFinish = finish;
    applyAppearance();
  };

  const setTheme = (isDark: boolean) => {
    if (mode === 'intro') return;
    currentIsDark = isDark;
    applyAppearance();
  };

  const resize = (nextW: number, nextH: number) => {
    const w = Math.max(nextW, 2);
    const h = Math.max(nextH, 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  const update = (
    dt: number,
    elapsed: number,
    state: LahaSculptureUpdateState
  ) => {
    const clampedDt = Math.min(Math.max(dt, 0.001), 0.08);

    // 1. Smoothly damp exploded layers and subtle vertical breathing float
    currentExplode = THREE.MathUtils.damp(
      currentExplode,
      state.explode,
      6.8,
      clampedDt
    );

    const floatWave = Math.sin(elapsed * 1.25);
    emblemGroup.position.set(0, floatWave * 0.055, 0);
    if (contactShadowMesh.visible) {
      contactShadowMesh.scale.setScalar(1 - floatWave * 0.035);
    }

    for (let i = 0; i < explodeParts.length; i++) {
      const p = explodeParts[i];
      p.obj.position.set(
        p.base.x + p.offset.x * currentExplode,
        p.base.y + p.offset.y * currentExplode,
        p.base.z + p.offset.z * currentExplode
      );
    }

    // 2. Smooth root rotation (idle drift + interactive pointer tilt/drag with momentum)
    idleAngle += state.autoSpinSpeed * clampedDt;
    const goalRotY = state.targetRotY + idleAngle;
    const goalRotX = state.targetRotX;

    currentRotX = THREE.MathUtils.damp(currentRotX, goalRotX, 6.2, clampedDt);
    currentRotY = THREE.MathUtils.damp(currentRotY, goalRotY, 6.2, clampedDt);

    rootGroup.rotation.x = currentRotX;
    rootGroup.rotation.y = currentRotY;

    orbCollarMesh.rotation.z = elapsed * 0.85;
    orbCollarMesh.rotation.x = 0.55 + Math.sin(elapsed * 0.7) * 0.18;

    // Sweeping keynote studio key light
    if (typeof state.keyLightSweepAngle === 'number') {
      const a = state.keyLightSweepAngle;
      keyLight.position.set(Math.cos(a) * 6.4, 4.5, Math.sin(a) * 5.8 + 1.6);
    } else {
      keyLight.position.set(
        4.5 + Math.sin(elapsed * 0.42) * 1.15,
        5.1,
        5.6 + Math.cos(elapsed * 0.42) * 0.65
      );
    }

    // 3. Orbital rings gyroscopic drift
    innerOrbitMesh.rotation.z = elapsed * 0.2;
    outerOrbitMesh.rotation.z = -elapsed * 0.11;
    constellationGroup.rotation.y = elapsed * 0.07;

    // 4. 6 Regional constellation nodes illumination & active-region highlight
    const reveal = THREE.MathUtils.clamp(state.constellationReveal, 0, 1);
    const hasSpecificRegion = state.selectedRegion !== 'all';

    for (let i = 0; i < regionalNodes.length; i++) {
      const node = regionalNodes[i];
      const staggerStart = i * 0.1;
      const localReveal = THREE.MathUtils.clamp(
        (reveal - staggerStart) / 0.34,
        0,
        1
      );

      const isSelected = state.selectedRegion === node.id;
      const isHovered = state.hoveredRegion === node.id;

      const targetScale =
        localReveal *
        (isSelected ? 1.55 : isHovered ? 1.32 : hasSpecificRegion ? 0.82 : 1.0);
      const nextScale = THREE.MathUtils.damp(
        node.group.scale.x,
        Math.max(targetScale, 0.0001),
        8,
        clampedDt
      );
      node.group.scale.setScalar(nextScale);
      node.group.visible = nextScale > 0.02;

      node.group.position.y =
        node.basePosition.y + Math.sin(elapsed * 1.55 + i * 1.1) * 0.045;
      node.haloMesh.rotation.z = elapsed * (isSelected ? 1.4 : 0.55) + i;

      const targetCoreEmissive = currentIsDark
        ? isSelected
          ? 2.85
          : isHovered
            ? 2.1
            : hasSpecificRegion
              ? 0.55
              : 1.25
        : isSelected
          ? 1.75
          : isHovered
            ? 1.3
            : hasSpecificRegion
              ? 0.35
              : 0.72;

      node.coreMaterial.emissiveIntensity = THREE.MathUtils.damp(
        node.coreMaterial.emissiveIntensity,
        targetCoreEmissive,
        7,
        clampedDt
      );

      if (currentIsDark) {
        node.coreMaterial.color.setHex(
          isSelected ? 0xe0f2fe : isHovered ? 0xbae6fd : 0x7dd3fc
        );
      } else {
        node.coreMaterial.color.setHex(
          isSelected ? 0x0055cc : isHovered ? 0x0071e3 : 0x0284c7
        );
      }

      const targetArcOpacity =
        localReveal *
        (currentIsDark
          ? isSelected
            ? 0.82
            : isHovered
              ? 0.58
              : hasSpecificRegion
                ? 0.1
                : 0.22
          : isSelected
            ? 0.86
            : isHovered
              ? 0.62
              : hasSpecificRegion
                ? 0.16
                : 0.32);

      node.arcMaterial.opacity = THREE.MathUtils.damp(
        node.arcMaterial.opacity,
        targetArcOpacity,
        7,
        clampedDt
      );
      node.arcMesh.visible = node.arcMaterial.opacity > 0.015;
    }

    // 5. Ambient instanced stardust slow drift
    particleMesh.rotation.y = elapsed * 0.026;
    particleMesh.rotation.x = Math.sin(elapsed * 0.14) * 0.04;
  };

  const render = () => {
    renderer.render(scene, camera);
  };

  const dispose = () => {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry?.dispose();
        const mat = obj.material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else {
          mat?.dispose();
        }
      }
    });
    brushedTexture.dispose();
    contactShadowTexture.dispose();
    envTarget.dispose();
    renderer.dispose();
  };

  return {
    renderer,
    scene,
    camera,
    rootGroup,
    emblemGroup,
    constellationGroup,
    regionalNodes,
    hitMeshes,
    isSoftwareGl,
    setFinish,
    setTheme,
    resize,
    update,
    render,
    dispose,
  };
}
