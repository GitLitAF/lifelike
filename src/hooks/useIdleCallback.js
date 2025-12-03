import { useRef, useEffect, useCallback } from 'react';

/**
 * useIdleCallback - Schedules work to run during browser idle periods
 *
 * This hook uses requestIdleCallback to run the provided callback only when
 * the browser is idle, making it perfect for background animations that
 * shouldn't interfere with the main application's performance.
 *
 * @param {Function} callback - Function to run during idle time
 * @param {Object} options - Configuration options
 * @param {boolean} options.enabled - Whether the idle loop should run (default: true)
 * @param {number} options.timeout - Optional timeout in ms to force execution (default: none)
 * @param {number} options.minIdleTime - Minimum idle time required to run callback in ms (default: 1)
 */
export const useIdleCallback = (callback, options = {}) => {
  const { enabled = true, timeout, minIdleTime = 1 } = options;

  const callbackRef = useRef(callback);
  const idleRef = useRef(null);

  // Keep callback ref updated
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const scheduleIdle = useCallback(() => {
    const idleOptions = timeout ? { timeout } : undefined;

    idleRef.current = requestIdleCallback((deadline) => {
      // Only run if we have enough idle time
      if (deadline.timeRemaining() >= minIdleTime || deadline.didTimeout) {
        callbackRef.current(deadline);
      }
      // Re-schedule for next idle period
      if (enabled) {
        scheduleIdle();
      }
    }, idleOptions);
  }, [enabled, timeout, minIdleTime]);

  useEffect(() => {
    if (!enabled) {
      if (idleRef.current) {
        cancelIdleCallback(idleRef.current);
        idleRef.current = null;
      }
      return;
    }

    scheduleIdle();

    return () => {
      if (idleRef.current) {
        cancelIdleCallback(idleRef.current);
      }
    };
  }, [enabled, scheduleIdle]);

  return idleRef;
};

/**
 * Polyfill for requestIdleCallback in browsers that don't support it
 * Falls back to setTimeout with a reasonable delay
 */
if (typeof window !== 'undefined' && !window.requestIdleCallback) {
  window.requestIdleCallback = (callback, options) => {
    const start = Date.now();
    return setTimeout(() => {
      callback({
        didTimeout: false,
        timeRemaining: () => Math.max(0, 50 - (Date.now() - start)),
      });
    }, options?.timeout || 1);
  };

  window.cancelIdleCallback = (id) => {
    clearTimeout(id);
  };
}
