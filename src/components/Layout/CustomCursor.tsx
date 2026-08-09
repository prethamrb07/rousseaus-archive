import { useEffect, useRef, useState } from 'react';
import './CustomCursor.css';

const RING_LERP = 0.38;
const TRAIL_LERP = 0.2;

const INTERACTIVE_SELECTOR =
  'button, a, input, textarea, select, label, [role="button"], [role="link"], .sidebar-nav-item, .assignment-card, .smart-rec__start-btn';

export function CustomCursor() {
  const [active] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches,
  );
  const [visible, setVisible] = useState(false);
  const [pressing, setPressing] = useState(false);
  const [hovering, setHovering] = useState(false);

  const targetRef = useRef({ x: -100, y: -100 });
  const ringRef = useRef({ x: -100, y: -100 });
  const trailRef = useRef({ x: -100, y: -100 });
  const dotRef = useRef({ x: -100, y: -100 });
  const angleRef = useRef(0);
  const velocityRef = useRef(0);

  const ringEl = useRef<HTMLDivElement>(null);
  const trailEl = useRef<HTMLDivElement>(null);
  const dotEl = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;

    document.documentElement.classList.add('custom-cursor-active');

    const onMove = (e: MouseEvent) => {
      const prev = targetRef.current;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      velocityRef.current = Math.hypot(dx, dy);
      if (velocityRef.current > 0.5) {
        angleRef.current = Math.atan2(dy, dx) * (180 / Math.PI);
      }
      targetRef.current = { x: e.clientX, y: e.clientY };
      setVisible(true);
    };

    const onLeave = () => setVisible(false);
    const onEnter = () => setVisible(true);

    const onDown = () => setPressing(true);
    const onUp = () => setPressing(false);

    const onOver = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      setHovering(!!el?.closest(INTERACTIVE_SELECTOR));
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseenter', onEnter);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('mouseup', onUp);
    document.addEventListener('mouseover', onOver);

    let raf = 0;
    const tick = () => {
      const t = targetRef.current;
      const ring = ringRef.current;
      const trail = trailRef.current;
      const dot = dotRef.current;

      ring.x += (t.x - ring.x) * RING_LERP;
      ring.y += (t.y - ring.y) * RING_LERP;
      trail.x += (t.x - trail.x) * TRAIL_LERP;
      trail.y += (t.y - trail.y) * TRAIL_LERP;
      dot.x = t.x;
      dot.y = t.y;

      velocityRef.current *= 0.88;

      if (ringEl.current) {
        const stretch = 1 + Math.min(velocityRef.current * 0.004, 0.15);
        ringEl.current.style.transform = `translate(${ring.x}px, ${ring.y}px) rotate(${angleRef.current}deg) scaleX(${stretch})`;
      }
      if (trailEl.current) {
        trailEl.current.style.transform = `translate(${trail.x}px, ${trail.y}px)`;
      }
      if (dotEl.current) {
        dotEl.current.style.transform = `translate(${dot.x}px, ${dot.y}px)`;
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('custom-cursor-active');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('mouseenter', onEnter);
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('mouseover', onOver);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      className={`custom-cursor-root ${visible ? 'visible' : ''} ${pressing ? 'pressing' : ''} ${hovering ? 'hovering' : ''}`}
      aria-hidden
    >
      <div ref={trailEl} className="custom-cursor-trail" />

      <div ref={ringEl} className="custom-cursor-ring">
        <svg className="custom-cursor-svg" viewBox="0 0 48 48" fill="none">
          <path
            className="custom-cursor-hex"
            d="M24 4 L40 14 L40 34 L24 44 L8 34 L8 14 Z"
            stroke="currentColor"
            strokeWidth="0.9"
          />
          <path
            className="custom-cursor-ticks"
            d="M24 8 L24 2 M40 14 L44 12 M40 34 L44 36 M24 40 L24 46 M8 34 L4 36 M8 14 L4 12"
            stroke="currentColor"
            strokeWidth="0.75"
            strokeLinecap="round"
          />
          <circle className="custom-cursor-orbit" cx="24" cy="24" r="10" stroke="currentColor" strokeWidth="0.55" strokeDasharray="2 4" />
          <line x1="24" y1="14" x2="24" y2="34" stroke="currentColor" strokeWidth="0.45" opacity="0.35" />
          <line x1="14" y1="24" x2="34" y2="24" stroke="currentColor" strokeWidth="0.45" opacity="0.35" />
        </svg>
      </div>

      <div ref={dotEl} className="custom-cursor-dot" />
    </div>
  );
}

export default CustomCursor;
