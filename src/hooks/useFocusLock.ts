import { useEffect, useState, useCallback, type RefObject } from 'react';

export function useFocusLock(
  enabled: boolean,
  containerRef: RefObject<HTMLElement | null>,
) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [needsReentry, setNeedsReentry] = useState(
    () => typeof document !== 'undefined' && !document.fullscreenElement,
  );

  const requestFullscreenElement = useCallback(async () => {
    const el = containerRef.current ?? document.documentElement;
    if (!document.fullscreenElement) {
      await el.requestFullscreen();
    }
  }, [containerRef]);

  const enterFullscreen = useCallback(async () => {
    try {
      await requestFullscreenElement();
      const fullscreen = !!document.fullscreenElement;
      setIsFullscreen(fullscreen);
      setNeedsReentry(!fullscreen);
    } catch {
      setIsFullscreen(false);
      setNeedsReentry(true);
    }
  }, [requestFullscreenElement]);

  useEffect(() => {
    if (!enabled) {
      document.body.classList.remove('focus-lock-active');
      return;
    }

    document.body.classList.add('focus-lock-active');

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    const onFullscreenChange = () => {
      const fullscreen = !!document.fullscreenElement;
      setIsFullscreen(fullscreen);
      setNeedsReentry(!fullscreen);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F11') {
        e.preventDefault();
        void enterFullscreen();
      }
    };

    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('keydown', onKeyDown);

    void requestFullscreenElement().catch(() => setNeedsReentry(true));

    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('keydown', onKeyDown);
      document.body.classList.remove('focus-lock-active');

      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, [enabled, enterFullscreen, requestFullscreenElement]);

  const releaseLock = useCallback(async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    }
    document.body.classList.remove('focus-lock-active');
  }, []);

  return {
    isFullscreen,
    needsReentry,
    enterFullscreen,
    releaseLock,
  };
}
