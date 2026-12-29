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
  r: number;
  alpha: number;
  tint: 'white' | 'cyan' | 'blue';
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
 * writhes and flows continuously every single frame without harsh snapping.
 */
function flowNoise(u: number, time: number, seed: number): number {
  return (
    Math.sin(u * 13.7 - time * 2.7 + seed) * 0.42 +
    Math.sin(u * 29.3 - time * 4.6 + seed * 1.9) * 0.28 +
    Math.cos(u * 53.1 + time * 6.5 + seed * 0.7) * 0.17 +
    Math.sin(u * 91.7 - time * 9.8 + seed * 3.1) * 0.13
  );
}

/**
 * Samples the signature S-curved lightning path from the reference video (00:00–00:04):
 * top-right curve -> bold sweep left across center -> lower S-bend -> bottom exit.
 */
function sampleMainBolt(width: number, height: number, time: number): Point[] {
  const steps = width < 640 ? 78 : 112;
  const pts: Point[] = [];
  const amp = Math.min(width * 0.055, 48);

  // Control knots modeled directly from the video frames (00:00–00:04)
  const driftX = Math.sin(time * 0.48) * width * 0.018;

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const y = -28 + u * (height + 56);

    // Graceful S-curve spine matching the exact video silhouette
    const baseS =
      0.51 +
      Math.sin(u * Math.PI * 1.9 + 0.38) * 0.105 +
      Math.sin(u * Math.PI * 3.8 - 0.5) * 0.022 +
      (u - 0.5) * -0.095;

    // Continuous alive ripple that never freezes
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
    { u: 0.36, dir: -1, len: 0.10, seed: 6.3, phase: 2.6 },
    { u: 0.48, dir: 1, len: 0.13, seed: 8.9, phase: 3.9 },
    { u: 0.61, dir: -1, len: 0.15, seed: 11.2, phase: 5.1 },
    { u: 0.74, dir: 1, len: 0.11, seed: 13.5, phase: 0.8 },
    { u: 0.84, dir: -1, len: 0.10, seed: 15.8, phase: 2.2 },
  ];

  const maxSpan = Math.min(width * 0.22, 185);

  for (const spec of branchSpecs) {
    // Each fork breathes slowly in and out so the arc feels genuinely electric and calm
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.65 + spec.phase);
    const flicker = 0.72 + 0.28 * Math.sin(time * 6.8 + spec.seed);
    const alpha = Math.pow(pulse, 1.35) * flicker * 0.82;
    if (alpha < 0.08) continue;

    const idx = Math.min(main.length - 1, Math.max(0, Math.floor(spec.u * (main.length - 1))));
    const origin = main[idx];
    const segs = 12;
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
  const onExitStartRef = useRef(onExitStart);
  const onCompleteRef = useRef(onComplete);
  onExitStartRef.current = onExitStart;
  onCompleteRef.current = onComplete;

  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const progressRef = useRef(0);
  const exitingRef = useRef(false);

  // Smooth auto-loading progress (0% -> 100%) and automatic entry with ZERO buttons
  useEffect(() => {
    const start = performance.now();
    const loadDuration = 4800;
    let raf = 0;
    let exitTimer = 0;
    let finishTimer = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / loadDuration);
      // Smooth feel closely matching 00:01–00:04 in the video
      const eased = t < 0.65 ? t * 1.04 : 0.676 + ((t - 0.65) / 0.35) * 0.324;
      const pct = Math.min(100, Math.round(eased * 100));
      progressRef.current = t;
      setProgress(pct);

      if (t < 1) {
        raf = window.requestAnimationFrame(tick);
      } else {
        setProgress(100);
        // Brief beat at 100%, then crisp switch straight into the portfolio view
        exitTimer = window.setTimeout(() => {
          exitingRef.current = true;
          setExiting(true);
          onExitStartRef.current?.();
        }, 90);
        finishTimer = window.setTimeout(() => onCompleteRef.current(), 410);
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
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let startTime = performance.now();
    let stars: BgStar[] = [];
    let particles: SwarmParticle[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      stars = Array.from({ length: width < 640 ? 115 : 220 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.35 + 0.25,
        a: Math.random() * 0.72 + 0.18,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const spawnSwarm = (main: Point[], count: number, spreadBand: number) => {
      if (main.length === 0) return;
      const cap = width < 640 ? 320 : 620;
      for (let i = 0; i < count; i++) {
        // Focus horizontal stardust swarm across the center band like frame 00:01
        const bandBias = Math.random() < 0.72;
        const u = bandBias ? 0.22 + Math.random() * 0.56 : Math.random();
        const idx = Math.min(main.length - 1, Math.floor(u * (main.length - 1)));
        const p = main[idx];
        const side = Math.random() < 0.5 ? -1 : 1;
        const speedX = side * (0.45 + Math.random() * (bandBias ? 3.2 : 1.7));
        const speedY = (Math.random() - 0.5) * 0.85;
        const roll = Math.random();

        particles.push({
          x: p.x + (Math.random() - 0.5) * spreadBand,
          y: p.y + (Math.random() - 0.5) * 44,
          vx: speedX,
          vy: speedY,
          r: Math.random() * 1.55 + 0.4,
          alpha: Math.random() * 0.82 + 0.18,
          tint: roll > 0.42 ? 'white' : roll > 0.16 ? 'cyan' : 'blue',
          life: 0,
          maxLife: 65 + Math.random() * 95,
        });
      }
      if (particles.length > cap) {
        particles = particles.slice(-cap);
      }
    };

    const render = (now: number) => {
      const time = (now - startTime) / 1000;
      const pVal = progressRef.current;

      ctx.clearRect(0, 0, width, height);

      // 1. Twinkling deep-space starfield
      for (const st of stars) {
        const twinkle = prefersReduced ? 1 : 0.7 + 0.3 * Math.sin(time * 2.2 + st.phase);
        ctx.fillStyle = `rgba(232, 242, 255, ${st.a * twinkle})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Smooth continuously-moving S-curve lightning bolt & live forks
      const main = sampleMainBolt(width, height, prefersReduced ? 0.4 : time);
      const branches = sampleBranches(main, prefersReduced ? 0.4 : time, width);

      // Subtle atmospheric electric cloud/nebula glow hugging the S-curve (matches 00:00–00:04)
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const cloudStep = Math.max(8, Math.floor(main.length / 7));
      for (let i = 0; i < main.length; i += cloudStep) {
        const pt = main[i];
        const radius = Math.min(width, height) * (0.22 + 0.04 * Math.sin(time * 2.5 + i));
        const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, radius);
        g.addColorStop(0, 'rgba(37, 99, 235, 0.24)');
        g.addColorStop(0.42, 'rgba(29, 78, 216, 0.11)');
        g.addColorStop(1, 'rgba(2, 6, 18, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gentle rhythmic surge glow matching electrical energy pulses
      const surge = prefersReduced
        ? 0.9
        : 0.86 + Math.sin(time * 3.4) * 0.08 + Math.sin(time * 9.5) * 0.06;

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Layer A: Wide deep cobalt bloom
      ctx.strokeStyle = `rgba(29, 78, 216, ${0.30 * surge})`;
      ctx.lineWidth = width < 640 ? 28 : 42;
      strokePolyline(ctx, main);

      // Layer B: Vibrant electric blue sheath
      ctx.strokeStyle = `rgba(37, 130, 255, ${0.58 * surge})`;
      ctx.lineWidth = width < 640 ? 13 : 18;
      strokePolyline(ctx, main);

      // Layer C: Luminous sky-cyan aura
      ctx.strokeStyle = `rgba(125, 211, 252, ${0.88 * surge})`;
      ctx.lineWidth = width < 640 ? 5.5 : 7.5;
      strokePolyline(ctx, main);

      // Layer D: Blazing pure-white core
      ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, 0.98 * surge)})`;
      ctx.lineWidth = width < 640 ? 2.2 : 2.9;
      strokePolyline(ctx, main);

      // Layer E: Traveling electric plasma pulses racing down the bolt spine
      if (!prefersReduced && main.length > 2) {
        const pulseCount = 3;
        for (let k = 0; k < pulseCount; k++) {
          const uPulse = ((time * 0.46 + k / pulseCount) % 1);
          const idx = Math.min(main.length - 1, Math.floor(uPulse * (main.length - 1)));
          const pt = main[idx];
          const beadR = width < 640 ? 18 : 26;
          const bead = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, beadR);
          bead.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
          bead.addColorStop(0.28, 'rgba(125, 211, 252, 0.72)');
          bead.addColorStop(1, 'rgba(37, 99, 235, 0)');
          ctx.fillStyle = bead;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, beadR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Secondary rippling lightning forks
      for (const b of branches) {
        ctx.strokeStyle = `rgba(37, 128, 255, ${0.46 * b.alpha})`;
        ctx.lineWidth = b.width * 5.4;
        strokePolyline(ctx, b.points);

        ctx.strokeStyle = `rgba(125, 211, 252, ${0.84 * b.alpha})`;
        ctx.lineWidth = b.width * 2.2;
        strokePolyline(ctx, b.points);

        ctx.strokeStyle = `rgba(255, 255, 255, ${0.96 * b.alpha})`;
        ctx.lineWidth = b.width * 0.9;
        strokePolyline(ctx, b.points);
      }

      // 3. Signature opening diagonal energy slash (frame 00:00 vibe)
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
      ctx.restore();

      // 4. Video-accurate horizontal particle cloud burst (peaks around 00:01–00:02)
      if (!prefersReduced) {
        const spawnBurst =
          time < 1.15
            ? width < 640
              ? 12
              : 22
            : pVal < 0.95
              ? width < 640
                ? 5
                : 9
              : 3;
        spawnSwarm(main, spawnBurst, time < 1.2 ? 90 : 34);
      }

      // Update & render glowing particle swarm
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life++;
        if (!prefersReduced) {
          p.x += p.vx * (exitingRef.current ? 1.8 : 1);
          p.y += p.vy;
          p.vx *= 0.988;
          p.vy *= 0.992;
        }
        const fade = Math.max(0, 1 - p.life / p.maxLife);
        if (fade <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.fillStyle =
          p.tint === 'white'
            ? `rgba(255, 255, 255, ${p.alpha * fade})`
            : p.tint === 'cyan'
              ? `rgba(125, 211, 252, ${p.alpha * fade})`
              : `rgba(59, 130, 246, ${p.alpha * fade})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    resize();
    // Seed initial particle burst right away so frame 1 already feels electric
    const initialMain = sampleMainBolt(width, height, 0.2);
    spawnSwarm(initialMain, width < 640 ? 110 : 220, 72);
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
      animate={{ opacity: exiting ? 0 : 1, scale: exiting ? 1.03 : 1 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#01030a] px-6 text-center select-none"
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      />

      {/* Soft dark vignette around edges while keeping the glowing lightning spine vivid */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(2,6,18,0.18)_0%,rgba(1,4,12,0.52)_64%,#01030a_100%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center">
        {/* Exact 2-line Welcome headline from 00:02–00:04 of the video */}
        <motion.h1
          initial={{ opacity: 0, y: 18, scale: 0.95, filter: 'blur(10px)' }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 1.25, delay: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-[clamp(2.3rem,7.8vw,4.9rem)] font-bold leading-[1.06] tracking-tight"
        >
          <span className="block text-white drop-shadow-[0_4px_26px_rgba(0,0,0,0.88)]">
            Welcome To My
          </span>
          <span className="block bg-gradient-to-b from-[#60a5fa] via-[#2563eb] to-[#1d4ed8] bg-clip-text text-transparent drop-shadow-[0_0_34px_rgba(37,99,235,0.78)]">
            Portfolio Website
          </span>
        </motion.h1>

        {/* Exact Loading label + thin horizontal white bar + % counter (00:01–00:04) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.95, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="mt-7 w-full max-w-[290px] sm:max-w-[360px]"
        >
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-white/95">
            <span>Loading</span>
            <span className="font-mono tabular-nums text-white">{progress}%</span>
          </div>
          <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white shadow-[0_0_16px_rgba(125,211,252,0.95)] transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
