import { useEffect, useRef, useCallback } from 'react';
import './DashboardWaveBackground.css';

interface Ripple {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  power: number;
}

interface MouseState {
  x: number;
  y: number;
  px: number;
  py: number;
  active: boolean;
}

interface Point {
  x: number;
  y: number;
}

const WAVE_LAYERS = [
  {
    color: 'rgba(255, 255, 255, 0.26)',
    glow: 'rgba(255, 255, 255, 0.32)',
    amp: 68,
    freq: 0.0048,
    freq2: 0.0082,
    freq3: 0.0022,
    speed: 0.38,
    yRatio: 0.52,
    phase: 0,
  },
  {
    color: 'rgba(225, 225, 225, 0.24)',
    glow: 'rgba(255, 255, 255, 0.28)',
    amp: 82,
    freq: 0.0038,
    freq2: 0.0065,
    freq3: 0.0018,
    speed: 0.3,
    yRatio: 0.58,
    phase: 1.4,
  },
  {
    color: 'rgba(190, 190, 190, 0.22)',
    glow: 'rgba(235, 235, 235, 0.24)',
    amp: 52,
    freq: 0.0055,
    freq2: 0.0095,
    freq3: 0.0025,
    speed: 0.42,
    yRatio: 0.46,
    phase: 2.8,
  },
  {
    color: 'rgba(160, 160, 160, 0.22)',
    glow: 'rgba(220, 220, 220, 0.24)',
    amp: 58,
    freq: 0.0042,
    freq2: 0.0072,
    freq3: 0.002,
    speed: 0.34,
    yRatio: 0.62,
    phase: 4.1,
  },
] as const;

const MOUSE_LERP = 0.035;
const RIPPLE_AGE_STEP = 0.35;
const SAMPLE_STEP = 2;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function waveHeight(x: number, layer: (typeof WAVE_LAYERS)[number], t: number): number {
  return (
    Math.sin(x * layer.freq + t * layer.speed + layer.phase) * layer.amp +
    Math.sin(x * layer.freq2 - t * layer.speed * 0.62 + layer.phase * 1.2) * layer.amp * 0.38 +
    Math.sin(x * layer.freq3 + t * layer.speed * 0.4 + layer.phase * 0.7) * layer.amp * 0.22
  );
}

function waveDisplacement(
  x: number,
  y: number,
  mouse: MouseState,
  ripples: Ripple[],
): number {
  let offset = 0;

  const dx = x - mouse.x;
  const dy = y - mouse.y;
  const dist = Math.hypot(dx, dy);
  const pushRadius = 300;

  if (mouse.active && dist < pushRadius) {
    const falloff = smoothstep(pushRadius, 0, dist);
    const angle = Math.atan2(dy, dx);
    const push = falloff * falloff * 22;
    offset -= Math.cos(angle) * push * 0.45;
    offset -= Math.sin(angle) * push * 0.2;
  }

  const vx = mouse.x - mouse.px;
  const vy = mouse.y - mouse.py;
  const speed = Math.hypot(vx, vy);
  if (mouse.active && speed > 1 && dist < pushRadius) {
    const along = (dx * vx + dy * vy) / (dist + 1);
    const trace = smoothstep(pushRadius, 0, dist) * Math.min(speed * 0.06, 8);
    offset -= along * trace;
  }

  for (const rip of ripples) {
    const life = 1 - rip.age / rip.maxAge;
    if (life <= 0) continue;
    const rd2 = (x - rip.x) ** 2 + (y - rip.y) ** 2;
    const spread = 55 + rip.age * 0.85;
    const gauss = Math.exp(-rd2 / (2 * spread * spread));
    offset += gauss * rip.power * life * life * 0.55;
  }

  return offset;
}

/** Draw smooth curve through points (caller should moveTo first point before calling) */
function drawSmoothWavePath(ctx: CanvasRenderingContext2D, points: Point[]) {
  if (points.length < 2) return;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
  }
}

function sampleWavePoints(
  width: number,
  height: number,
  layer: (typeof WAVE_LAYERS)[number],
  t: number,
  mouse: MouseState,
  ripples: Ripple[],
): Point[] {
  const baseY = height * layer.yRatio;
  const points: Point[] = [];

  for (let x = 0; x <= width; x += SAMPLE_STEP) {
    let y = baseY + waveHeight(x, layer, t);
    y += waveDisplacement(x, y, mouse, ripples);
    points.push({ x, y });
  }

  return points;
}

export function DashboardWaveBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef<MouseState>({ x: -9999, y: -9999, px: -9999, py: -9999, active: false });
  const smoothMouseRef = useRef({ x: -9999, y: -9999, px: -9999, py: -9999, active: false });
  const ripplesRef = useRef<Ripple[]>([]);
  const lastRipplePosRef = useRef({ x: -9999, y: -9999 });
  const rafRef = useRef<number>(0);
  const timeRef = useRef(0);

  const spawnRipple = useCallback((x: number, y: number, power = 7) => {
    const last = lastRipplePosRef.current;
    if (Math.hypot(x - last.x, y - last.y) < 48) return;
    lastRipplePosRef.current = { x, y };
    ripplesRef.current.push({ x, y, age: 0, maxAge: 320, power });
    if (ripplesRef.current.length > 20) {
      ripplesRef.current = ripplesRef.current.slice(-20);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const mainPanel = container.closest('.app-shell-main') as HTMLElement | null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let width = 0;
    let height = 0;

    const blurCanvas = document.createElement('canvas');
    const blurCtx = blurCanvas.getContext('2d');

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      blurCanvas.width = canvas.width;
      blurCanvas.height = canvas.height;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (blurCtx) {
        blurCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        blurCtx.imageSmoothingEnabled = true;
        blurCtx.imageSmoothingQuality = 'high';
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(container);
    resize();

    const onMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const m = mouseRef.current;
      m.px = m.x;
      m.py = m.y;
      m.x = x;
      m.y = y;
      m.active = true;
      const speed = Math.hypot(m.x - m.px, m.y - m.py);
      spawnRipple(x, y, 5 + Math.min(speed * 0.12, 6));
    };

    const onLeave = () => {
      mouseRef.current.active = false;
    };

    const onTouch = (e: TouchEvent) => {
      const rect = container.getBoundingClientRect();
      const touch = e.touches[0];
      if (!touch) return;
      const x = touch.clientX - rect.left;
      const y = touch.clientY - rect.top;
      mouseRef.current.x = x;
      mouseRef.current.y = y;
      mouseRef.current.active = true;
      spawnRipple(x, y, 9);
    };

    mainPanel?.addEventListener('mousemove', onMove);
    mainPanel?.addEventListener('mouseleave', onLeave);
    mainPanel?.addEventListener('touchmove', onTouch, { passive: true });
    mainPanel?.addEventListener('touchend', onLeave);

    const drawWaveLayer = (
      targetCtx: CanvasRenderingContext2D,
      layer: (typeof WAVE_LAYERS)[number],
      t: number,
      mouse: MouseState,
      ripples: Ripple[],
    ) => {
      const baseY = height * layer.yRatio;
      const grad = targetCtx.createLinearGradient(0, baseY - layer.amp * 2.5, 0, height);
      grad.addColorStop(0, layer.glow);
      grad.addColorStop(0.35, layer.color);
      grad.addColorStop(0.75, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      const crest = sampleWavePoints(width, height, layer, t, mouse, ripples);

      targetCtx.fillStyle = grad;
      targetCtx.beginPath();
      if (crest.length > 0) {
        targetCtx.moveTo(crest[0].x, crest[0].y);
        drawSmoothWavePath(targetCtx, crest);
      }
      targetCtx.lineTo(width, height);
      targetCtx.lineTo(0, height);
      targetCtx.closePath();
      targetCtx.fill();
    };

    const drawAmbientBlobs = (targetCtx: CanvasRenderingContext2D, t: number) => {
      const mouse = smoothMouseRef.current;
      const blobs = [
        { cx: 0.25, cy: 0.4, r: 0.38, color: 'rgba(255, 255, 255, 0.12)', sx: 0.9, sy: 1.1 },
        { cx: 0.7, cy: 0.55, r: 0.4, color: 'rgba(220, 220, 220, 0.11)', sx: 1.2, sy: 0.85 },
        { cx: 0.5, cy: 0.75, r: 0.34, color: 'rgba(200, 200, 200, 0.09)', sx: 1.0, sy: 1.3 },
        { cx: 0.85, cy: 0.3, r: 0.3, color: 'rgba(180, 180, 180, 0.1)', sx: 1.15, sy: 1.0 },
      ];

      targetCtx.globalCompositeOperation = 'screen';

      for (const blob of blobs) {
        const bx =
          (blob.cx + Math.sin(t * blob.sx * 0.15) * 0.1) * width +
          (mouse.active ? (mouse.x - width * blob.cx) * 0.012 : 0);
        const by =
          (blob.cy + Math.cos(t * blob.sy * 0.12) * 0.08) * height +
          (mouse.active ? (mouse.y - height * blob.cy) * 0.01 : 0);
        const radius = blob.r * Math.min(width, height);

        const rg = targetCtx.createRadialGradient(bx, by, 0, bx, by, radius);
        rg.addColorStop(0, blob.color);
        rg.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
        rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        targetCtx.fillStyle = rg;
        targetCtx.fillRect(0, 0, width, height);
      }

      targetCtx.globalCompositeOperation = 'source-over';
    };

    const tick = () => {
      timeRef.current += 0.01;
      const t = timeRef.current;

      const target = mouseRef.current;
      const smooth = smoothMouseRef.current;
      smooth.px = smooth.x;
      smooth.py = smooth.y;
      if (target.active) {
        smooth.x += (target.x - smooth.x) * MOUSE_LERP;
        smooth.y += (target.y - smooth.y) * MOUSE_LERP;
        smooth.active = true;
      } else {
        smooth.active = false;
      }

      ripplesRef.current = ripplesRef.current
        .map((r) => ({ ...r, age: r.age + RIPPLE_AGE_STEP }))
        .filter((r) => r.age < r.maxAge);

      const mouse = smoothMouseRef.current;
      const ripples = ripplesRef.current;

      ctx.fillStyle = '#020202';
      ctx.fillRect(0, 0, width, height);

      drawAmbientBlobs(ctx, t);

      if (blurCtx) {
        blurCtx.fillStyle = '#020202';
        blurCtx.fillRect(0, 0, width, height);
        blurCtx.globalAlpha = 0.88;
        for (const layer of WAVE_LAYERS) {
          drawWaveLayer(blurCtx, layer, t, mouse, ripples);
        }
        blurCtx.globalAlpha = 1;

        ctx.save();
        ctx.filter = 'blur(14px)';
        ctx.drawImage(blurCanvas, 0, 0, width, height);
        ctx.restore();

        ctx.globalAlpha = 0.55;
        for (const layer of WAVE_LAYERS) {
          drawWaveLayer(ctx, layer, t, mouse, ripples);
        }
        ctx.globalAlpha = 1;
      } else {
        for (const layer of WAVE_LAYERS) {
          drawWaveLayer(ctx, layer, t, mouse, ripples);
        }
      }

      if (mouse.active) {
        ctx.globalCompositeOperation = 'screen';
        const cursorGlow = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 100);
        cursorGlow.addColorStop(0, 'rgba(255, 255, 255, 0.07)');
        cursorGlow.addColorStop(0.5, 'rgba(255, 255, 255, 0.025)');
        cursorGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = cursorGlow;
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = 'source-over';
      }

      const vignette = ctx.createRadialGradient(
        width * 0.5,
        height * 0.45,
        height * 0.1,
        width * 0.5,
        height * 0.5,
        height * 0.85,
      );
      vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vignette.addColorStop(1, 'rgba(0, 0, 0, 0.5)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
      mainPanel?.removeEventListener('mousemove', onMove);
      mainPanel?.removeEventListener('mouseleave', onLeave);
      mainPanel?.removeEventListener('touchmove', onTouch);
      mainPanel?.removeEventListener('touchend', onLeave);
    };
  }, [spawnRipple]);

  return (
    <div ref={containerRef} className="dashboard-wave-bg" aria-hidden>
      <canvas ref={canvasRef} className="dashboard-wave-bg__canvas" />
      <div className="dashboard-wave-bg__overlay" />
    </div>
  );
}

export default DashboardWaveBackground;
