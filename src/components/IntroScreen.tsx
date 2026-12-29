import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface IntroScreenProps {
  onExitStart?: () => void;
  onComplete: () => void;
}

interface Point {
  x: number;
  y: number;
}

interface Branch {
  points: Point[];
  alpha: number;
  width: number;
}

interface SwarmParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  tint: 0 | 1 | 2; // 0: white, 1: cyan, 2: blue
  life: number;
  maxLife: number;
}

interface BgStar {
  x: number;
  y: number;
  r: number;
  a: number;
  phase: number;
}

/**
 * Smooth pseudo-noise using layered non-harmonic sines so the lightning
 * writhes and flows continuously every frame without harsh snapping.
 */
function flowNoise(u: number, time: number, seed: number): number {
  return (
    Math.sin(u * 13.7 - time * 2.7 + seed) * 0.42 +
    Math.sin(u * 29.3 - time * 4.6 + seed * 1.9) * 0.28 +
    Math.cos(u * 53.1 + time * 6.5 + seed * 0.7) * 0.17 +
    Math.sin(u * 91.7 - time * 9.8 + seed * 3.1) * 0.13
  );
}

/** Creates a reusable pre-rendered radial glow sprite so per-frame stamping stays GPU-fast. */
function makeGlowSprite(size: number, stops: [number, string][]): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gctx = c.getContext('2d');
  if (gctx) {
    const half = size / 2;
    const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, size, size);
  }
  return c;
}

/**
 * Samples the signature S-curved lightning path from the reference video (00:00–00:04):
 * top-right curve -> bold sweep left across center -> lower S-bend -> bottom exit.
 */
function sampleMainBolt(width: number, height: number, time: number): Point[] {
  const steps = width < 640 ? 64 : 92;
  const pts: Point[] = [];
  const amp = Math.min(width * 0.055, 48);
  const driftX = Math.sin(time * 0.48) * width * 0.018;

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const y = -28 + u * (height + 56);

    const baseS =
      0.51 +
      Math.sin(u * Math.PI * 1.9 + 0.38) * 0.105 +
      Math.sin(u * Math.PI * 3.8 - 0.5) * 0.022 +
      (u - 0.5) * -0.095;

    const crackle =
      flowNoise(u, time, 1.4) * amp * 0.72 +
      flowNoise(u * 1.8, time * 1.45, 7.2) * amp * 0.28;

    pts.push({
      x: width * baseS + driftX + crackle,
      y,
    });
  }

  return pts;
}

/** Generates organic secondary forks that grow and ripple along the main bolt. */
function sampleBranches(main: Point[], time: number, width: number): Branch[] {
  const branches: Branch[] = [];
  const branchSpecs = [
    { u: 0.17, dir: -1, len: 0.14, seed: 2.1, phase: 0.0 },
    { u: 0.27, dir: 1, len: 0.12, seed: 4.7, phase: 1.4 },
    { u: 0.36, dir: -1, len: 0.1, seed: 6.3, phase: 2.6 },
    { u: 0.48, dir: 1, len: 0.13, seed: 8.9, phase: 3.9 },
    { u: 0.61, dir: -1, len: 0.15, seed: 11.2, phase: 5.1 },
    { u: 0.74, dir: 1, len: 0.11, seed: 13.5, phase: 0.8 },
    { u: 0.84, dir: -1, len: 0.1, seed: 15.8, phase: 2.2 },
  ];

  const maxSpan = Math.min(width * 0.22, 185);

  for (const spec of branchSpecs) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.65 + spec.phase);
    const flicker = 0.72 + 0.28 * Math.sin(time * 6.8 + spec.seed);
    const alpha = Math.pow(pulse, 1.35) * flicker * 0.85;
    if (alpha < 0.08) continue;

    const idx = Math.min(main.length - 1, Math.max(0, Math.floor(spec.u * (main.length - 1))));
    const origin = main[idx];
    const segs = 10;
    const pts: Point[] = [{ x: origin.x, y: origin.y }];
    const lenPx = maxSpan * (0.65 + pulse * 0.65) * (spec.len / 0.13);

    for (let s = 1; s <= segs; s++) {
      const f = s / segs;
      const wobble = flowNoise(f * 1.4 + spec.u, time * 1.6, spec.seed) * 26 * f;
      pts.push({
        x: origin.x + spec.dir * lenPx * f * 0.85 + wobble,
        y: origin.y + lenPx * f * 0.78 + Math.cos(f * 9 + time * 5 + spec.seed) * 8 * f,
      });
    }

    branches.push({
      points: pts,
      alpha,
      width: 1.5 + pulse * 1.2,
    });
  }

  return branches;
}

function strokePolyline(ctx: CanvasRenderingContext2D, pts: Point[]) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.stroke();
}

export function IntroScreen({ onExitStart, onComplete }: IntroScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const pctRef = useRef<HTMLSpanElement | null>(null);
  const onExitStartRef = useRef(onExitStart);
  const onCompleteRef = useRef(onComplete);
  onExitStartRef.current = onExitStart;
  onCompleteRef.current = onComplete;

  const [exiting, setExiting] = useState(false);
  const progressRef = useRef(0);
  const exitingRef = useRef(false);

  // Smooth auto-loading progress (0% -> 100%) driven via direct DOM refs — ZERO React re-renders per frame!
  useEffect(() => {
    const start = performance.now();
    const loadDuration = 4600;
    let raf = 0;
    let exitTimer = 0;
    let finishTimer = 0;
    let lastPct = -1;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / loadDuration);
      const eased = t < 0.65 ? t * 1.04 : 0.676 + ((t - 0.65) / 0.35) * 0.324;
      const pct = Math.min(100, Math.round(eased * 100));
      progressRef.current = t;

      // GPU-composited scaleX update (zero layout thrash!)
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${Math.min(1, eased)})`;
      }
      if (pct !== lastPct && pctRef.current) {
        lastPct = pct;
        pctRef.current.textContent = `${pct}%`;
      }

      if (t < 1) {
        raf = window.requestAnimationFrame(tick);
      } else {
        if (barRef.current) barRef.current.style.transform = 'scaleX(1)';
        if (pctRef.current) pctRef.current.textContent = '100%';
        exitTimer = window.setTimeout(() => {
          exitingRef.current = true;
          setExiting(true);
          onExitStartRef.current?.();
        }, 90);
        finishTimer = window.setTimeout(() => onCompleteRef.current(), 430);
      }
    };

    raf = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(exitTimer);
      window.clearTimeout(finishTimer);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Pre-rendered offscreen glow sprites eliminate expensive per-frame createRadialGradient allocations
    const cloudSprite = makeGlowSprite(128, [
      [0, 'rgba(37, 99, 235, 0.28)'],
      [0.42, 'rgba(29, 78, 216, 0.12)'],
      [1, 'rgba(2, 6, 18, 0)'],
    ]);
    const pulseSprite = makeGlowSprite(64, [
      [0, 'rgba(255, 255, 255, 0.96)'],
      [0.3, 'rgba(125, 211, 252, 0.72)'],
      [1, 'rgba(37, 99, 235, 0)'],
    ]);
    const dotSprites = [
      makeGlowSprite(24, [
        [0, 'rgba(255, 255, 255, 1)'],
        [0.45, 'rgba(224, 242, 254, 0.55)'],
        [1, 'rgba(255, 255, 255, 0)'],
      ]),
      makeGlowSprite(24, [
        [0, 'rgba(186, 230, 253, 1)'],
        [0.45, 'rgba(56, 189, 248, 0.6)'],
        [1, 'rgba(56, 189, 248, 0)'],
      ]),
      makeGlowSprite(24, [
        [0, 'rgba(147, 197, 253, 1)'],
        [0.45, 'rgba(37, 99, 235, 0.55)'],
        [1, 'rgba(37, 99, 235, 0)'],
      ]),
    ];

    let rafId = 0;
    let width = 0;
    let height = 0;
    let startTime = performance.now();
    let lastNow = startTime;
    let stars: BgStar[] = [];
    let particles: SwarmParticle[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      stars = Array.from({ length: width < 640 ? 110 : 195 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.35 + 0.3,
        a: Math.random() * 0.72 + 0.2,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const spawnSwarm = (main: Point[], count: number, spreadBand: number) => {
      if (main.length === 0) return;
      const cap = width < 640 ? 220 : 420;
      for (let i = 0; i < count; i++) {
        const bandBias = Math.random() < 0.72;
        const u = bandBias ? 0.22 + Math.random() * 0.56 : Math.random();
        const idx = Math.min(main.length - 1, Math.floor(u * (main.length - 1)));
        const p = main[idx];
        const side = Math.random() < 0.5 ? -1 : 1;
        const speedX = side * (0.55 + Math.random() * (bandBias ? 3.1 : 1.7));
        const speedY = (Math.random() - 0.5) * 0.85;
        const roll = Math.random();
        const tint: 0 | 1 | 2 = roll > 0.42 ? 0 : roll > 0.16 ? 1 : 2;

        particles.push({
          x: p.x + (Math.random() - 0.5) * spreadBand,
          y: p.y + (Math.random() - 0.5) * 44,
          vx: speedX,
          vy: speedY,
          size: (Math.random() * 4.2 + 2.4),
          alpha: Math.random() * 0.85 + 0.15,
          tint,
          life: 0,
          maxLife: 62 + Math.random() * 88,
        });
      }
      if (particles.length > cap) {
        particles = particles.slice(-cap);
      }
    };

    const render = (now: number) => {
      // Clamp frame step and elapsed time >= 0 (rAF timestamp can precede performance.now() on frame 1)
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = Math.max(lastNow, now);
      const frameScale = dt * 60;
      const time = Math.max(0, (now - startTime) / 1000);
      const pVal = progressRef.current;

      ctx.clearRect(0, 0, width, height);

      // 1. Twinkling deep-space starfield (lightweight filled squares/rects for ultra-fast GPU batching on small pinpoints)
      for (const st of stars) {
        const twinkle = prefersReduced ? 1 : 0.68 + 0.32 * Math.sin(time * 2.2 + st.phase);
        ctx.fillStyle = `rgba(232, 242, 255, ${st.a * twinkle})`;
        const d = st.r * 2;
        ctx.fillRect(st.x - st.r, st.y - st.r, d, d);
      }

      // 2. Smooth continuously-moving S-curve lightning bolt & live forks
      const main = sampleMainBolt(width, height, prefersReduced ? 0.4 : time);
      const branches = sampleBranches(main, prefersReduced ? 0.4 : time, width);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Atmospheric electric cloud glow stamped via pre-rendered sprite (10x faster than per-frame gradients!)
      const cloudStep = Math.max(10, Math.floor(main.length / 6));
      const baseCloudR = Math.min(width, height) * 0.42;
      for (let i = 0; i < main.length; i += cloudStep) {
        const pt = main[i];
        const size = baseCloudR * (0.9 + 0.14 * Math.sin(time * 2.4 + i));
        const half = size * 0.5;
        ctx.drawImage(cloudSprite, pt.x - half, pt.y - half, size, size);
      }

      const surge = prefersReduced
        ? 0.9
        : 0.86 + Math.sin(time * 3.4) * 0.08 + Math.sin(time * 9.5) * 0.06;

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Layer A: Wide deep cobalt bloom
      ctx.strokeStyle = `rgba(29, 78, 216, ${0.3 * surge})`;
      ctx.lineWidth = width < 640 ? 26 : 38;
      strokePolyline(ctx, main);

      // Layer B: Vibrant electric blue sheath
      ctx.strokeStyle = `rgba(37, 130, 255, ${0.56 * surge})`;
      ctx.lineWidth = width < 640 ? 12 : 17;
      strokePolyline(ctx, main);

      // Layer C: Luminous sky-cyan aura
      ctx.strokeStyle = `rgba(125, 211, 252, ${0.88 * surge})`;
      ctx.lineWidth = width < 640 ? 5.2 : 7.2;
      strokePolyline(ctx, main);

      // Layer D: Blazing pure-white core
      ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, 0.98 * surge)})`;
      ctx.lineWidth = width < 640 ? 2.1 : 2.8;
      strokePolyline(ctx, main);

      // Layer E: Traveling electric plasma pulses stamped with pre-rendered sprite
      if (!prefersReduced && main.length > 2) {
        const pulseSize = width < 640 ? 38 : 54;
        const pulseHalf = pulseSize * 0.5;
        for (let k = 0; k < 3; k++) {
          const raw = (time * 0.48 + k / 3) % 1;
          const uPulse = raw < 0 ? raw + 1 : raw;
          const idx = Math.max(0, Math.min(main.length - 1, Math.floor(uPulse * (main.length - 1))));
          const pt = main[idx];
          if (!pt) continue;
          ctx.drawImage(pulseSprite, pt.x - pulseHalf, pt.y - pulseHalf, pulseSize, pulseSize);
        }
      }

      // Secondary rippling lightning forks
      for (const b of branches) {
        ctx.strokeStyle = `rgba(37, 128, 255, ${0.44 * b.alpha})`;
        ctx.lineWidth = b.width * 5.0;
        strokePolyline(ctx, b.points);

        ctx.strokeStyle = `rgba(125, 211, 252, ${0.82 * b.alpha})`;
        ctx.lineWidth = b.width * 2.1;
        strokePolyline(ctx, b.points);

        ctx.strokeStyle = `rgba(255, 255, 255, ${0.96 * b.alpha})`;
        ctx.lineWidth = b.width * 0.88;
        strokePolyline(ctx, b.points);
      }

      // Opening diagonal energy slash
      if (!prefersReduced && time < 0.72) {
        const slashAlpha = Math.sin((time / 0.72) * Math.PI) * 0.9;
        const midPt = main[Math.floor(main.length * 0.25)];
        const half = Math.min(width * 0.08, 64) * (0.6 + time * 0.7);
        ctx.strokeStyle = `rgba(186, 230, 253, ${slashAlpha})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(midPt.x - half * 0.8, midPt.y + half * 0.75);
        ctx.lineTo(midPt.x + half * 0.8, midPt.y - half * 0.75);
        ctx.stroke();
      }

      // 3. Glowing stardust particle swarm rendered with pre-rendered sprites (super smooth & rich!)
      if (!prefersReduced) {
        const spawnBurst =
          time < 1.15
            ? width < 640
              ? 8
              : 14
            : pVal < 0.95
              ? width < 640
                ? 4
                : 6
              : 2;
        spawnSwarm(main, spawnBurst, time < 1.2 ? 86 : 34);
      }

      const dampingX = Math.pow(0.988, frameScale);
      const dampingY = Math.pow(0.992, frameScale);
      const exitBoost = exitingRef.current ? 1.75 : 1;

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += frameScale;
        if (!prefersReduced) {
          p.x += p.vx * frameScale * exitBoost;
          p.y += p.vy * frameScale;
          p.vx *= dampingX;
          p.vy *= dampingY;
        }
        const fade = Math.max(0, 1 - p.life / p.maxLife);
        if (fade <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.alpha * fade;
        const half = p.size * 0.5;
        ctx.drawImage(dotSprites[p.tint], p.x - half, p.y - half, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    resize();
    const initialMain = sampleMainBolt(width, height, 0.2);
    spawnSwarm(initialMain, width < 640 ? 85 : 160, 72);
    rafId = window.requestAnimationFrame(render);

    window.addEventListener('resize', resize, { passive: true });
    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: exiting ? 0 : 1, scale: exiting ? 1.025 : 1 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#01030a] px-6 text-center select-none will-change-[opacity,transform]"
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      />

      {/* Soft dark vignette around edges while keeping the glowing lightning spine vivid */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(2,6,18,0.16)_0%,rgba(1,4,12,0.5)_64%,#01030a_100%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center">
        {/* Crisp GPU-composited 2-line Welcome headline (no heavy animated blur over canvas!) */}
        <motion.h1
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1.05, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-[clamp(2.3rem,7.8vw,4.9rem)] font-bold leading-[1.06] tracking-tight will-change-[opacity,transform]"
        >
          <span className="block text-white drop-shadow-[0_4px_26px_rgba(0,0,0,0.88)]">
            Welcome To My
          </span>
          <span className="block bg-gradient-to-b from-[#60a5fa] via-[#2563eb] to-[#1d4ed8] bg-clip-text text-transparent drop-shadow-[0_0_34px_rgba(37,99,235,0.78)]">
            Portfolio Website
          </span>
        </motion.h1>

        {/* Loading label + GPU-scaled horizontal bar + direct-DOM % counter */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="mt-7 w-full max-w-[290px] sm:max-w-[360px]"
        >
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-white/95">
            <span>Loading</span>
            <span ref={pctRef} className="font-mono tabular-nums text-white">
              0%
            </span>
          </div>
          <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/20">
            <div
              ref={barRef}
              className="h-full w-full origin-left rounded-full bg-white shadow-[0_0_16px_rgba(125,211,252,0.95)] will-change-transform"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
