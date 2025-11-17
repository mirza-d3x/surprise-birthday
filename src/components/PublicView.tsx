import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { useServerTimeSync } from '../hooks/useServerTimeSync';
import { useMessagesRotation } from '../hooks/useMessagesRotation';
import { useCountdown } from '../hooks/useCountdown';
import { AudioPlayer } from './AudioPlayer';
import { MidnightSoundController } from './MidnightSoundController';
import { GreetingData, MidnightConfig } from '../types';

interface PublicViewProps {
  data: GreetingData;
}

/**
 * Public-facing view of the birthday greeting
 * Includes countdown, rotating messages, confetti, and audio controls
 */
export function PublicView({ data }: PublicViewProps) {
  const nowFn = useServerTimeSync();
  const currentMessage = useMessagesRotation(
    data.messages,
    data.pinnedMessage,
    data.rotationIntervalMs
  );
  const countdown = useCountdown(data.targetTimestamp, data.targetTimezone, nowFn);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [isLargeScreen, setIsLargeScreen] = useState(false);

  // Detect large screen (smart TV)
  useEffect(() => {
    const checkScreenSize = () => {
      setIsLargeScreen(window.innerWidth >= 1920);
    };
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Trigger confetti on reveal
  useEffect(() => {
    if (data.reveal && countdown.isPast) {
      const duration = 5000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

      function randomInRange(min: number, max: number) {
        return Math.random() * (max - min) + min;
      }

      const interval = setInterval(() => {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
        });
      }, 250);
    }
  }, [data.reveal, countdown.isPast]);

  // Handle user interaction for autoplay
  const handleInteraction = () => {
    if (!hasInteracted) {
      setHasInteracted(true);
    }
  };

  const midnightConfig: MidnightConfig | null = data.midnightSound
    ? {
        sound: data.midnightSound,
        enabled: data.midnightEnabled,
        timezone: data.midnightTimezone,
        startDate: data.midnightStartDate,
        endDate: data.midnightEndDate,
        allowMissedPlayback: data.allowMissedPlayback,
        allowAutoPlayOnLargeScreens: data.allowAutoPlayOnLargeScreens,
      }
    : null;

  const autoplayAllowed =
    hasInteracted ||
    (isLargeScreen && data.allowAutoPlayOnLargeScreens) ||
    data.backgroundDefaults.autoplay === true;

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-8 transition-all duration-500"
      style={{
        background: data.theme.background,
        color: data.theme.textColor,
      }}
      onClick={handleInteraction}
      onTouchStart={handleInteraction}
    >
      {/* Background Video */}
      {data.video && (
        <video
          autoPlay
          loop
          muted
          playsInline
          className="fixed inset-0 w-full h-full object-cover -z-10"
        >
          <source src={data.video.url} type={data.video.contentType} />
        </video>
      )}

      {/* Background Images */}
      {!data.video && data.images.length > 0 && (
        <div className="fixed inset-0 -z-10">
          {data.images.map((img, idx) => (
            <img
              key={idx}
              src={img.url}
              alt={`Background ${idx + 1}`}
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
          ))}
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-4xl w-full text-center space-y-6 sm:space-y-8 z-10">
        {/* Title */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-4">
          {data.title}
        </h1>

        {/* Subtitle */}
        {data.subtitle && (
          <h2 className="text-xl sm:text-2xl md:text-3xl font-light mb-8">
            {data.subtitle}
          </h2>
        )}

        {/* Countdown */}
        {!countdown.isPast && (
          <div className="bg-black/30 backdrop-blur-sm rounded-lg p-6 sm:p-8 mb-8">
            <h3 className="text-2xl sm:text-3xl font-semibold mb-4">Countdown</h3>
            <div className="grid grid-cols-4 gap-4 sm:gap-6">
              <div>
                <div className="text-3xl sm:text-4xl md:text-5xl font-bold">
                  {countdown.days}
                </div>
                <div className="text-sm sm:text-base">Days</div>
              </div>
              <div>
                <div className="text-3xl sm:text-4xl md:text-5xl font-bold">
                  {countdown.hours}
                </div>
                <div className="text-sm sm:text-base">Hours</div>
              </div>
              <div>
                <div className="text-3xl sm:text-4xl md:text-5xl font-bold">
                  {countdown.minutes}
                </div>
                <div className="text-sm sm:text-base">Minutes</div>
              </div>
              <div>
                <div className="text-3xl sm:text-4xl md:text-5xl font-bold">
                  {countdown.seconds}
                </div>
                <div className="text-sm sm:text-base">Seconds</div>
              </div>
            </div>
          </div>
        )}

        {/* Message Display */}
        <div className="bg-black/30 backdrop-blur-sm rounded-lg p-6 sm:p-8 min-h-[200px] flex items-center justify-center">
          <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-medium leading-relaxed">
            {currentMessage}
          </p>
        </div>

        {/* Audio Controls */}
        <div className="space-y-4">
          {data.backgroundMusic.length > 0 && (
            <AudioPlayer
              tracks={data.backgroundMusic}
              defaults={data.backgroundDefaults}
            />
          )}

          <MidnightSoundController
            config={midnightConfig}
            nowFn={nowFn}
            autoplayAllowed={autoplayAllowed}
          />
        </div>
      </div>
    </div>
  );
}

