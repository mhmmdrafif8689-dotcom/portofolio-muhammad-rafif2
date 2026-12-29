import { useEffect, useRef, useState } from 'react';

interface MorphPortraitStageProps {
  baseSrc: string;
  altSrc: string;
  altText: string;
}

interface EnergyBlob {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  r: number; // normalized relative to min(w, h)
  seed: number;
}

interface EdgeSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  bright: boolean;
}

/** Smooth organic undulating blob path (zero hard circles or boxes). */
function traceOrganicBlob(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  time: number,
  seed: number
) {
  const points = 42;
  ctx.beginPath();
  for (let i = 0; i <= points; i++) {
    const a = (i / points) * Math.PI * 2;
    const wobble =
      1 +
      Math.sin(a * 3 + time * 2.1 + seed) * 0.085 +
      Math.cos(a * 5 - time * 1.7 + seed * 1.7) * 0.055 +
      Math.sin(a * 7 + time * 2.8 + seed * 0.5) * 0.028;
    const rr = radius * wobble;
    const px = cx + Math.cos(a) * rr;
    const py = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

/**
 * Computes the video-accurate organic transformation choreography (00:12–00:24):
 * - Full hero reveal -> melt into real portrait
 * - Localized glowing armor blob blooming across the face
 * - Sweeping down to the left shoulder -> right shoulder
 * - Iconic half-face split reveal (one human eye, one glowing visor eye)
 */
function sampleChoreography(cycleSec: number): EnergyBlob[] {
  const total = 19.0;
  const t = cycleSec % total;

  // 0.0 - 2.3s: Full real portrait (calm breathing moment)
  if (t < 2.3) {
    return [];
  }

  // 2.3 - 5.5s: Glowing energy blob blooms gracefully over the head/mask then pulls back
  if (t < 5.5) {
    const p = (t - 2.3) / 3.2;
    const pulse = Math.sin(p * Math.PI);
    return [{ x: 0.49, y: 0.30, r: 0.34 * easeInOutSine(pulse), seed: 1.2 }];
  }

  // 5.5 - 8.7s: Full armor wave glides slowly from top-right to bottom-left
  if (t < 8.7) {
    const p = (t - 5.5) / 3.2;
    const e = easeInOutSine(p);
    return [
      { x: 0.5 + Math.cos(p * Math.PI) * 0.14, y: 0.15 + e * 0.72, r: 0.62 * Math.sin(p * Math.PI), seed: 2.5 },
      { x: 0.35 + e * 0.3, y: 0.38 + Math.sin(p * Math.PI * 2) * 0.12, r: 0.24 * Math.sin(p * Math.PI), seed: 4.1 },
    ];
  }

  // 8.7 - 11.8s: Smooth shoulder sweep (real face peeks while jacket morphs to armor)
  if (t < 11.8) {
    const p = (t - 8.7) / 3.1;
    const e = easeInOutSine(p);
    return [
      { x: 0.24 + e * 0.56, y: 0.72 - Math.sin(p * Math.PI) * 0.09, r: 0.25 * Math.sin(p * Math.PI * 0.92 + 0.12), seed: 6.3 },
    ];
  }

  // 11.8 - 15.6s: Signature half-face split lingers so visitors can enjoy the reveal
  if (t < 15.6) {
    const p = (t - 11.8) / 3.8;
    const intensity = Math.sin(p * Math.PI);
    return [
      { x: 0.61 - Math.sin(p * Math.PI) * 0.04, y: 0.34, r: 0.28 * easeInOutSine(intensity), seed: 8.7 },
      { x: 0.64, y: 0.58, r: 0.19 * easeInOutSine(intensity), seed: 10.2 },
    ];
  }

  // 15.6 - 19.0s: Full armor transformation sweep then dissolve gently back to real portrait
  const p = (t - 15.6) / 3.4;
  const wave = Math.sin(p * Math.PI);
  return [
    { x: 0.5, y: 0.52, r: 0.95 * easeInOutSine(wave), seed: 12.1 },
  ];
}

export function MorphPortraitStage({ baseSrc, altSrc, altText }: MorphPortraitStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  const pointerRef = useRef<{ active: boolean; x: number; y: number; smoothX: number; smoothY: number; radius: number }>({
    active: false,
    x: 0.5,
    y: 0.4,
    smoothX: 0.5,
    smoothY: 0.4,
    radius: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const baseImg = new Image();
    const altImg = new Image();
    if (/^https?:\/\//i.test(baseSrc)) baseImg.crossOrigin = 'anonymous';
    if (/^https?:\/\//i.test(altSrc)) altImg.crossOrigin = 'anonymous';

    let baseReady = false;
    let altReady = false;
    let disposed = false;

    const tryMarkReady = () => {
      if (!disposed && baseReady && altReady) {
        setLoaded(true);
      }
    };

    baseImg.onload = () => {
      baseReady = true;
      tryMarkReady();
    };
    altImg.onload = () => {
      altReady = true;
      tryMarkReady();
    };

    baseImg.src = baseSrc;
    altImg.src = altSrc;

    // Offscreen compositing buffers for crisp transparent cutout masking
    const armorLayer = document.createElement('canvas');
    const armorCtx = armorLayer.getContext('2d');
    const glowLayer = document.createElement('canvas');
    const glowCtx = glowLayer.getContext('2d');
    const maskLayer = document.createElement('canvas');
    const maskCtx = maskLayer.getContext('2d');

    if (!armorCtx || !glowCtx || !maskCtx) return;

    let rafId = 0;
    let width = 360;
    let height = 450;
    let dpr = 1;
    let startTime = performance.now();
    let sparks: EdgeSpark[] = [];
    let isInView = true;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (!rect) return;
      width = Math.max(220, Math.floor(rect.width));
      height = Math.max(275, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      for (const c of [canvas, armorLayer, glowLayer, maskLayer]) {
        c.width = Math.floor(width * dpr);
        c.height = Math.floor(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      armorCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      glowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawContain = (target: CanvasRenderingContext2D, img: HTMLImageElement) => {
      const ir = img.naturalWidth / img.naturalHeight;
      const cr = width / height;
      let dw = width;
      let dh = height;
      let dx = 0;
      let dy = 0;
      if (ir > cr) {
        dh = width / ir;
        dy = height - dh;
      } else {
        dw = height * ir;
        dx = (width - dw) / 2;
      }
      target.drawImage(img, dx, dy, dw, dh);
    };

    const spawnSparksFromBlobs = (blobs: EnergyBlob[], nowSec: number) => {
      if (blobs.length === 0 || sparks.length > 90) return;
      const minDim = Math.min(width, height);
      for (const b of blobs) {
        if (b.r < 0.06 || Math.random() > 0.65) continue;
        const a = Math.random() * Math.PI * 2;
        const rr =
          b.r *
          minDim *
          (1 +
            Math.sin(a * 3 + nowSec * 2.1 + b.seed) * 0.085 +
            Math.cos(a * 5 - nowSec * 1.7 + b.seed * 1.7) * 0.055);
        const sx = b.x * width + Math.cos(a) * rr;
        const sy = b.y * height + Math.sin(a) * rr;
        sparks.push({
          x: sx,
          y: sy,
          vx: Math.cos(a) * (0.4 + Math.random() * 1.4),
          vy: Math.sin(a) * (0.4 + Math.random() * 1.2) - 0.35,
          life: 0,
          maxLife: 24 + Math.random() * 28,
          size: 0.9 + Math.random() * 1.8,
          bright: Math.random() > 0.4,
        });
      }
    };

    const render = (now: number) => {
      if (!isInView || document.hidden) {
        rafId = 0;
        return;
      }
      const elapsedSec = (now - startTime) / 1000;
      ctx.clearRect(0, 0, width, height);

      if (!baseReady) {
        rafId = window.requestAnimationFrame(render);
        return;
      }

      // 1. Draw real transparent student cutout directly onto starry sky (zero black box!)
      drawContain(ctx, baseImg);

      // Determine active organic energy blobs (pointer/touch interactive overrides auto loop smoothly)
      const ptr = pointerRef.current;
      ptr.smoothX += (ptr.x - ptr.smoothX) * 0.1;
      ptr.smoothY += (ptr.y - ptr.smoothY) * 0.1;
      const targetPtrRadius = ptr.active ? 0.33 : 0;
      ptr.radius += (targetPtrRadius - ptr.radius) * 0.075;

      const autoBlobs = sampleChoreography(elapsedSec);
      const blobs: EnergyBlob[] =
        ptr.radius > 0.015
          ? [{ x: ptr.smoothX, y: ptr.smoothY, r: ptr.radius, seed: 3.3 }]
          : autoBlobs;

      if (altReady && blobs.length > 0) {
        const minDim = Math.min(width, height);

        // 2. Build feathered organic mask
        maskCtx.clearRect(0, 0, width, height);
        maskCtx.save();
        maskCtx.filter = 'blur(8px)';
        maskCtx.fillStyle = '#ffffff';
        for (const b of blobs) {
          if (b.r <= 0.01) continue;
          traceOrganicBlob(maskCtx, b.x * width, b.y * height, b.r * minDim, elapsedSec, b.seed);
          maskCtx.fill();
        }
        maskCtx.restore();

        // 3. Clip armored suit cutout cleanly through the organic mask
        armorCtx.clearRect(0, 0, width, height);
        armorCtx.globalCompositeOperation = 'source-over';
        drawContain(armorCtx, altImg);
        armorCtx.globalCompositeOperation = 'destination-in';
        armorCtx.drawImage(maskLayer, 0, 0, width, height);
        armorCtx.globalCompositeOperation = 'source-over';

        // 4. Composite subtle glowing electric-blue edge halo strictly onto the silhouette pixels!
        glowCtx.clearRect(0, 0, width, height);
        glowCtx.globalCompositeOperation = 'source-over';
        drawContain(glowCtx, altImg);
        // Keep only the narrow glowing border ring around the organic blob
        glowCtx.globalCompositeOperation = 'source-in';
        for (const b of blobs) {
          if (b.r <= 0.02 || b.r >= 0.9) continue;
          glowCtx.save();
          glowCtx.strokeStyle = 'rgba(56, 189, 248, 0.95)';
          glowCtx.lineWidth = 7;
          glowCtx.shadowColor = '#2563eb';
          glowCtx.shadowBlur = 18;
          traceOrganicBlob(glowCtx, b.x * width, b.y * height, b.r * minDim, elapsedSec, b.seed);
          glowCtx.stroke();

          glowCtx.strokeStyle = 'rgba(224, 242, 254, 0.95)';
          glowCtx.lineWidth = 2.2;
          glowCtx.stroke();
          glowCtx.restore();
        }
        glowCtx.globalCompositeOperation = 'source-over';

        // Draw transformed armor + glowing nanotech rim directly over the real cutout
        ctx.drawImage(armorLayer, 0, 0, width, height);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.drawImage(glowLayer, 0, 0, width, height);
        ctx.restore();

        // Shed electric sparks right off the morph boundary
        spawnSparksFromBlobs(blobs, elapsedSec);
      }

      // 5. Render drifting nanotech energy sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life++;
        s.x += s.vx;
        s.y += s.vy;
        const alpha = Math.max(0, 1 - s.life / s.maxLife);
        if (alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = s.bright
          ? `rgba(224, 242, 254, ${alpha})`
          : `rgba(56, 189, 248, ${alpha * 0.9})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    resize();
    rafId = window.requestAnimationFrame(render);

    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        const nextVisible = Boolean(entry?.isIntersecting);
        isInView = nextVisible;
        if (nextVisible && !document.hidden && rafId === 0 && !disposed) {
          rafId = window.requestAnimationFrame(render);
        }
      },
      { rootMargin: '120px' }
    );
    if (stageRef.current) visibilityObserver.observe(stageRef.current);

    const onVisibilityChange = () => {
      if (!document.hidden && isInView && rafId === 0 && !disposed) {
        rafId = window.requestAnimationFrame(render);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      disposed = true;
      observer.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [baseSrc, altSrc]);

  const updatePointer = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    pointerRef.current.active = true;
    pointerRef.current.x = (clientX - rect.left) / rect.width;
    pointerRef.current.y = (clientY - rect.top) / rect.height;
  };

  return (
    <div
      ref={stageRef}
      role="img"
      aria-label={altText}
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY)}
      onPointerDown={(e) => updatePointer(e.clientX, e.clientY)}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      onPointerUp={() => {
        pointerRef.current.active = false;
      }}
      onPointerCancel={() => {
        pointerRef.current.active = false;
      }}
      className="relative aspect-[4/5] w-full max-w-[330px] cursor-crosshair select-none touch-pan-y sm:max-w-[380px]"
    >
      {/* Ambient electric blue silhouette glow behind the transparent cutout */}
      <div
        className="pointer-events-none absolute inset-x-4 bottom-4 top-8 rounded-full bg-[radial-gradient(circle_at_50%_46%,rgba(37,99,235,0.45),rgba(56,189,248,0.18)_48%,transparent_75%)] blur-3xl"
        aria-hidden="true"
      />

      {/* Transparent cutout canvas — smooth bottom fade into the starry sky, zero box edges */}
      <canvas
        ref={canvasRef}
        className={`relative z-10 h-full w-full transition-opacity duration-500 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          WebkitMaskImage: 'linear-gradient(to bottom, black 80%, transparent 100%)',
          maskImage: 'linear-gradient(to bottom, black 80%, transparent 100%)',
          filter: 'drop-shadow(0 0 28px rgba(37, 99, 235, 0.32))',
        }}
      />

      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-sky-400/25 border-t-sky-400" />
        </div>
      )}
    </div>
  );
}
