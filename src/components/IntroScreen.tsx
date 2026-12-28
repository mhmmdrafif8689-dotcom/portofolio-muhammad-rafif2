import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface IntroScreenProps {
  onComplete: () => void;
}

interface BoltSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness: number;
  alpha: number;
}

interface SwarmParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  white: boolean;
  life: number;
  maxLife: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  a: number;
}

function subdivideBolt(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  disp: number,
  depth: number,
  thickness: number,
  alpha: number,
  out: BoltSegment[]
) {
  if (depth === 0) {
    out.push({ x1, y1, x2, y2, thickness, alpha });
    return;
  }
  const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * disp;
  const my = (y1 + y2) / 2 + (Math.random() - 0.5) * disp * 0.16;
  subdivideBolt(x1, y1, mx, my, disp * 0.55, depth - 1, thickness, alpha, out);
  subdivideBolt(mx, my, x2, y2, disp * 0.55, depth - 1, thickness, alpha, out);

  if (depth >= 3 && Math.random() > 0.56) {
    const bx = mx + (Math.random() - 0.5) * disp * 1.4;
    const by = my + (Math.random() * 0.6 + 0.35) * disp * 0.9;
    subdivideBolt(mx, my, bx, by, disp * 0.4, depth - 2, thickness * 0.42, alpha * 0.55, out);
  }
}

/**
 * Generates an iconic S-curved vertical lightning spine closely matching the video (00:00-00:04).
 */
function buildVideoLightning(width: number, height: number): BoltSegment[] {
  const segs: BoltSegment[] = [];
  const spine: [number, number][] = [
    [width * 0.56, -24],
    [width * 0.52, height * 0.14],
    [width * 0.56, height * 0.28],
    [width * 0.43, height * 0.45],
    [width * 0.40, height * 0.60],
    [width * 0.48, height * 0.78],
    [width * 0.45, height + 24],
  ];
  const disp = Math.min(width * 0.085, 78);
  for (let i = 0; i < spine.length - 1; i++) {
    subdivideBolt(
      spine[i][0],
      spine[i][1],
      spine[i + 1][0],
      spine[i + 1][1],
      disp,
      5,
      3.6,
      1,
      segs
    );
  }
  return segs;
}

export function IntroScreen({ onComplete }: IntroScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);

  // Smooth auto-loading progress (0% -> 100%) and automatic entry with ZERO buttons
  useEffect(() => {
    const start = performance.now();
    const loadDuration = 2900;
    let raf = 0;
    let exitTimer = 0;
    let finishTimer = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / loadDuration);
      // Natural slightly eased acceleration matching the video counter feel
      const eased = t < 0.7 ? t * 1.05 : 0.735 + ((t - 0.7) / 0.3) * 0.265;
      const pct = Math.min(100, Math.round(eased * 100));
      setProgress(pct);

      if (t < 1) {
        raf = window.requestAnimationFrame(tick);
      } else {
        setProgress(100);
        exitTimer = window.setTimeout(() => setExiting(true), 320);
        finishTimer = window.setTimeout(() => onCompleteRef.current(), 800);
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
    let frame = 0;
    let bolt: BoltSegment[] = [];
    let boltAlpha = 1;
    let flash = 0.28;
    let stars: Star[] = [];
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

      stars = Array.from({ length: width < 640 ? 110 : 220 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.35 + 0.25,
        a: Math.random() * 0.75 + 0.2,
      }));
      bolt = buildVideoLightning(width, height);
      burstParticles(width < 640 ? 160 : 340);
    };

    const burstParticles = (amount: number) => {
      if (bolt.length === 0) return;
      for (let i = 0; i < amount; i++) {
        const s = bolt[Math.floor(Math.random() * bolt.length)];
        const spreadAngle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 2.4 + 0.25;
        particles.push({
          x: s.x1 + (Math.random() - 0.5) * 90,
          y: s.y1 + (Math.random() - 0.5) * 40,
          vx: Math.cos(spreadAngle) * speed * 1.45,
          vy: Math.sin(spreadAngle) * speed * 0.65,
          r: Math.random() * 1.55 + 0.45,
          alpha: Math.random() * 0.85 + 0.2,
          white: Math.random() > 0.3,
          life: 0,
          maxLife: 70 + Math.random() * 110,
        });
      }
      if (particles.length > (width < 640 ? 280 : 560)) {
        particles = particles.slice(-Math.floor(width < 640 ? 280 : 560));
      }
    };

    const render = () => {
      frame++;
      ctx.clearRect(0, 0, width, height);

      // Deep starry night sky
      for (const st of stars) {
        ctx.fillStyle = `rgba(232, 240, 255, ${st.a})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (flash > 0.004) {
        ctx.fillStyle = `rgba(29, 99, 255, ${flash * 0.24})`;
        ctx.fillRect(0, 0, width, height);
        flash *= 0.91;
      }

      if (!prefersReduced && frame % 95 === 0) {
        bolt = buildVideoLightning(width, height);
        boltAlpha = 1;
        flash = 0.22;
        burstParticles(width < 640 ? 75 : 140);
      } else if (!prefersReduced && frame % 16 === 0) {
        // Subtle electric crackle flicker along the bolt
        boltAlpha = 0.78 + Math.random() * 0.22;
        burstParticles(width < 640 ? 12 : 24);
      }

      // Multi-layer electric blue lightning glow matching video brightness
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Soft wide deep-blue bloom
      ctx.beginPath();
      for (const s of bolt) {
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
      }
      ctx.strokeStyle = `rgba(29, 78, 216, ${0.32 * boltAlpha})`;
      ctx.lineWidth = 34;
      ctx.stroke();

      ctx.strokeStyle = `rgba(37, 128, 255, ${0.58 * boltAlpha})`;
      ctx.lineWidth = 14;
      ctx.stroke();

      ctx.strokeStyle = `rgba(125, 211, 252, ${0.88 * boltAlpha})`;
      ctx.lineWidth = 5.5;
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 255, 255, ${0.98 * boltAlpha})`;
      ctx.lineWidth = 2.1;
      ctx.stroke();
      ctx.restore();

      // Dense glowing particle swarm dispersing horizontally (exact 00:01–00:03 video effect!)
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life++;
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.992;
        }
        const fade = Math.max(0, 1 - p.life / p.maxLife);
        if (fade <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.fillStyle = p.white
          ? `rgba(255, 255, 255, ${p.alpha * fade})`
          : `rgba(96, 195, 255, ${p.alpha * fade})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    resize();
    render();
    window.addEventListener('resize', resize, { passive: true });
    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: exiting ? 0 : 1, scale: exiting ? 1.04 : 1 }}
      transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#01030a] px-6 text-center select-none"
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      />

      {/* Soft dark radial vignette for crisp typography contrast over lightning */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(2,6,18,0.28)_0%,rgba(1,4,12,0.58)_62%,#01030a_100%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center">
        {/* Exact 2-line Welcome headline from 00:02–00:04 of the video */}
        <motion.h1
          initial={{ opacity: 0, y: 14, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="font-display text-[clamp(2.35rem,7.8vw,4.9rem)] font-bold leading-[1.06] tracking-tight"
        >
          <span className="block text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
            Welcome To My
          </span>
          <span className="block bg-gradient-to-b from-[#3b82f6] via-[#2563eb] to-[#1d4ed8] bg-clip-text text-transparent drop-shadow-[0_0_32px_rgba(37,99,235,0.68)]">
            Portfolio Website
          </span>
        </motion.h1>

        {/* Exact Loading label + thin horizontal bar + % counter (00:01–00:04) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.35 }}
          className="mt-7 w-full max-w-[290px] sm:max-w-[340px]"
        >
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-white/90">
            <span>Loading</span>
            <span className="font-mono tabular-nums text-white">{progress}%</span>
          </div>
          <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white shadow-[0_0_14px_rgba(56,189,248,0.9)] transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
