import { useEffect, useState, useRef, useCallback } from 'react';
import { DateTime } from 'luxon';
import { MidnightConfig } from '../types';
import { logPlaybackAttempt } from '../utils/firestoreHelpers';

export interface ScheduledSoundsResult {
  nextPlayTime: number | null;
  lastPlayTime: number | null;
  isPlaying: boolean;
  play: () => Promise<void>;
  stop: () => void;
  simulatePlay: () => Promise<void>;
  error?: Error;
}

/**
 * Hook to schedule and play midnight sounds based on server-synced time
 * 
 * Computes the next midnight boundary in the configured timezone and
 * schedules playback. Handles missed playbacks if allowMissedPlayback is true.
 * 
 * @param config - Midnight sound configuration
 * @param nowFn - Function that returns current server-synced time
 * @param opts - Options including autoplayAllowed flag
 */
export function useScheduledSounds(
  config: MidnightConfig | null,
  nowFn: () => number,
  opts?: { autoplayAllowed?: boolean }
): ScheduledSoundsResult {
  const [nextPlayTime, setNextPlayTime] = useState<number | null>(null);
  const [lastPlayTime, setLastPlayTime] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<Error | undefined>();
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastPlayTimeRef = useRef<number | null>(null);

  // Compute next midnight in the configured timezone
  const computeNextMidnight = useCallback((now: number, timezone: string): number | null => {
    try {
      const nowDt = DateTime.fromMillis(now, { zone: timezone });
      let nextMidnight = nowDt.startOf('day').plus({ days: 1 });
      
      // If we're past midnight today, next midnight is tomorrow
      // If we're before midnight today, next midnight is today
      if (nowDt.hour === 0 && nowDt.minute === 0 && nowDt.second === 0) {
        // Exactly at midnight, schedule for next day
        nextMidnight = nowDt.plus({ days: 1 }).startOf('day');
      } else if (nowDt.hour >= 0 && nowDt.minute >= 0) {
        // After midnight today, next is tomorrow
        nextMidnight = nowDt.startOf('day').plus({ days: 1 });
      }
      
      return nextMidnight.toMillis();
    } catch (err) {
      console.error('Error computing next midnight:', err);
      return null;
    }
  }, []);

  // Play the midnight sound
  const playSound = useCallback(async (simulate = false): Promise<void> => {
    if (!config || !config.sound || !config.enabled) {
      return;
    }

    const now = nowFn();
    
    // Check if we're within the allowed date range
    if (!simulate && (now < config.startDate || now > config.endDate)) {
      return;
    }

    try {
      // Stop any currently playing sound
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      const audio = new Audio(config.sound.url);
      audioRef.current = audio;

      // Set up audio attributes for autoplay compliance
      audio.muted = !opts?.autoplayAllowed;
      audio.playsInline = true;

      // Handle playback
      const playPromise = audio.play();
      
      if (playPromise !== undefined) {
        await playPromise;
        setIsPlaying(true);
        
        // Unmute if autoplay was allowed
        if (opts?.autoplayAllowed) {
          audio.muted = false;
        }

        const playTime = nowFn();
        lastPlayTimeRef.current = playTime;
        setLastPlayTime(playTime);

        // Log successful playback
        await logPlaybackAttempt({
          timestamp: playTime,
          type: 'midnight',
          success: true,
          clientTime: Date.now(),
          serverTime: playTime,
        });

        // Handle end of playback
        audio.addEventListener('ended', () => {
          setIsPlaying(false);
          audioRef.current = null;
        });

        // Handle errors
        audio.addEventListener('error', async (e) => {
          setIsPlaying(false);
          const err = new Error(`Audio playback failed: ${e.type}`);
          setError(err);
          
          await logPlaybackAttempt({
            timestamp: nowFn(),
            type: 'midnight',
            success: false,
            error: err.message,
            clientTime: Date.now(),
            serverTime: nowFn(),
          });
          
          audioRef.current = null;
        });
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown playback error');
      setError(error);
      setIsPlaying(false);
      
      await logPlaybackAttempt({
        timestamp: nowFn(),
        type: 'midnight',
        success: false,
        error: error.message,
        clientTime: Date.now(),
        serverTime: nowFn(),
      });
    }
  }, [config, nowFn, opts?.autoplayAllowed]);

  // Stop playback
  const stopSound = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
      setIsPlaying(false);
    }
  }, []);

  // Simulate playback (for admin preview)
  const simulatePlay = useCallback(async () => {
    await playSound(true);
  }, [playSound]);

  // Schedule next playback
  useEffect(() => {
    if (!config || !config.enabled || !config.sound) {
      setNextPlayTime(null);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      return;
    }

    const scheduleNextPlay = () => {
      const now = nowFn();
      
      // Check if we're past the end date
      if (now > config.endDate) {
        setNextPlayTime(null);
        return;
      }

      // Check for missed playback
      if (config.allowMissedPlayback && lastPlayTimeRef.current) {
        const lastMidnight = DateTime.fromMillis(lastPlayTimeRef.current, { zone: config.timezone })
          .startOf('day');
        const nowDt = DateTime.fromMillis(now, { zone: config.timezone });
        const todayMidnight = nowDt.startOf('day');
        
        // If we missed a midnight and we're still within the date range
        if (lastMidnight < todayMidnight && now >= config.startDate && now <= config.endDate) {
          // Try to play the missed midnight sound
          playSound(false).catch(console.error);
        }
      }

      // Compute next midnight
      const nextMidnight = computeNextMidnight(now, config.timezone);
      
      if (!nextMidnight) {
        setNextPlayTime(null);
        return;
      }

      // Check if next midnight is within the allowed range
      if (nextMidnight > config.endDate) {
        setNextPlayTime(null);
        return;
      }

      setNextPlayTime(nextMidnight);

      // Schedule playback
      const delay = nextMidnight - now;
      
      if (delay > 0 && delay < 24 * 60 * 60 * 1000) { // Within 24 hours
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
        
        timeoutRef.current = setTimeout(() => {
          playSound(false).catch(console.error);
          // Reschedule for next day
          setTimeout(scheduleNextPlay, 1000);
        }, delay);
      } else {
        // Too far in the future, reschedule check
        setTimeout(scheduleNextPlay, 60 * 60 * 1000); // Check again in 1 hour
      }
    };

    scheduleNextPlay();

    // Re-check every hour to account for clock drift
    const checkInterval = setInterval(scheduleNextPlay, 60 * 60 * 1000);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      clearInterval(checkInterval);
      stopSound();
    };
  }, [config, nowFn, computeNextMidnight, playSound, stopSound]);

  return {
    nextPlayTime,
    lastPlayTime: lastPlayTimeRef.current,
    isPlaying,
    play: () => playSound(false),
    stop: stopSound,
    simulatePlay,
    error,
  };
}

