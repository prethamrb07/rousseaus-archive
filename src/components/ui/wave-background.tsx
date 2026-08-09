import { useEffect, useRef } from 'react';

interface WavesProps {
  className?: string;
  strokeColor?: string;
  backgroundColor?: string;
  pointerSize?: number;
}

interface MouseState {
  x: number;
  y: number;
  sx: number;
  sy: number;
  lx: number;
  ly: number;
  velocity: number;
  impact: number;
  activity: number;
  angle: number;
  activeUntil: number;
  lastMoveAt: number;
  set: boolean;
}

function smoothNoise(x: number, y: number): number {
  return (
    Math.sin(x * 1.7 + y * 2.3)
    + Math.sin(x * 2.9 - y * 1.1)
    + Math.cos(x * 0.7 + y * 3.1)
  ) / 3;
}

function warpedPoint(x: number, y: number, time: number) {
  const move = smoothNoise(
    (x + time * 8) * 0.003,
    (y + time * 3) * 0.002,
  ) * 8;

  return {
    x: x + Math.cos(move) * 12,
    y: y + Math.sin(move) * 6,
  };
}

function drawSmoothLine(ctx: CanvasRenderingContext2D, points: Array<{ x: number; y: number }>) {
  if (points.length < 2) return;

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  for (let i = 1; i < points.length - 1; i++) {
    const midpointX = (points[i].x + points[i + 1].x) / 2;
    const midpointY = (points[i].y + points[i + 1].y) / 2;
    ctx.quadraticCurveTo(points[i].x, points[i].y, midpointX, midpointY);
  }

  const last = points[points.length - 1];
  const previous = points[points.length - 2];
  ctx.quadraticCurveTo(previous.x, previous.y, last.x, last.y);
  ctx.stroke();
}

function cursorOffset(x: number, y: number, mouse: MouseState, now: number) {
  const age = Math.max(0, now - mouse.lastMoveAt);
  const fade = mouse.activity;
  const easedFade = fade * fade * (3 - 2 * fade);
  if (easedFade <= 0.001 || now > mouse.activeUntil) return { x: 0, y: 0 };

  const dx = x - mouse.sx;
  const dy = y - mouse.sy;
  const distance = Math.hypot(dx, dy);
  const reach = 250 + mouse.impact * 0.6;
  if (distance >= reach || distance === 0) return { x: 0, y: 0 };

  const falloff = (1 + Math.cos((distance / reach) * Math.PI)) / 2;
  const softFalloff = falloff * falloff * (3 - 2 * falloff);
  const rebound = Math.sin(age * 0.018) * Math.exp(-age / 1100);
  const speedBoost = Math.min(1, mouse.impact / 95);
  const push = (10 + speedBoost * 10 + rebound * (13 + speedBoost * 10)) * softFalloff * easedFade;
  const swirl = Math.sin(distance * 0.01 - now * 0.0014) * 1.7 * softFalloff * easedFade * (0.5 + speedBoost * 0.3);
  const unitX = dx / distance;
  const unitY = dy / distance;
  const motionX = Math.cos(mouse.angle);
  const motionY = Math.sin(mouse.angle);
  const drag = rebound * speedBoost * 8 * softFalloff * easedFade;

  return {
    x: unitX * push + motionX * drag + -unitY * swirl,
    y: unitY * push + motionY * drag + unitX * swirl,
  };
}

export function Waves({
  className = '',
  strokeColor = '#ffffff',
  backgroundColor = '#000000',
  pointerSize = 0.5,
}: WavesProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const mouseRef = useRef<MouseState>({
    x: -1000,
    y: -1000,
    sx: -1000,
    sy: -1000,
    lx: -1000,
    ly: -1000,
    velocity: 0,
    impact: 0,
    activity: 0,
    angle: 0,
    activeUntil: 0,
    lastMoveAt: 0,
    set: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let width = 1;
    let height = 1;
    let dpr = 1;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.15);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const updateMousePosition = (x: number, y: number) => {
      const rect = container.getBoundingClientRect();
      const mouse = mouseRef.current;
      mouse.x = x - rect.left;
      mouse.y = y - rect.top + window.scrollY;
      const now = performance.now();
      mouse.activeUntil = now + 1900;
      mouse.lastMoveAt = now;

      if (!mouse.set) {
        mouse.sx = mouse.x;
        mouse.sy = mouse.y;
        mouse.lx = mouse.x;
        mouse.ly = mouse.y;
        mouse.set = true;
      }

      container.style.setProperty('--x', `${mouse.sx}px`);
      container.style.setProperty('--y', `${mouse.sy}px`);
    };

    const draw = (now: number) => {
      const mouse = mouseRef.current;
      const previousSmoothX = mouse.sx;
      const previousSmoothY = mouse.sy;
      mouse.sx += (mouse.x - mouse.sx) * 0.075;
      mouse.sy += (mouse.y - mouse.sy) * 0.075;

      const age = Math.max(0, now - mouse.lastMoveAt);
      const targetActivity = age < 120 ? 1 : Math.max(0, 1 - (age - 120) / 1800);
      const activityEase = targetActivity > mouse.activity ? 0.055 : 0.026;
      mouse.activity += (targetActivity - mouse.activity) * activityEase;
      if (mouse.activity < 0.001 && targetActivity === 0) mouse.activity = 0;

      const dx = mouse.sx - previousSmoothX;
      const dy = mouse.sy - previousSmoothY;
      const distance = Math.hypot(dx, dy);
      mouse.velocity += (distance - mouse.velocity) * 0.09;
      mouse.velocity = Math.min(120, mouse.velocity);
      mouse.impact += (mouse.velocity * mouse.activity - mouse.impact) * 0.075;
      mouse.impact *= 0.982;
      if (distance > 0.001) mouse.angle = Math.atan2(dy, dx);
      mouse.lx = mouse.x;
      mouse.ly = mouse.y;

      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = strokeColor;

      const time = now * 0.001;
      const xGap = width < 640 ? 13 : 11;
      const yStep = width < 640 ? 13 : 11;
      const startX = -120;
      const endX = width + 120;

      for (let x = startX; x <= endX; x += xGap) {
        ctx.globalAlpha = 0.96;
        ctx.lineWidth = 1;
        const points: Array<{ x: number; y: number }> = [];

        for (let y = -24; y <= height + 24; y += yStep) {
          const point = warpedPoint(x, y, time);
          const offset = cursorOffset(x, y, mouse, now);
          points.push({
            x: point.x + offset.x,
            y: point.y + offset.y,
          });
        }

        drawSmoothLine(ctx, points);
      }

      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 42);
      ctx.lineTo(width, 42);
      ctx.moveTo(0, height - 42);
      ctx.lineTo(width, height - 42);
      ctx.stroke();
      ctx.globalAlpha = 1;

      container.style.setProperty('--x', `${mouse.sx}px`);
      container.style.setProperty('--y', `${mouse.sy}px`);
      rafRef.current = requestAnimationFrame(draw);
    };

    const onMouseMove = (event: MouseEvent) => updateMousePosition(event.pageX, event.pageY);
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (touch) updateMousePosition(touch.clientX, touch.clientY);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove);
    container.addEventListener('touchmove', onTouchMove, { passive: true });
    rafRef.current = requestAnimationFrame(draw);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      container.removeEventListener('touchmove', onTouchMove);
    };
  }, [backgroundColor, strokeColor]);

  return (
    <div
      ref={containerRef}
      className={`waves-component ${className}`}
      style={{
        backgroundColor,
        '--x': '-0.5rem',
        '--y': '50%',
      } as React.CSSProperties}
    >
      <canvas ref={canvasRef} className="waves-component__canvas" />
      <div
        className="waves-component__pointer"
        style={{
          width: `${pointerSize}rem`,
          height: `${pointerSize}rem`,
          background: strokeColor,
        }}
      />
    </div>
  );
}

export default Waves;
