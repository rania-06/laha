import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { FastForward } from 'lucide-react';
import * as THREE from 'three';
import { REGIONS } from '../data/startups';
import type { Language } from '../i18n/translations';
import {
  createLahaSculpture,
  isWebGLAvailable,
  scheduleNextFrame,
  type LahaSculptureController,
} from '../three/lahaSculpture';
import { LahaLogo } from './LahaLogo';

interface CinematicIntroOverlayProps {
  lang: Language;
  /** Fired right as the cinematic dissolve starts so the main UI can rise smoothly underneath */
  onRevealStart: () => void;
  /** Fired once the dissolve finishes and WebGL hands off cleanly to Hero3DStage */
  onComplete: () => void;
}

const INTRO_PLAY_SEC = 3.25;
const NATURAL_EXIT_MS = 980;
const SKIP_EXIT_MS = 540;

function easeOutQuint(t: number): number {
  const c = Math.min(Math.max(t, 0), 1);
  return 1 - Math.pow(1 - c, 5);
}

function easeInOutCubic(t: number): number {
  const c = Math.min(Math.max(t, 0), 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function CinematicIntroOverlay({
  lang,
  onRevealStart,
  onComplete,
}: CinematicIntroOverlayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const [isExiting, setIsExiting] = useState(false);
  const [exitDurationMs, setExitDurationMs] = useState(NATURAL_EXIT_MS);
  const [webglReady, setWebglReady] = useState(true);
  const [actStage, setActStage] = useState<1 | 2>(1);

  const exitStartMsRef = useRef<number | null>(null);
  const exitDurationRef = useRef(NATURAL_EXIT_MS);
  const exitTimerRef = useRef<number | null>(null);
  const completeCalledRef = useRef(false);
  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);
  onRevealStartRef.current = onRevealStart;
  onCompleteRef.current = onComplete;

  const isAr = lang === 'ar';

  const triggerExit = useCallback((isSkip = false) => {
    if (exitStartMsRef.current !== null) return;
    const duration = isSkip ? SKIP_EXIT_MS : NATURAL_EXIT_MS;
    exitStartMsRef.current = performance.now();
    exitDurationRef.current = duration;
    setExitDurationMs(duration);
    setIsExiting(true);

    // Begin revealing the real interface immediately behind the dissolving intro
    onRevealStartRef.current();

    exitTimerRef.current = window.setTimeout(() => {
      if (!completeCalledRef.current) {
        completeCalledRef.current = true;
        onCompleteRef.current();
      }
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  // Keyboard Escape smooth skip
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerExit(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerExit]);

  // Continuous 3D WebGL Choreography that stays alive throughout the entire dissolve handoff
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || !isWebGLAvailable()) {
      setWebglReady(false);
      const t1 = window.setTimeout(() => setActStage(2), 700);
      const t2 = window.setTimeout(() => triggerExit(false), 2400);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }

    let controller: LahaSculptureController | null = null;
    try {
      const rect = container.getBoundingClientRect();
      controller = createLahaSculpture({
        canvas,
        width: rect.width || window.innerWidth,
        height: rect.height || window.innerHeight,
        initialFinish: 'titanium',
        mode: 'intro',
      });
    } catch {
      setWebglReady(false);
      const fallbackTimer = window.setTimeout(() => triggerExit(false), 2200);
      return () => window.clearTimeout(fallbackTimer);
    }

    const activeController = controller;
    const gl = activeController.renderer.getContext();

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      triggerExit(true);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);

    const onResize = () => {
      if (!containerRef.current) return;
      const r = containerRef.current.getBoundingClientRect();
      activeController.resize(r.width, r.height);
    };
    window.addEventListener('resize', onResize);

    const startTime = performance.now();
    let prevTime = startTime;
    let cancelNext: (() => void) | null = null;
    let disposed = false;
    let lastAct: 1 | 2 = 1;

    activeController.camera.position.set(-1.35, -0.25, 9.8);
    activeController.camera.lookAt(0, -0.24, 0);

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = (now - prevTime) / 1000;
      prevTime = now;
      const elapsed = (now - startTime) / 1000;
      const progress = Math.min(elapsed / INTRO_PLAY_SEC, 1);

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      const nextAct: 1 | 2 = elapsed < 1.15 ? 1 : 2;
      if (nextAct !== lastAct) {
        lastAct = nextAct;
        setActStage(nextAct);
      }

      // Act 1 (0.0s -> 1.3s): Precision assembly of the 3D Titanium Laha Emblem
      const assemblyT = easeOutQuint(Math.min(elapsed / 1.3, 1));
      const explodeAmount = (1 - assemblyT) * 1.35;

      // Act 2 (0.95s -> 2.45s): 6 Illuminated Saudi Regional Nodes ignite smoothly
      const constellationReveal = easeOutQuint(
        Math.min(Math.max((elapsed - 0.95) / 1.45, 0), 1)
      );

      // Compute smooth continuous exit glide (0 during intro, 0 -> 1 during dissolve)
      let exitGlide = 0;
      if (exitStartMsRef.current !== null) {
        const rawExit =
          (now - exitStartMsRef.current) / Math.max(exitDurationRef.current, 1);
        exitGlide = easeInOutCubic(Math.min(Math.max(rawExit, 0), 1));
      }

      const camGlideT = easeInOutCubic(Math.min(elapsed / 2.65, 1));
      const isCompact = window.innerWidth < 640;
      const startZ = isCompact ? 11.4 : 9.8;
      const settledZ = isCompact ? 8.1 : 6.95;
      const dissolveTargetZ = isCompact ? 6.6 : 5.55;

      // Gently steer camera slightly toward the Hero 3D Stage column during dissolve for spatial continuity
      const desktopTargetOffsetX =
        window.innerWidth >= 1024 ? (isAr ? 0.65 : -0.65) : 0;

      const camX =
        THREE.MathUtils.lerp(-1.35, 0, camGlideT) +
        desktopTargetOffsetX * exitGlide;
      const camY =
        THREE.MathUtils.lerp(-0.25, 0.16, camGlideT) + 0.1 * exitGlide;
      const camZ =
        THREE.MathUtils.lerp(startZ, settledZ, camGlideT) -
        (settledZ - dissolveTargetZ) * exitGlide;

      activeController.camera.position.set(camX, camY, camZ);
      activeController.camera.lookAt(
        desktopTargetOffsetX * 0.28 * exitGlide,
        isCompact ? -0.34 : -0.22,
        0
      );

      const keyLightSweepAngle = -1.2 + easeOutQuint(progress) * 2.5;
      const targetRotY =
        THREE.MathUtils.lerp(-0.62, 0.08, camGlideT) + exitGlide * 0.22;
      const targetRotX =
        THREE.MathUtils.lerp(0.18, 0.02, camGlideT) - exitGlide * 0.04;

      activeController.update(dt, elapsed, {
        explode: explodeAmount,
        constellationReveal,
        selectedRegion: 'all',
        hoveredRegion: null,
        targetRotX,
        targetRotY,
        autoSpinSpeed: 0.07,
        keyLightSweepAngle,
      });

      activeController.render();

      if (elapsed >= INTRO_PLAY_SEC && exitStartMsRef.current === null) {
        triggerExit(false);
      }

      // Keep rendering smoothly all the way through the dissolve until unmount
      cancelNext = scheduleNextFrame(gl, activeController.isSoftwareGl, tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelNext?.();
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      activeController.dispose();
    };
  }, [isAr, triggerExit]);

  const fadeSec = exitDurationMs / 1000;

  return (
    <motion.div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'الدخول السينمائي لمنصة لها' : 'Laha 3D Cinematic Intro'}
      initial={{ opacity: 1, scale: 1 }}
      animate={
        isExiting
          ? { opacity: 0, scale: 1.045 }
          : { opacity: 1, scale: 1 }
      }
      transition={{ duration: fadeSec, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#050507] text-white select-none ${
        isExiting ? 'pointer-events-none' : ''
      }`}
    >
      {/* Full-viewport WebGL 3D Canvas */}
      {webglReady ? (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 block h-full w-full"
          aria-hidden="true"
        />
      ) : (
        <div
          className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_50%_42%,rgba(41,151,255,0.22),rgba(5,5,7,1)_65%)]"
          aria-hidden="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.86 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="flex h-32 w-32 items-center justify-center rounded-[2rem] border border-white/15 bg-[#121318] shadow-2xl"
          >
            <LahaLogo className="h-16 w-16" inverted />
          </motion.div>
        </div>
      )}

      {/* Subtle top & bottom studio vignettes (zero backdrop-blur over WebGL) */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#050507]/85 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-[#050507] via-[#050507]/88 to-transparent"
        aria-hidden="true"
      />

      {/* Top HUD Bar */}
      <motion.div
        animate={isExiting ? { opacity: 0, y: -12 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        className="duo-safe-container relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between pt-5 sm:pt-7"
      >
        <div className="flex items-center gap-2.5 text-xs font-semibold tracking-wide text-[#a1a1a6]">
          <LahaLogo className="h-6 w-6 shrink-0" inverted />
          <span className="text-white">{isAr ? 'لها' : 'Laha'}</span>
        </div>

        <button
          type="button"
          onClick={() => triggerExit(true)}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/18 bg-[#141418]/92 px-4 py-2 text-xs font-semibold text-[#f5f5f7] transition-all duration-150 hover:border-white/40 hover:bg-[#1f1f25] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2997ff] cursor-pointer sm:px-5"
        >
          <span>{isAr ? 'تخطي' : 'Skip'}</span>
          <FastForward className="h-3.5 w-3.5 text-[#2997ff]" aria-hidden="true" />
        </button>
      </motion.div>

      {/* Bottom Keynote Typography Reveal (glides gently away first as the UI emerges) */}
      <motion.div
        animate={isExiting ? { opacity: 0, y: -18 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="duo-safe-container relative z-10 mx-auto w-full max-w-4xl pb-8 text-center sm:pb-12"
      >
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="text-xs font-semibold tracking-widest text-[#2997ff] uppercase sm:text-sm"
        >
          {isAr
            ? 'تلاقي الشركات الناشئة والعملاء'
            : 'PRECISION REGIONAL MATCHING'}
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.78, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="mt-2.5 text-4xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl"
        >
          {isAr ? 'لها' : 'Laha'}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={actStage >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#b4b4ba] sm:text-base"
        >
          {isAr
            ? 'منصة تجمع الشركات الناشئة بالعملاء المناسبين في كل منطقة بوضوح وسرعة.'
            : 'Connecting standout regional startups with the right clients across every region.'}
        </motion.p>

        {/* Illuminated 6 Regions Strip */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={actStage >= 2 ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: 0.7, delay: 0.14 }}
          className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-medium text-[#8e8e93] sm:text-xs"
        >
          {REGIONS.map((region, idx) => (
            <span key={region.id} className="inline-flex items-center gap-3">
              <span className="text-[#d1d1d6]">{region.hubCity[lang]}</span>
              {idx < REGIONS.length - 1 && (
                <span aria-hidden="true" className="text-[#2997ff]/60">
                  ·
                </span>
              )}
            </span>
          ))}
        </motion.div>

        {/* Precision Hairline Progress Bar */}
        <div className="mx-auto mt-6 h-[2px] w-44 overflow-hidden rounded-full bg-white/12 sm:w-56">
          <div
            ref={progressBarRef}
            className={`h-full w-full rounded-full bg-gradient-to-r from-[#0071e3] via-[#2997ff] to-[#64d2ff] ${
              isAr ? 'origin-right' : 'origin-left'
            }`}
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
