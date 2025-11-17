import { DateTime } from 'luxon';
import { useScheduledSounds } from '../hooks/useScheduledSounds';
import { MidnightConfig } from '../types';

interface MidnightSoundControllerProps {
  config: MidnightConfig | null;
  nowFn: () => number;
  autoplayAllowed?: boolean;
  isAdmin?: boolean;
  onSimulate?: () => void;
  className?: string;
}

/**
 * MidnightSoundController component
 * Shows upcoming midnight time, manual play button, and admin controls
 */
export function MidnightSoundController({
  config,
  nowFn,
  autoplayAllowed = false,
  isAdmin = false,
  onSimulate,
  className = '',
}: MidnightSoundControllerProps) {
  const {
    nextPlayTime,
    lastPlayTime,
    isPlaying,
    play,
    stop,
    simulatePlay,
    error,
  } = useScheduledSounds(config, nowFn, { autoplayAllowed });

  if (!config || !config.enabled || !config.sound) {
    return null;
  }

  const formatNextPlayTime = (timestamp: number | null): string => {
    if (!timestamp) return 'No upcoming play';
    
    try {
      const dt = DateTime.fromMillis(timestamp, { zone: config.timezone });
      return dt.toLocaleString(DateTime.DATETIME_MED);
    } catch {
      return 'Invalid time';
    }
  };

  const formatLastPlayTime = (timestamp: number | null): string => {
    if (!timestamp) return 'Not played yet';
    
    try {
      const dt = DateTime.fromMillis(timestamp, { zone: config.timezone });
      return dt.toLocaleString(DateTime.DATETIME_MED);
    } catch {
      return 'Invalid time';
    }
  };

  const handleSimulate = async () => {
    await simulatePlay();
    onSimulate?.();
  };

  return (
    <div className={`bg-black/50 backdrop-blur-sm rounded-lg p-4 ${className}`}>
      <h3 className="text-white font-semibold mb-3 text-lg sm:text-xl">Midnight Sound</h3>
      
      {error && (
        <div className="mb-3 p-2 bg-red-500/20 text-red-200 rounded text-sm">
          Error: {error.message}
        </div>
      )}

      <div className="space-y-2 text-sm sm:text-base">
        <div className="flex justify-between items-center">
          <span className="text-gray-300">Next play:</span>
          <span className="text-white font-medium">{formatNextPlayTime(nextPlayTime)}</span>
        </div>
        
        <div className="flex justify-between items-center">
          <span className="text-gray-300">Last played:</span>
          <span className="text-white font-medium">{formatLastPlayTime(lastPlayTime)}</span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-gray-300">Status:</span>
          <span className={`font-medium ${isPlaying ? 'text-green-400' : 'text-gray-400'}`}>
            {isPlaying ? 'Playing' : 'Scheduled'}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {!isPlaying ? (
          <button
            onClick={play}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                play();
              }
            }}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400"
          >
            Play Now
          </button>
        ) : (
          <button
            onClick={stop}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                stop();
              }
            }}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-red-400"
          >
            Stop
          </button>
        )}

        {isAdmin && (
          <button
            onClick={handleSimulate}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSimulate();
              }
            }}
            className="flex-1 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-purple-400"
          >
            Simulate Midnight
          </button>
        )}
      </div>

      {!autoplayAllowed && (
        <div className="mt-3 p-2 bg-yellow-500/20 text-yellow-200 rounded text-xs sm:text-sm">
          Autoplay is blocked. Tap "Play Now" to hear the midnight sound.
        </div>
      )}
    </div>
  );
}

