import { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
  twinklePhase: number;
  twinkleSpeed: number;
  tint: 'white' | 'blue' | 'cyan';
}

export function StarfieldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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
    let stars: Star[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Keep particle budget mobile-friendly for smooth Android performance
      const count = width < 640 ? 65 : width < 1200 ? 110 : 155;
      stars = Array.from({ length: count }, () => {
        const rand = Math.random();
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 1.45 + 0.35,
          alpha: Math.random() * 0.65 + 0.25,
          speed: Math.random() * 0.14 + 0.03,
          twinklePhase: Math.random() * Math.PI * 2,
          twinkleSpeed: Math.random() * 0.018 + 0.006,
          tint: rand > 0.72 ? 'cyan' : rand > 0.45 ? 'blue' : 'white',
        };
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (const s of stars) {
        if (!prefersReduced) {
          s.y -= s.speed;
          if (s.y < -4) {
            s.y = height + 4;
            s.x = Math.random() * width;
          }
          s.twinklePhase += s.twinkleSpeed;
        }
        const twinkle = prefersReduced ? 1 : 0.65 + 0.35 * Math.sin(s.twinklePhase);
        const a = s.alpha * twinkle;

        if (s.tint === 'cyan') {
          ctx.fillStyle = `rgba(56, 189, 248, ${a})`;
        } else if (s.tint === 'blue') {
          ctx.fillStyle = `rgba(96, 165, 250, ${a})`;
        } else {
          ctx.fillStyle = `rgba(226, 232, 240, ${a * 0.9})`;
        }

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    resize();
    draw();

    window.addEventListener('resize', resize, { passive: true });
    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#020612]"
      aria-hidden="true"
    >
      {/* Subtle deep-navy electric gradients */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_-10%,rgba(37,99,235,0.22),transparent_65%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_40%_at_85%_45%,rgba(14,165,233,0.12),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_15%_82%,rgba(37,99,235,0.13),transparent_70%)]" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
