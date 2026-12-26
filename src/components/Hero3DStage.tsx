import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Layers, RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import {
  REGIONS,
  getRegionLabel,
  type RegionId,
  type StartupService,
} from '../data/startups';
import type { Language } from '../i18n/translations';
import {
  createLahaSculpture,
  isWebGLAvailable,
  REGIONAL_NODE_SPECS,
  scheduleNextFrame,
  type LahaSculptureController,
  type SculptureFinish,
} from '../three/lahaSculpture';
import { useTheme } from '../context/ThemeContext';
import { LahaLogo } from './LahaLogo';

interface Hero3DStageProps {
  lang: Language;
  /** Mounts the WebGL renderer cleanly after the intro disposes its WebGL context */
  active: boolean;
  selectedRegion: RegionId | 'all';
  onSelectRegion: (region: RegionId | 'all') => void;
  allStartups: StartupService[];
  totalStartups: number;
  acceptedClientsCount: number;
}

const FINISH_OPTIONS: Array<{
  id: SculptureFinish;
  swatch: string;
  label: { ar: string; en: string };
}> = [
  {
    id: 'titanium',
    swatch: 'bg-[#d2d0cb]',
    label: { ar: 'تيتانيوم', en: 'Titanium' },
  },
  {
    id: 'obsidian',
    swatch: 'bg-[#34363d]',
    label: { ar: 'أوبسيديان', en: 'Obsidian' },
  },
  {
    id: 'sapphire',
    swatch: 'bg-[#2997ff]',
    label: { ar: 'زجاجي', en: 'Sapphire' },
  },
];

export function Hero3DStage({
  lang,
  active,
  selectedRegion,
  onSelectRegion,
  allStartups,
  totalStartups,
  acceptedClientsCount,
}: Hero3DStageProps) {
  const { isDark } = useTheme();
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<LahaSculptureController | null>(null);

  const [finish, setFinish] = useState<SculptureFinish>('titanium');
  const [exploded, setExploded] = useState(false);
  const [hoveredRegion, setHoveredRegion] = useState<RegionId | null>(null);
  const [canvasReady, setCanvasReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  // Refs synced into the zero-GC render loop with physical drag momentum inertia
  const stateRef = useRef({
    exploded: false,
    selectedRegion: selectedRegion as RegionId | 'all',
    hoveredRegion: null as RegionId | null,
    dragRotX: 0.03,
    dragRotY: 0.08,
    velX: 0,
    velY: 0,
    hoverTiltX: 0,
    hoverTiltY: 0,
    isDragging: false,
    pointerDownX: 0,
    pointerDownY: 0,
    dragDistance: 0,
  });

  stateRef.current.exploded = exploded;
  stateRef.current.selectedRegion = selectedRegion;
  stateRef.current.hoveredRegion = hoveredRegion;

  const isAr = lang === 'ar';

  // Gently orient sculpture toward the selected regional node
  useEffect(() => {
    if (selectedRegion === 'all') return;
    const spec = REGIONAL_NODE_SPECS.find((n) => n.id === selectedRegion);
    if (spec) {
      stateRef.current.velX = 0;
      stateRef.current.velY = 0;
      stateRef.current.dragRotY = -spec.angle + Math.PI * 0.42;
      stateRef.current.dragRotX = spec.elevation > 0 ? 0.14 : -0.1;
    }
  }, [selectedRegion]);

  // Update metallic finish live on the Laha emblem
  useEffect(() => {
    controllerRef.current?.setFinish(finish);
  }, [finish]);

  // Adapt lighting, PBR palette, contact shadow & orbital nodes seamlessly on Light/Dark mode switch
  useEffect(() => {
    controllerRef.current?.setTheme(isDark);
  }, [isDark]);

  const activeRegionId =
    hoveredRegion ?? (selectedRegion !== 'all' ? selectedRegion : null);

  const activeRegionCount = useMemo(() => {
    if (!activeRegionId) return totalStartups;
    return allStartups.filter((s) => s.regionId === activeRegionId).length;
  }, [activeRegionId, allStartups, totalStartups]);

  const activeRegionTitle = activeRegionId
    ? getRegionLabel(activeRegionId, lang)
    : isAr
      ? `جميع المناطق (${REGIONS.length})`
      : `All Regions (${REGIONS.length})`;

  // Mount & manage single live WebGL context once intro finishes
  useEffect(() => {
    if (!active) {
      setCanvasReady(false);
      return;
    }

    const container = stageContainerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || !isWebGLAvailable()) {
      setWebglFailed(true);
      return;
    }

    let controller: LahaSculptureController | null = null;
    try {
      const rect = container.getBoundingClientRect();
      controller = createLahaSculpture({
        canvas,
        width: rect.width || 480,
        height: rect.height || 420,
        initialFinish: finish,
        initialIsDark: isDark,
        mode: 'hero',
      });
      controllerRef.current = controller;
      setWebglFailed(false);
    } catch {
      setWebglFailed(true);
      return;
    }

    const activeController = controller;
    const gl = activeController.renderer.getContext();

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let lastRaycastMs = 0;

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const r = canvas.getBoundingClientRect();
      pointerNdc.x = ((clientX - r.left) / Math.max(r.width, 1)) * 2 - 1;
      pointerNdc.y = -((clientY - r.top) / Math.max(r.height, 1)) * 2 + 1;
    };

    const pickRegion = (clientX: number, clientY: number): RegionId | null => {
      updatePointerNdc(clientX, clientY);
      raycaster.setFromCamera(pointerNdc, activeController.camera);
      const hits = raycaster.intersectObjects(activeController.hitMeshes, false);
      if (hits.length > 0) {
        const rid = hits[0].object.userData.regionId as RegionId | undefined;
        return rid ?? null;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      stateRef.current.isDragging = true;
      stateRef.current.pointerDownX = e.clientX;
      stateRef.current.pointerDownY = e.clientY;
      stateRef.current.dragDistance = 0;
      stateRef.current.velX = 0;
      stateRef.current.velY = 0;
      canvas.style.cursor = 'grabbing';
      canvas.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / Math.max(r.width, 1)) * 2 - 1;
      const ny = ((e.clientY - r.top) / Math.max(r.height, 1)) * 2 - 1;

      if (stateRef.current.isDragging) {
        const dx = e.clientX - stateRef.current.pointerDownX;
        const dy = e.clientY - stateRef.current.pointerDownY;
        stateRef.current.dragDistance += Math.hypot(dx, dy);
        stateRef.current.pointerDownX = e.clientX;
        stateRef.current.pointerDownY = e.clientY;

        const rotDeltaY = dx * 0.0085;
        const rotDeltaX = dy * 0.0062;
        stateRef.current.dragRotY += rotDeltaY;
        stateRef.current.dragRotX = THREE.MathUtils.clamp(
          stateRef.current.dragRotX + rotDeltaX,
          -0.62,
          0.62
        );
        stateRef.current.velY = THREE.MathUtils.clamp(rotDeltaY * 14, -1.8, 1.8);
        stateRef.current.velX = THREE.MathUtils.clamp(rotDeltaX * 10, -0.9, 0.9);
        return;
      }

      stateRef.current.hoverTiltY = nx * 0.2;
      stateRef.current.hoverTiltX = ny * 0.12;

      const now = performance.now();
      if (now - lastRaycastMs >= 50) {
        lastRaycastMs = now;
        const picked = pickRegion(e.clientX, e.clientY);
        if (picked !== stateRef.current.hoveredRegion) {
          setHoveredRegion(picked);
        }
        canvas.style.cursor = picked ? 'pointer' : 'grab';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasClick = stateRef.current.dragDistance < 8;
      stateRef.current.isDragging = false;
      canvas.style.cursor = 'grab';
      if (canvas.hasPointerCapture?.(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
      if (wasClick) {
        stateRef.current.velX = 0;
        stateRef.current.velY = 0;
        const clickedRegion = pickRegion(e.clientX, e.clientY);
        if (clickedRegion) {
          onSelectRegion(
            stateRef.current.selectedRegion === clickedRegion
              ? 'all'
              : clickedRegion
          );
        }
      }
    };

    const onPointerLeave = () => {
      stateRef.current.isDragging = false;
      stateRef.current.hoverTiltX = 0;
      stateRef.current.hoverTiltY = 0;
      setHoveredRegion(null);
      canvas.style.cursor = 'grab';
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };

    const onContextRestored = () => {
      setWebglFailed(false);
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerLeave);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('webglcontextlost', onContextLost, false);
    canvas.addEventListener('webglcontextrestored', onContextRestored, false);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width > 10 && height > 10) {
        activeController.resize(width, height);
      }
    });
    resizeObserver.observe(container);

    let isVisible = true;
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    const startTime = performance.now();
    let prevTime = startTime;
    let cancelNext: (() => void) | null = null;
    let disposed = false;

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.08);
      prevTime = now;
      const elapsed = (now - startTime) / 1000;

      if (isVisible) {
        const s = stateRef.current;

        if (!s.isDragging) {
          if (Math.abs(s.velY) > 0.0005 || Math.abs(s.velX) > 0.0005) {
            s.dragRotY += s.velY * dt;
            s.dragRotX = THREE.MathUtils.clamp(
              s.dragRotX + s.velX * dt,
              -0.62,
              0.62
            );
            s.velY = THREE.MathUtils.damp(s.velY, 0, 4.2, dt);
            s.velX = THREE.MathUtils.damp(s.velX, 0, 4.8, dt);
          }
        }

        // Adapt camera framing cleanly across phone, Duo single/spanned, tablet & laptop
        const aspect = activeController.camera.aspect;
        const aspectBonus = aspect < 0.9 ? 1.1 : aspect < 1.15 ? 0.5 : 0;
        const targetCamZ = 6.55 + aspectBonus;
        activeController.camera.position.z = THREE.MathUtils.damp(
          activeController.camera.position.z,
          targetCamZ,
          5.2,
          dt
        );
        activeController.camera.lookAt(0, -0.02, 0);

        activeController.update(dt, elapsed, {
          explode: s.exploded ? 1.0 : 0.0,
          constellationReveal: 1,
          selectedRegion: s.selectedRegion,
          hoveredRegion: s.hoveredRegion,
          targetRotX: s.dragRotX + s.hoverTiltX,
          targetRotY: s.dragRotY + s.hoverTiltY,
          autoSpinSpeed:
            s.isDragging || s.selectedRegion !== 'all' ? 0.02 : 0.11,
        });
        activeController.render();
      }

      cancelNext = scheduleNextFrame(gl, activeController.isSoftwareGl, tick);
    };

    tick();
    setCanvasReady(true);

    return () => {
      disposed = true;
      cancelNext?.();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerLeave);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      activeController.dispose();
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  return (
    <div
      ref={stageContainerRef}
      className="relative flex h-full min-h-[300px] flex-col justify-between overflow-visible bg-transparent sm:min-h-[360px] lg:min-h-[410px]"
    >
      {/* Whisper-soft seamless ambient radial halo (fades fully to transparent with zero edges) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 bg-[radial-gradient(circle_at_50%_46%,rgba(0,113,227,0.075),transparent_62%)] dark:bg-[radial-gradient(circle_at_50%_46%,rgba(41,151,255,0.13),transparent_62%)]"
      />

      {/* Transparent Borderless Live 3D WebGL Canvas */}
      {!webglFailed ? (
        <canvas
          ref={canvasRef}
          aria-label={
            isAr
              ? 'مشهد ثلاثي الأبعاد تفاعلي لشعار لها والمناطق الست'
              : 'Interactive 3D Laha Titanium Emblem & Regional Constellation'
          }
          className={`absolute inset-0 block h-full w-full touch-pan-y transition-opacity duration-500 ${
            canvasReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : (
        <div
          className="absolute inset-0 flex items-center justify-center"
          aria-hidden="true"
        >
          <div className="flex h-28 w-28 items-center justify-center rounded-3xl border border-[#d2d2d7]/70 bg-[#f5f5f7] shadow-lg dark:border-white/15 dark:bg-[#16171d]">
            <LahaLogo className="h-14 w-14" inverted={isDark} />
          </div>
        </div>
      )}

      {/* Top Unboxed Editorial Region Readout (Zero-Pill Discipline, Zero backdrop-blur over WebGL) */}
      <div className="pointer-events-none relative z-10 flex items-center justify-center pt-1 sm:justify-end sm:px-2">
        <div className="inline-flex max-w-full items-center gap-2 text-xs text-[#515154] dark:text-[#a1a1a6]">
          <span className="truncate font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
            {activeRegionTitle}
          </span>
          <span aria-hidden="true" className="text-[#86868b] dark:text-[#636366]">
            ·
          </span>
          <span className="shrink-0 font-medium tabular-nums">
            {acceptedClientsCount > 0
              ? isAr
                ? `${activeRegionCount} شركة · ${acceptedClientsCount} عميل`
                : `${activeRegionCount} startups · ${acceptedClientsCount} accepted`
              : isAr
                ? `${activeRegionCount} شركة ناشئة`
                : `${activeRegionCount} active startups`}
          </span>
        </div>
      </div>

      {/* Bottom Ultra-Clean Floating Dock (Adapts seamlessly to Daylight & Dark modes) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none relative z-10 mt-auto flex items-center justify-center pb-1 pt-2"
      >
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-[#d2d2d7]/80 bg-white/94 px-2.5 py-1.5 text-[#1d1d1f] shadow-[0_4px_18px_rgba(0,0,0,0.06)] transition-colors dark:border-white/14 dark:bg-[#14151a]/94 dark:text-white dark:shadow-none">
          {/* Metallic Finish Swatches */}
          <div
            role="group"
            aria-label={isAr ? 'خامة التيتانيوم' : 'Titanium Finish'}
            className="inline-flex items-center gap-1.5"
          >
            {FINISH_OPTIONS.map((opt) => {
              const selected = finish === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFinish(opt.id)}
                  aria-pressed={selected}
                  aria-label={opt.label[lang]}
                  title={opt.label[lang]}
                  className={`flex h-7 w-7 items-center justify-center rounded-full transition-transform duration-150 active:scale-90 cursor-pointer ${
                    selected
                      ? 'ring-2 ring-[#1d1d1f] ring-offset-2 ring-offset-white dark:ring-white dark:ring-offset-[#14151a]'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  <span
                    className={`h-3.5 w-3.5 rounded-full border border-black/20 dark:border-white/15 ${opt.swatch}`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          <span
            aria-hidden="true"
            className="h-4 w-px bg-[#d2d2d7] dark:bg-white/15"
          />

          {selectedRegion !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectRegion('all')}
              aria-label={isAr ? 'عرض جميع المناطق' : 'Show all regions'}
              title={isAr ? 'عرض جميع المناطق' : 'Show all regions'}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#0071e3] transition-all duration-150 hover:bg-black/5 active:scale-95 dark:text-[#64d2ff] dark:hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setExploded((prev) => !prev)}
            aria-pressed={exploded}
            aria-label={
              exploded
                ? isAr
                  ? 'تجميع الطبقات'
                  : 'Assemble layers'
                : isAr
                  ? 'تفكيك الطبقات'
                  : 'Explode layers'
            }
            title={
              exploded
                ? isAr
                  ? 'تجميع'
                  : 'Assemble'
                : isAr
                  ? 'طبقات'
                  : 'Explode'
            }
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-all duration-150 active:scale-95 cursor-pointer ${
              exploded
                ? 'bg-[#0071e3] text-white'
                : 'text-[#1d1d1f] hover:bg-black/5 dark:text-[#f5f5f7] dark:hover:bg-white/10'
            }`}
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
