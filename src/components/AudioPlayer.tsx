import { useEffect, useRef, useState } from 'react';
import { BackgroundMusicTrack, BackgroundDefaults } from '../types';

interface AudioPlayerProps {
  tracks: BackgroundMusicTrack[];
  defaults: BackgroundDefaults;
  onTrackChange?: (trackId: string) => void;
  className?: string;
}

/**
 * AudioPlayer component for background music
 * Provides accessible controls with keyboard support and TV-friendly buttons
 */
export function AudioPlayer({ tracks, defaults, onTrackChange, className = '' }: AudioPlayerProps) {
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(defaults.defaultVolume ?? 0.5);
  const [isMuted, setIsMuted] = useState(true); // Start muted for autoplay compliance
  const [hasUserInteracted, setHasUserInteracted] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Load user preferences from localStorage
  useEffect(() => {
    const savedVolume = localStorage.getItem('bgMusicVolume');
    const savedMuted = localStorage.getItem('bgMusicMuted');
    
    if (savedVolume !== null) {
      setVolume(parseFloat(savedVolume));
    }
    if (savedMuted !== null) {
      setIsMuted(savedMuted === 'true');
    }
  }, []);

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

    // Validate URL
    if (!currentTrack.url || currentTrack.url.trim() === '') {
      console.warn('Audio track has no URL:', currentTrack);
      return;
    }

    const audio = new Audio(currentTrack.url);
    audioRef.current = audio;

    // Configure audio
    audio.volume = isMuted ? 0 : volume;
    audio.loop = defaults.loop ?? true;
    (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;

    // Event handlers
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      if (!defaults.loop && currentTrackIndex < tracks.length - 1) {
        setCurrentTrackIndex(currentTrackIndex + 1);
      }
    };
    const handleError = (e: Event) => {
      console.error('Audio error:', e, 'URL:', currentTrack.url);
      setAutoplayBlocked(true);
      setIsPlaying(false);
    };

    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    // Handle autoplay - try muted first, then unmute after user interaction
    if (defaults.autoplay && !isInitialized) {
      setIsInitialized(true);
      // Start muted for autoplay compliance
      audio.muted = true;
      
      // Try to play muted (usually allowed by browsers)
      audio.play()
        .then(() => {
          setIsPlaying(true);
          // Once playing, wait for user interaction to unmute
          const unmuteOnInteraction = () => {
            setHasUserInteracted(true);
            if (audioRef.current) {
              audioRef.current.muted = false;
              setIsMuted(false);
            }
            document.removeEventListener('click', unmuteOnInteraction);
            document.removeEventListener('touchstart', unmuteOnInteraction);
            document.removeEventListener('keydown', unmuteOnInteraction);
          };
          document.addEventListener('click', unmuteOnInteraction, { once: true });
          document.addEventListener('touchstart', unmuteOnInteraction, { once: true });
          document.addEventListener('keydown', unmuteOnInteraction, { once: true });
        })
        .catch((error) => {
          console.warn('Autoplay blocked, will play after user interaction:', error);
          setAutoplayBlocked(true);
          // Set up to play on first user interaction
          const playOnInteraction = () => {
            setHasUserInteracted(true);
            if (audioRef.current) {
              audioRef.current.muted = false;
              setIsMuted(false);
              audioRef.current.play()
                .then(() => setIsPlaying(true))
                .catch(console.error);
            }
            document.removeEventListener('click', playOnInteraction);
            document.removeEventListener('touchstart', playOnInteraction);
            document.removeEventListener('keydown', playOnInteraction);
          };
          document.addEventListener('click', playOnInteraction, { once: true });
          document.addEventListener('touchstart', playOnInteraction, { once: true });
          document.addEventListener('keydown', playOnInteraction, { once: true });
        });
    } else if (hasUserInteracted && !isPlaying) {
      // If autoplay is disabled but user has interacted, play
      audio.muted = false;
      setIsMuted(false);
      audio.play().catch((error) => {
        console.error('Playback failed:', error);
        setAutoplayBlocked(true);
      });
    }

    // Cleanup function
    return () => {
      if (audioRef.current) {
        audioRef.current.removeEventListener('play', handlePlay);
        audioRef.current.removeEventListener('pause', handlePause);
        audioRef.current.removeEventListener('ended', handleEnded);
        audioRef.current.removeEventListener('error', handleError);
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [currentTrackIndex, defaults.loop, hasUserInteracted, defaults.autoplay, volume, isMuted, tracks, isInitialized]);

  // Update volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
      localStorage.setItem('bgMusicVolume', volume.toString());
      localStorage.setItem('bgMusicMuted', isMuted.toString());
    }
  }, [volume, isMuted]);

  const handlePlayPause = async () => {
    if (!audioRef.current || tracks.length === 0) return;

    setHasUserInteracted(true);
    setAutoplayBlocked(false);

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      try {
        await audioRef.current.play();
        if (isMuted) {
          setIsMuted(false);
        }
      } catch (error) {
        console.error('Playback failed:', error);
        setAutoplayBlocked(true);
      }
    }
  };

  const handleNextTrack = () => {
    if (tracks.length === 0) return;
    const nextIndex = (currentTrackIndex + 1) % tracks.length;
    setCurrentTrackIndex(nextIndex);
    onTrackChange?.(tracks[nextIndex].id);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (newVolume > 0) {
      setIsMuted(false);
    }
  };

  const handleMuteToggle = () => {
    setIsMuted(!isMuted);
  };

  const handleLoopToggle = () => {
    if (audioRef.current) {
      audioRef.current.loop = !audioRef.current.loop;
    }
  };

  if (tracks.length === 0) {
    return null;
  }

  const currentTrack = tracks[currentTrackIndex];

  return (
    <div className={`bg-black/50 backdrop-blur-sm rounded-lg p-4 ${className}`}>
      {autoplayBlocked && !hasUserInteracted && (
        <div className="mb-4 text-center">
          <button
            onClick={handlePlayPause}
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-lg text-lg font-semibold transition-colors"
          >
            Tap to play music
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center gap-4">
        {/* Track Info */}
        <div className="flex-1 min-w-0">
          <p className="text-white font-medium truncate">{currentTrack.name}</p>
          <p className="text-gray-300 text-sm">
            Track {currentTrackIndex + 1} of {tracks.length}
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Play/Pause */}
          <button
            onClick={handlePlayPause}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handlePlayPause();
              }
            }}
            className="bg-white/20 hover:bg-white/30 text-white p-3 sm:p-4 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-white"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <svg className="w-6 h-6 sm:w-8 sm:h-8" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-6 h-6 sm:w-8 sm:h-8" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
              </svg>
            )}
          </button>

          {/* Next Track */}
          <button
            onClick={handleNextTrack}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleNextTrack();
              }
            }}
            className="bg-white/20 hover:bg-white/30 text-white p-3 sm:p-4 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-white"
            aria-label="Next track"
          >
            <svg className="w-6 h-6 sm:w-8 sm:h-8" fill="currentColor" viewBox="0 0 20 20">
              <path d="M4.555 5.168A1 1 0 003 6v8a1 1 0 001.555.832L10 11.202V14a1 1 0 001.555.832l6-4a1 1 0 000-1.664l-6-4A1 1 0 0011 6v2.798l-5.445-3.63z" />
            </svg>
          </button>

          {/* Volume Control */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleMuteToggle}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleMuteToggle();
                }
              }}
              className="bg-white/20 hover:bg-white/30 text-white p-2 sm:p-3 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-white"
              aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? (
                <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.793L4.383 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.383l4-4.707a1 1 0 011.617.793zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.793L4.383 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.383l4-4.707a1 1 0 011.617.793zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z" clipRule="evenodd" />
                </svg>
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={handleVolumeChange}
              className="w-20 sm:w-32 h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
              aria-label="Volume"
            />
          </div>

          {/* Loop Toggle */}
          <button
            onClick={handleLoopToggle}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleLoopToggle();
              }
            }}
            className={`p-2 sm:p-3 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-white ${
              audioRef.current?.loop
                ? 'bg-blue-600 text-white'
                : 'bg-white/20 hover:bg-white/30 text-white'
            }`}
            aria-label="Toggle loop"
          >
            <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

