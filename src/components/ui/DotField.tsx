import { useEffect, useRef } from 'react';

interface DotFieldProps {
  dotRadius?: number;
  dotSpacing?: number;
  cursorRadius?: number;
  bulgeStrength?: number;
  glowRadius?: number;
  sparkle?: boolean;
  waveAmplitude?: number;
  className?: string;
}

interface Dot {
  baseX: number;
  baseY: number;
  // current displaced position
  x: number;
  y: number;
  // spring velocity
  vx: number;
  vy: number;
  sparklePhase: number;
}

// Spring constants
const SPRING_K   = 0.014;  // return stiffness — low = slow, lazy return
const DAMPING    = 0.88;   // higher = less bounce, smoother settle

// How long the cursor influence fades after movement stops (ms)
const CURSOR_FADE_MS = 1100;

export function DotField({
  dotRadius = 0.6,
  dotSpacing = 18,
  cursorRadius = 500,
  bulgeStrength = 67,
  glowRadius = 160,
  sparkle = false,
  waveAmplitude = 0,
  className = '',
}: DotFieldProps) {
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const rafRef     = useRef<number>(0);
  const dotsRef    = useRef<Dot[]>([]);
  // null = no cursor / idle
  const mouseRef   = useRef<{ x: number; y: number } | null>(null);
  // timestamp of last mousemove
  const lastMoveMs = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const buildDots = () => {
      const dots: Dot[] = [];
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      const margin = dotSpacing * 2;
      for (let gy = -margin; gy < h + margin; gy += dotSpacing) {
        for (let gx = -margin; gx < w + margin; gx += dotSpacing) {
          dots.push({
            baseX: gx,
            baseY: gy,
            x: gx,
            y: gy,
            vx: 0,
            vy: 0,
            sparklePhase: Math.random() * Math.PI * 2,
          });
        }
      }
      dotsRef.current = dots;
    };

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width  = canvas.offsetWidth  * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      ctx.scale(dpr, dpr);
      buildDots();
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      lastMoveMs.current = performance.now();
    };

    document.addEventListener('mousemove', onMouseMove);

    const loop = (timestamp: number) => {
      const t   = timestamp / 1000;
      const w   = canvas.offsetWidth;
      const h   = canvas.offsetHeight;
      const now = performance.now();

      const msSinceMove = mouseRef.current === null ? Number.POSITIVE_INFINITY : now - lastMoveMs.current;
      const cursorInfluence = Math.max(0, Math.min(1, 1 - msSinceMove / CURSOR_FADE_MS));
      const easedInfluence = cursorInfluence * cursorInfluence * (3 - 2 * cursorInfluence);
      const cursorActive = easedInfluence > 0.001;

      const mx = mouseRef.current?.x ?? -99999;
      const my = mouseRef.current?.y ?? -99999;

      ctx.clearRect(0, 0, w, h);

      // Cursor glow
      if (cursorActive && glowRadius > 0) {
        const grd = ctx.createRadialGradient(mx, my, 0, mx, my, glowRadius);
        grd.addColorStop(0, `rgba(255,255,255,${(0.12 * easedInfluence).toFixed(3)})`);
        grd.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, w, h);
      }

      for (const dot of dotsRef.current) {
        // Wave offset
        const waveOffY = waveAmplitude > 0
          ? Math.sin(dot.baseX * 0.05 + t * 1.5) * waveAmplitude
          : 0;
        const homeX = dot.baseX;
        const homeY = dot.baseY + waveOffY;

        // Distance from dot's HOME position to cursor
        const dx   = homeX - mx;
        const dy   = homeY - my;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (cursorActive && dist < cursorRadius) {
          // --- Push dot away from cursor ---
          const falloff  = 1 - dist / cursorRadius;
          const strength = falloff * falloff;             // quadratic
          const bulge    = strength * bulgeStrength * easedInfluence;
          const angle    = Math.atan2(dy, dx);

          const targetX = homeX + Math.cos(angle) * bulge;
          const targetY = homeY + Math.sin(angle) * bulge;

          dot.vx += (targetX - dot.x) * 0.075;
          dot.vy += (targetY - dot.y) * 0.075;
        } else {
          // --- Spring back to home (bouncy!) ---
          dot.vx += (homeX - dot.x) * SPRING_K;
          dot.vy += (homeY - dot.y) * SPRING_K;
        }

        // Damping — keeps oscillations controlled but still bouncy
        dot.vx *= DAMPING;
        dot.vy *= DAMPING;

        dot.x += dot.vx;
        dot.y += dot.vy;

        // --- Sizing ---
        let r = dotRadius;

        // Dot grows when near cursor
        if (cursorActive && dist < cursorRadius) {
          const falloff  = 1 - dist / cursorRadius;
          const strength = falloff * falloff;
          r = dotRadius + strength * (bulgeStrength * 0.035) * easedInfluence;
        }

        if (sparkle) {
          dot.sparklePhase += 0.04;
          r += Math.sin(dot.sparklePhase) * 0.4;
        }

        // --- Opacity: always visible at base, brighten near active cursor ---
        const distToDot = Math.sqrt((dot.x - mx) ** 2 + (dot.y - my) ** 2);
        const glowFalloff = Math.max(0, 1 - distToDot / glowRadius);
        let alpha = 0.75;  // strong base — always visible
        if (distToDot < glowRadius) {
          alpha = 0.75 + glowFalloff * 0.25 * easedInfluence;
        }

        // --- Draw dot ---
        // Use a slightly larger minimum so dots are legible at rest
        const drawR = Math.max(0.8, r);

        // 1. Outer soft halo (luminous bloom)
        const haloAlpha = 0.12 + glowFalloff * 0.23 * easedInfluence;
        const halo = ctx.createRadialGradient(dot.x, dot.y, 0, dot.x, dot.y, drawR * 4);
        halo.addColorStop(0, `rgba(255,255,255,${haloAlpha.toFixed(3)})`);
        halo.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, drawR * 4, 0, Math.PI * 2);
        ctx.fillStyle = halo;
        ctx.fill();

        // 2. Solid bright core — guarantees dot is always visible
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, drawR, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
        ctx.fill();

        // 3. Specular highlight (offset bright spot gives "shiny sphere" look)
        const shine = ctx.createRadialGradient(
          dot.x - drawR * 0.3,
          dot.y - drawR * 0.3,
          0,
          dot.x,
          dot.y,
          drawR,
        );
        shine.addColorStop(0,   `rgba(255,255,255,${Math.min(1, alpha * 1.3).toFixed(3)})`);
        shine.addColorStop(0.5, `rgba(220,220,220,${(alpha * 0.4).toFixed(3)})`);
        shine.addColorStop(1,   'rgba(180,180,180,0)');
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, drawR, 0, Math.PI * 2);
        ctx.fillStyle = shine;
        ctx.fill();
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
      document.removeEventListener('mousemove', onMouseMove);
    };
  }, [dotRadius, dotSpacing, cursorRadius, bulgeStrength, glowRadius, sparkle, waveAmplitude]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
      style={{ display: 'block' }}
    />
  );
}
