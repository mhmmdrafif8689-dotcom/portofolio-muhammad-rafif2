import { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speedX: number;
  speedY: number;
  depth: number; // 0.15 (far) .. 1.0 (near)
  twinklePhase: number;
  twinkleSpeed: number;
  tint: 'white' | 'ice' | 'blue';
  sparkle: boolean;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  length: number;
  thickness: number;
  tint: 'white' | 'cyan';
}

interface NebulaPlume {
  xPct: number;
  yPct: number;
  rPct: number;
  color: string;
  phase: number;
  speed: number;
  driftX: number;
  driftY: number;
}

const NEBULA_PLUMES: NebulaPlume[] = [
  {
    xPct: 0.5,
    yPct: 0.06,
    rPct: 0.56,
    color: '37, 99, 235',
    phase: 0.0,
    speed: 0.16,
    driftX: 0.038,
    driftY: 0.022,
  },
  {
    xPct: 0.86,
    yPct: 0.44,
    rPct: 0.45,
    color: '29, 99, 255',
    phase: 2.1,
    speed: 0.12,
    driftX: 0.03,
    driftY: 0.034,
  },
  {
    xPct: 0.14,
    yPct: 0.8,
    rPct: 0.48,
    color: '14, 165, 233',
    phase: 4.3,
    speed: 0.14,
    driftX: 0.035,
    driftY: 0.026,
  },
  {
    xPct: 0.55,
    yPct: 0.96,
    rPct: 0.48,
    color: '30, 64, 175',
    phase: 1.4,
    speed: 0.11,
    driftX: 0.04,
    driftY: 0.018,
  },
];

function wrap(val: number, max: number, pad: number): number {
  const span = max + pad * 2;
  return ((((val + pad) % span) + span) % span) - pad;
}

interface StarfieldCanvasProps {
  paused?: boolean;
}

export function StarfieldCanvas({ paused = false }: StarfieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  const wakeRef = useRef<(() => void) | null>(null);
  pausedRef.current = paused;

  useEffect(() => {
    if (!paused) {
      wakeRef.current?.();
    }
  }, [paused]);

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
    let stars: Star[] = [];
    let shootingStars: ShootingStar[] = [];
    // Tasteful cinematic streak cadence matching the reference video
    let nextShootAt = 1.9 + Math.random() * 1.4;
    let smoothScroll = typeof window !== 'undefined' ? window.scrollY : 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.75 : 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Rich cinema-grade astrophotography starfield
      const total = width < 640 ? 170 : width < 1200 ? 265 : 350;
      stars = Array.from({ length: total }, (_, idx) => {
        const layerRoll = idx / total;
        const isFar = layerRoll < 0.62;
        const isMid = !isFar && layerRoll < 0.9;
        const depth = isFar
          ? 0.14 + Math.random() * 0.24
          : isMid
            ? 0.4 + Math.random() * 0.32
            : 0.74 + Math.random() * 0.26;
        const r = isFar
          ? 0.42 + Math.random() * 0.68
          : isMid
            ? 0.78 + Math.random() * 0.8
            : 1.25 + Math.random() * 0.92;
        const tintRoll = Math.random();
        const tint: Star['tint'] =
          tintRoll > 0.6 ? 'white' : tintRoll > 0.24 ? 'ice' : 'blue';

        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r,
          alpha: isFar
            ? 0.32 + Math.random() * 0.42
            : isMid
              ? 0.5 + Math.random() * 0.42
              : 0.78 + Math.random() * 0.22,
          speedX: (0.025 + Math.random() * 0.055) * depth,
          speedY: (0.05 + Math.random() * 0.13) * depth,
          depth,
          twinklePhase: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.012 + Math.random() * 0.028,
          tint,
          sparkle: !isFar && !isMid && Math.random() > 0.32,
        };
      });
    };

    const spawnShootingStar = () => {
      const fromTop = Math.random() > 0.28;
      const startX = fromTop ? Math.random() * width * 0.88 : -44;
      const startY = fromTop ? -26 : Math.random() * height * 0.46;
      const angle = (Math.PI / 180) * (27 + Math.random() * 20);
      const speed = (width < 640 ? 10.5 : 13.0) + Math.random() * 4.5;
      const maxLife = 36 + Math.random() * 22;

      shootingStars.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife,
        length: (width < 640 ? 78 : 112) + Math.random() * 76,
        thickness: 1.0 + Math.random() * 0.65,
        tint: Math.random() > 0.3 ? 'white' : 'cyan',
      });
    };

    const drawSparkle = (x: number, y: number, r: number, alpha: number, tint: Star['tint']) => {
      const coreRgb =
        tint === 'blue' ? '147, 197, 253' : tint === 'ice' ? '186, 230, 253' : '255, 255, 255';
      const glowRadius = r * 4.6;

      const grad = ctx.createRadialGradient(x, y, 0, x, y, glowRadius);
      grad.addColorStop(0, `rgba(${coreRgb}, ${alpha * 0.78})`);
      grad.addColorStop(0.28, `rgba(96, 165, 250, ${alpha * 0.22})`);
      grad.addColorStop(1, 'rgba(2, 6, 18, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      const arm = r * 4.0;
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.45})`;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(x - arm, y);
      ctx.lineTo(x + arm, y);
      ctx.moveTo(x, y - arm);
      ctx.lineTo(x, y + arm);
      ctx.stroke();
    };

    const draw = (now: number, force = false) => {
      if (pausedRef.current && !force) {
        rafId = 0;
        return;
      }
      const t = (now - startTime) / 1000;
      const targetScroll = typeof window !== 'undefined' ? window.scrollY : 0;
      smoothScroll += (targetScroll - smoothScroll) * 0.1;

      ctx.clearRect(0, 0, width, height);

      // 1. Subtle royal-blue atmospheric nebula glow keeping the sky ultra-dark and clean
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const maxDim = Math.max(width, height);
      for (const plume of NEBULA_PLUMES) {
        const px =
          width *
          (plume.xPct +
            (prefersReduced ? 0 : Math.sin(t * plume.speed + plume.phase) * plume.driftX));
        const py =
          height *
          (plume.yPct +
            (prefersReduced ? 0 : Math.cos(t * plume.speed * 0.8 + plume.phase) * plume.driftY));
        const radius = maxDim * plume.rPct;
        const pulse = prefersReduced
          ? 0.12
          : 0.1 + 0.042 * Math.sin(t * plume.speed * 1.3 + plume.phase);

        const g = ctx.createRadialGradient(px, py, 0, px, py, radius);
        g.addColorStop(0, `rgba(${plume.color}, ${pulse})`);
        g.addColorStop(0.42, `rgba(${plume.color}, ${pulse * 0.42})`);
        g.addColorStop(1, 'rgba(1, 3, 10, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 2. Dense drifting & twinkling multi-layer starfield with smooth scroll parallax
      for (const s of stars) {
        if (!prefersReduced) {
          s.x += s.speedX;
          s.y += s.speedY;
          s.twinklePhase += s.twinkleSpeed;
        }

        const drawX = wrap(s.x, width, 14);
        const drawY = wrap(s.y - smoothScroll * s.depth * 0.15, height, 14);
        const twinkle = prefersReduced ? 1 : 0.56 + 0.44 * Math.sin(s.twinklePhase);
        const a = s.alpha * twinkle;

        if (s.sparkle) {
          drawSparkle(drawX, drawY, s.r, a, s.tint);
        }

        if (s.tint === 'blue') {
          ctx.fillStyle = `rgba(147, 197, 253, ${a})`;
        } else if (s.tint === 'ice') {
          ctx.fillStyle = `rgba(219, 234, 254, ${a})`;
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
        }

        ctx.beginPath();
        ctx.arc(drawX, drawY, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Tasteful sleek falling/shooting stars matching the video's cosmic night sky
      if (!prefersReduced) {
        const maxActive = width < 640 ? 1 : 2;
        if (t >= nextShootAt && shootingStars.length < maxActive) {
          spawnShootingStar();
          nextShootAt =
            t + (width < 640 ? 3.6 + Math.random() * 3.2 : 2.8 + Math.random() * 3.0);
        }

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = shootingStars.length - 1; i >= 0; i--) {
          const st = shootingStars[i];
          st.life++;
          st.x += st.vx;
          st.y += st.vy;

          const p = st.life / st.maxLife;
          if (p >= 1 || st.x > width + 200 || st.y > height + 200) {
            shootingStars.splice(i, 1);
            continue;
          }

          const fade = Math.sin(p * Math.PI);
          const mag = Math.hypot(st.vx, st.vy) || 1;
          const tailX = st.x - (st.vx / mag) * st.length;
          const tailY = st.y - (st.vy / mag) * st.length;

          // Subtle soft halo trail
          const glowGrad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
          glowGrad.addColorStop(0, `rgba(125, 211, 252, ${0.42 * fade})`);
          glowGrad.addColorStop(0.4, `rgba(37, 99, 235, ${0.14 * fade})`);
          glowGrad.addColorStop(1, 'rgba(1, 3, 10, 0)');
          ctx.strokeStyle = glowGrad;
          ctx.lineWidth = st.thickness * 2.0;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(st.x, st.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();

          // Crisp thin white/cyan core streak
          const coreGrad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
          coreGrad.addColorStop(0, `rgba(255, 255, 255, ${0.88 * fade})`);
          coreGrad.addColorStop(
            0.35,
            st.tint === 'cyan'
              ? `rgba(125, 211, 252, ${0.48 * fade})`
              : `rgba(224, 242, 254, ${0.46 * fade})`
          );
          coreGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
          ctx.strokeStyle = coreGrad;
          ctx.lineWidth = st.thickness;
          ctx.beginPath();
          ctx.moveTo(st.x, st.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();

          // Delicate pinpoint head spark
          const headGrad = ctx.createRadialGradient(st.x, st.y, 0, st.x, st.y, st.thickness * 2.8);
          headGrad.addColorStop(0, `rgba(255, 255, 255, ${0.9 * fade})`);
          headGrad.addColorStop(0.45, `rgba(125, 211, 252, ${0.35 * fade})`);
          headGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
          ctx.fillStyle = headGrad;
          ctx.beginPath();
          ctx.arc(st.x, st.y, st.thickness * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        if (!pausedRef.current) {
          rafId = window.requestAnimationFrame(draw);
        } else {
          rafId = 0;
        }
      }
    };

    resize();
    // Draw one crisp initial frame immediately so when Intro fades out the starry sky is already painted
    draw(performance.now(), true);
    if (!pausedRef.current && !prefersReduced && rafId === 0) {
      rafId = window.requestAnimationFrame(draw);
    }

    wakeRef.current = () => {
      if (!pausedRef.current && !prefersReduced && rafId === 0) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    return () => {
      wakeRef.current = null;
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#01030a]"
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_65%_at_50%_0%,#050f24_0%,#02050f_54%,#01030a_100%)]" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
