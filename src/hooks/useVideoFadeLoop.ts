import { useRef, useEffect, useCallback } from 'react';

export const HERO_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260328_115001_bcdaa3b4-03de-47e7-ad63-ae3e392c32d4.mp4';

const FADE_DURATION = 500;

export function useVideoFadeLoop() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const animFrameRef = useRef<number | null>(null);
  const fadingOutRef = useRef(false);

  const cancelAnim = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  }, []);

  const animateOpacity = useCallback(
    (target: number, duration: number, onDone?: () => void) => {
      cancelAnim();
      const el = videoRef.current;
      if (!el) return;

      const start = parseFloat(el.style.opacity || '0');
      const diff = target - start;
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        el.style.opacity = String(start + diff * progress);

        if (progress < 1) {
          animFrameRef.current = requestAnimationFrame(step);
        } else {
          animFrameRef.current = null;
          onDone?.();
        }
      };

      animFrameRef.current = requestAnimationFrame(step);
    },
    [cancelAnim],
  );

  const handleTimeUpdate = useCallback(() => {
    const el = videoRef.current;
    if (!el || !el.duration) return;

    const remaining = el.duration - el.currentTime;

    if (remaining <= 0.55 && !fadingOutRef.current) {
      fadingOutRef.current = true;
      animateOpacity(0, FADE_DURATION);
    }
  }, [animateOpacity]);

  const handleEnded = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;

    cancelAnim();
    el.style.opacity = '0';

    setTimeout(() => {
      el.currentTime = 0;
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.catch(() => {});
      }
      fadingOutRef.current = false;
      animateOpacity(1, FADE_DURATION);
    }, 100);
  }, [cancelAnim, animateOpacity]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    el.style.opacity = '0';
    let started = false;

    const startFadeIn = () => {
      if (started) return;
      started = true;
      animateOpacity(1, FADE_DURATION);
    };

    const tryPlay = () => {
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => startFadeIn()).catch(() => {
          // Autoplay blocked (common on mobile) — wait for a user tap
          const onInteract = () => {
            el.play().then(() => startFadeIn()).catch(() => {});
            document.removeEventListener('touchstart', onInteract);
            document.removeEventListener('click', onInteract);
          };
          document.addEventListener('touchstart', onInteract, { once: true });
          document.addEventListener('click', onInteract, { once: true });
        });
      }
    };

    const handleCanPlay = () => tryPlay();

    el.addEventListener('canplay', handleCanPlay);

    if (el.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
      tryPlay();
    }

    return () => {
      el.removeEventListener('canplay', handleCanPlay);
      cancelAnim();
    };
  }, [animateOpacity, cancelAnim]);

  return { videoRef, handleTimeUpdate, handleEnded };
}
