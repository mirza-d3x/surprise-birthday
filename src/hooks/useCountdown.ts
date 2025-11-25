import { useEffect, useState } from 'react';
import { DateTime } from 'luxon';

export interface CountdownResult {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  total: number; // total milliseconds
  isPast: boolean;
}

/**
 * Hook to compute countdown to target timestamp in given timezone
 * Uses server-synced time function to avoid clock drift
 */
export function useCountdown(
  targetTimestamp: number,
  timezone: string,
  nowFn: () => number
): CountdownResult {
  const [countdown, setCountdown] = useState<CountdownResult>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    total: 0,
    isPast: false,
  });

  useEffect(() => {
    let isMounted = true;
    
    const updateCountdown = () => {
      if (!isMounted) return;
      
      const now = nowFn();
      const target = targetTimestamp;
      const diff = target - now;

      if (diff <= 0) {
        if (isMounted) {
          setCountdown((prev) => {
            // Only update if values changed to prevent infinite loops
            if (prev.isPast && prev.total === 0) return prev;
            return {
              days: 0,
              hours: 0,
              minutes: 0,
              seconds: 0,
              total: 0,
              isPast: true,
            };
          });
        }
        return;
      }

      // Convert to timezone-aware DateTime for accurate calculation
      const targetDt = DateTime.fromMillis(target, { zone: timezone });
      const nowDt = DateTime.fromMillis(now, { zone: timezone });
      const duration = targetDt.diff(nowDt, ['days', 'hours', 'minutes', 'seconds']);

      const newCountdown = {
        days: Math.floor(duration.days),
        hours: Math.floor(duration.hours),
        minutes: Math.floor(duration.minutes),
        seconds: Math.floor(duration.seconds),
        total: diff,
        isPast: false,
      };

      if (isMounted) {
        setCountdown((prev) => {
          // Only update if values actually changed
          if (
            prev.days === newCountdown.days &&
            prev.hours === newCountdown.hours &&
            prev.minutes === newCountdown.minutes &&
            prev.seconds === newCountdown.seconds &&
            prev.isPast === newCountdown.isPast
          ) {
            return prev;
          }
          return newCountdown;
        });
      }
    };

    // Initial update
    updateCountdown();
    
    // Update every second
    const interval = setInterval(updateCountdown, 1000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [targetTimestamp, timezone, nowFn]); // Include nowFn in dependencies to ensure updates

  return countdown;
}

