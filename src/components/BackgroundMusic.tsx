import { useEffect, useRef, useState } from 'react';
import { BackgroundMusicTrack, BackgroundDefaults } from '../types';

interface BackgroundMusicProps {
  tracks: BackgroundMusicTrack[];
  defaults: BackgroundDefaults;
}

/**
 * Hidden background music player for public view
 * Plays music automatically without showing any controls
 */
export function BackgroundMusic({ tracks, defaults }: BackgroundMusicProps) {
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playAttemptedRef = useRef(false);

  // Initialize audio
  useEffect(() => {
    if (tracks.length === 0) return;

    // Find default track or use first track
    const defaultIndex = defaults.defaultTrackId
      ? tracks.findIndex(t => t.id === defaults.defaultTrackId)
      : 0;
    const initialIndex = defaultIndex >= 0 ? defaultIndex : 0;
    
    setCurrentTrackIndex(initialIndex);
  }, [tracks, defaults.defaultTrackId]);

  // Set up audio element
  useEffect(() => {
    const currentTrack = tracks[currentTrackIndex];
    if (!currentTrack || !currentTrack.url) return;

    // Clean up previous audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeEventListener('play', () => {});
      audioRef.current.removeEventListener('pause', () => {});
      audioRef.current.removeEventListener('ended', () => {});
      audioRef.current.removeEventListener('error', () => {});
      audioRef.current = null;
    }
    playAttemptedRef.current = false;

    // Validate URL
    if (!currentTrack.url || currentTrack.url.trim() === '') {
      return;
    }

    const audio = new Audio(currentTrack.url);
    audioRef.current = audio;

    // Configure audio
    audio.volume = defaults.defaultVolume ?? 0.5;
    audio.loop = defaults.loop ?? true;
    audio.preload = 'auto'; // Preload audio immediately
    (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    
    // Start loading immediately
    audio.load();

    // Event handlers
    const handleError = (e: Event) => {
      console.error('Background music error:', e, 'URL:', currentTrack.url);
    };
    const handlePlay = () => {
      // Ensure it keeps playing
      if (audioRef.current && audioRef.current.paused) {
        audioRef.current.play().catch(() => {});
      }
    };
    const handlePause = () => {
      // Auto-resume if paused (unless user explicitly paused)
      if (defaults.autoplay && audioRef.current) {
        setTimeout(() => {
          if (audioRef.current && audioRef.current.paused) {
            audioRef.current.play().catch(() => {});
          }
        }, 100);
      }
    };
    const handleEnded = () => {
      if (defaults.loop) {
        // Restart the same track for continuous loop
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(() => {
            // If play fails, try again after a short delay
            setTimeout(() => {
              if (audioRef.current) {
                audioRef.current.play().catch(() => {});
              }
            }, 100);
          });
        }
      } else if (currentTrackIndex < tracks.length - 1) {
        setCurrentTrackIndex(currentTrackIndex + 1);
      }
    };

    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);

    // Handle autoplay - start playing immediately and continuously
    if (defaults.autoplay) {
      // Function to attempt playback
      const tryPlay = (unmute = false, isRetry = false) => {
        if (!audioRef.current) return;
        // Only check playAttemptedRef if this is not a retry
        if (!isRetry && playAttemptedRef.current) return;
        if (!isRetry) playAttemptedRef.current = true;
        
        // Start muted for autoplay compliance, then unmute if requested
        audioRef.current.muted = !unmute;
        
        // Try to play
        const playPromise = audioRef.current.play();
        
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              // Successfully started playing
              playAttemptedRef.current = true; // Mark as successful
              if (unmute) {
                audioRef.current!.muted = false;
              } else {
                // Unmute on first user interaction
                const unmuteOnInteraction = () => {
                  if (audioRef.current) {
                    audioRef.current.muted = false;
                  }
                  document.removeEventListener('click', unmuteOnInteraction);
                  document.removeEventListener('touchstart', unmuteOnInteraction);
                  document.removeEventListener('keydown', unmuteOnInteraction);
                  document.removeEventListener('mousemove', unmuteOnInteraction);
                };
                document.addEventListener('click', unmuteOnInteraction, { once: true });
                document.addEventListener('touchstart', unmuteOnInteraction, { once: true });
                document.addEventListener('keydown', unmuteOnInteraction, { once: true });
                document.addEventListener('mousemove', unmuteOnInteraction, { once: true });
              }
            })
            .catch((error) => {
              console.warn('Autoplay attempt failed:', error);
              // Don't reset playAttemptedRef here - allow retries via setTimeout
              // Autoplay blocked, try again on any interaction
              const playOnInteraction = () => {
                if (audioRef.current) {
                  audioRef.current.muted = false;
                  audioRef.current.play()
                    .then(() => {
                      playAttemptedRef.current = true;
                      // Keep playing continuously
                      if (audioRef.current && audioRef.current.paused) {
                        audioRef.current.play().catch(() => {});
                      }
                    })
                    .catch(() => {});
                }
                document.removeEventListener('click', playOnInteraction);
                document.removeEventListener('touchstart', playOnInteraction);
                document.removeEventListener('keydown', playOnInteraction);
                document.removeEventListener('mousemove', playOnInteraction);
              };
              document.addEventListener('click', playOnInteraction, { once: true });
              document.addEventListener('touchstart', playOnInteraction, { once: true });
              document.addEventListener('keydown', playOnInteraction, { once: true });
              document.addEventListener('mousemove', playOnInteraction, { once: true });
            });
        }
      };
      
      // Try to play when audio is ready
      if (audio.readyState >= 2) {
        // Audio is already loaded enough to play
        tryPlay();
      } else {
        // Wait for audio to be ready
        const handleCanPlay = () => {
          tryPlay();
          audio.removeEventListener('canplay', handleCanPlay);
        };
        const handleLoadedData = () => {
          tryPlay();
          audio.removeEventListener('loadeddata', handleLoadedData);
        };
        audio.addEventListener('canplay', handleCanPlay);
        audio.addEventListener('loadeddata', handleLoadedData);
        
        // Also try immediately (in case it's already ready)
        setTimeout(() => tryPlay(false, true), 100);
        setTimeout(() => tryPlay(false, true), 500); // Retry after 500ms
        setTimeout(() => tryPlay(false, true), 1000); // Retry after 1s
      }
      
      // Ensure continuous playback - restart if paused
      const checkPlayback = setInterval(() => {
        if (audioRef.current && audioRef.current.paused && !audioRef.current.ended) {
          audioRef.current.play().catch(() => {});
        }
      }, 1000);
      
      // Cleanup interval on unmount
      return () => {
        clearInterval(checkPlayback);
      };
    }

    // Cleanup function
    return () => {
      if (audioRef.current) {
        audioRef.current.removeEventListener('ended', handleEnded);
        audioRef.current.removeEventListener('error', handleError);
        audioRef.current.removeEventListener('play', handlePlay);
        audioRef.current.removeEventListener('pause', handlePause);
        // Don't pause on cleanup - let it keep playing
        // audioRef.current.pause();
        // audioRef.current = null;
      }
    };
  }, [currentTrackIndex, defaults.loop, defaults.autoplay, defaults.defaultVolume, tracks]);

  // Update volume when defaults change
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = defaults.defaultVolume ?? 0.5;
    }
  }, [defaults.defaultVolume]);

  // This component renders nothing - it's completely hidden
  return null;
}

