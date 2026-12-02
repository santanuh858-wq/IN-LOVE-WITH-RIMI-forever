import { useEffect, useRef } from 'react';

interface CelebrationCanvasProps {
  active: boolean;
}

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vr: number;
  opacity: number;
  color: string;
}

const PETAL_COLORS = ['#9F1239', '#BE123C', '#E11D48', '#FDA4AF', '#D97706', '#FDE68A'];

export function CelebrationCanvas({ active }: CelebrationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const petals: Petal[] = Array.from({ length: 68 }, () => ({
      x: Math.random() * window.innerWidth,
      y: -20 - Math.random() * window.innerHeight * 0.8,
      vx: (Math.random() - 0.5) * 1.4,
      vy: 1.4 + Math.random() * 2.2,
      size: 6 + Math.random() * 8,
      rotation: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.05,
      opacity: 0.65 + Math.random() * 0.35,
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
    }));

    let elapsed = 0;
    const render = () => {
      elapsed += 1;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (const p of petals) {
        p.x += p.vx + Math.sin(elapsed * 0.02 + p.rotation) * 0.45;
        p.y += p.vy;
        p.rotation += p.vr;

        if (p.y > window.innerHeight + 30) {
          if (elapsed < 360) {
            p.y = -20;
            p.x = Math.random() * window.innerWidth;
          } else {
            p.opacity = Math.max(0, p.opacity - 0.02);
          }
        }

        if (p.opacity <= 0.01) continue;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.55, p.size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (elapsed < 560) {
        animationFrameId = window.requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    animationFrameId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-40 pointer-events-none w-full h-full"
    />
  );
}
