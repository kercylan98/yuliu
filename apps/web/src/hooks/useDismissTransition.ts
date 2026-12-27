import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Reusable smooth exit-animation coordinator for modals & mobile bottom sheets.
 * Triggers backdrop fade-out + downward sheet slide-out before unmounting.
 */
export function useDismissTransition(onClose: () => void, durationMs = 210) {
  const [closing, setClosing] = useState(false);
  const timerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const requestClose = useCallback(() => {
    if (closing) return;
    // Blur any active mobile input immediately so soft keyboard slides down alongside the drawer!
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setClosing(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      onCloseRef.current();
    }, durationMs);
  }, [closing, durationMs]);

  return { closing, requestClose };
}
