import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'framer-motion';
import { useServerTimeSync } from '../hooks/useServerTimeSync';
import { useMessagesRotation } from '../hooks/useMessagesRotation';
import { useCountdown } from '../hooks/useCountdown';
import { BackgroundMusic } from './BackgroundMusic';
import { MidnightSoundController } from './MidnightSoundController';
import { VisitorTracker } from './VisitorTracker';
import { WishesDisplay } from './WishesDisplay';
import { WishForm } from './WishForm';
import { ImageGallery } from './ImageGallery';
import { UnlockGift } from './UnlockGift';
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
  
  // Debug: Log when data changes
  useEffect(() => {
    console.log('PublicView: Data updated', {
      targetTimestamp: data.targetTimestamp,
      targetTimezone: data.targetTimezone,
      unlockTimestamp: data.unlockTimestamp,
      unlockTimezone: data.unlockTimezone,
    });
  }, [data.targetTimestamp, data.targetTimezone, data.unlockTimestamp, data.unlockTimezone]);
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
  
  // Trigger interaction immediately on mount to help with autoplay
  useEffect(() => {
    // Some browsers allow autoplay if there's been any user interaction
    // We'll trigger this programmatically to help autoplay work
    const timer = setTimeout(() => {
      setHasInteracted(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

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
      className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-8 transition-all duration-500 relative overflow-hidden"
      style={{
        background: data.theme.background,
        color: data.theme.textColor,
      }}
      onClick={handleInteraction}
      onTouchStart={handleInteraction}
    >
      {/* Animated floating particles */}
      {[...Array(20)].map((_, i) => {
        const randomX = Math.random() * 100;
        const randomDelay = Math.random() * 5;
        const randomDuration = Math.random() * 10 + 10;
        return (
          <motion.div
            key={i}
            className="absolute w-2 h-2 rounded-full bg-pink-300/30 pointer-events-none"
            initial={{
              x: `${randomX}vw`,
              y: '100vh',
              opacity: 0,
            }}
            animate={{
              y: '-10vh',
              opacity: [0, 1, 0],
              x: `${(randomX + Math.random() * 20) % 100}vw`,
            }}
            transition={{
              duration: randomDuration,
              repeat: Infinity,
              delay: randomDelay,
              ease: "linear",
            }}
          />
        );
      })}
      <VisitorTracker />
      {/* Hidden background music - plays automatically */}
      {data.backgroundMusic.length > 0 && (
        <BackgroundMusic
          tracks={data.backgroundMusic}
          defaults={data.backgroundDefaults}
        />
      )}
      {/* Image Gallery */}
      {data.imagesEnabled && data.images.length > 0 && <ImageGallery images={data.images} />}
      {data.wishesEnabled && (
        <>
          <WishesDisplay enabled={data.wishesEnabled} />
          <WishForm enabled={data.wishesEnabled} />
        </>
      )}
      {/* Background Video */}
      {data.videoEnabled && data.video && (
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

      {/* Background Images (only if no video and images not shown in gallery) */}
      {!data.videoEnabled && !data.imagesEnabled && data.images.length > 0 && (
        <div className="fixed inset-0 -z-10">
          {data.images.map((img, idx) => (
            <img
              key={idx}
              src={img.url}
              alt={`Background ${idx + 1}`}
              className="absolute inset-0 w-full h-full object-cover opacity-20"
            />
          ))}
        </div>
      )}

      {/* Main Content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="max-w-4xl w-full text-center space-y-4 sm:space-y-6 md:space-y-8 z-10 px-2 sm:px-4"
      >
        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, scale: 0.8, y: -30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, type: "spring", stiffness: 100 }}
          className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl 2xl:text-8xl font-bold mb-2 sm:mb-4 bg-gradient-to-r from-pink-200 via-white to-blue-200 bg-clip-text text-transparent drop-shadow-2xl"
        >
          {data.title}
        </motion.h1>

        {/* Subtitle */}
        <AnimatePresence mode="wait">
          {data.subtitle && (
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="text-base sm:text-xl md:text-2xl lg:text-3xl font-light mb-4 sm:mb-6 md:mb-8 text-white/90 drop-shadow-lg"
            >
              {data.subtitle}
            </motion.h2>
          )}
        </AnimatePresence>

        {/* Countdown */}
        <AnimatePresence>
          {!countdown.isPast && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="bg-gradient-to-br from-pink-500/20 via-purple-500/20 to-blue-500/20 backdrop-blur-md rounded-2xl p-4 sm:p-6 md:p-8 mb-4 sm:mb-6 md:mb-8 border border-white/20 shadow-2xl"
            >
              <motion.h3
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
                className="text-lg sm:text-2xl md:text-3xl font-semibold mb-3 sm:mb-4 text-white drop-shadow-lg"
              >
                Countdown
              </motion.h3>
              <div className="grid grid-cols-4 gap-2 sm:gap-4 md:gap-6">
                {[
                  { value: countdown.days, label: 'Days' },
                  { value: countdown.hours, label: 'Hours' },
                  { value: countdown.minutes, label: 'Minutes' },
                  { value: countdown.seconds, label: 'Seconds' },
                ].map((item, index) => (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.8 + index * 0.1 }}
                    className="bg-white/10 backdrop-blur-sm rounded-xl p-3 sm:p-4 border border-white/20"
                  >
                    <motion.div
                      key={item.value}
                      initial={{ scale: 1.2, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.3, type: "spring" }}
                      className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold bg-gradient-to-br from-pink-200 to-blue-200 bg-clip-text text-transparent"
                    >
                      {item.value}
                    </motion.div>
                    <div className="text-xs sm:text-sm md:text-base text-white/80 mt-1">{item.label}</div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Message Display */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1 }}
          className="bg-gradient-to-br from-pink-500/20 via-purple-500/20 to-blue-500/20 backdrop-blur-md rounded-2xl p-4 sm:p-6 md:p-8 min-h-[120px] sm:min-h-[150px] md:min-h-[200px] flex items-center justify-center border border-white/20 shadow-2xl"
        >
          <AnimatePresence mode="wait">
            <motion.p
              key={currentMessage}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
              className="text-base sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl font-medium leading-relaxed px-2 text-white drop-shadow-lg"
            >
              {currentMessage}
            </motion.p>
          </AnimatePresence>
        </motion.div>

        {/* Unlock Gift Button and Countdown */}
        {data.unlockTimestamp && data.unlockTimezone && (
          <UnlockGift
            unlockTimestamp={data.unlockTimestamp}
            unlockTimezone={data.unlockTimezone}
            correctPIN={data.correctPIN}
            unlockImages={data.unlockImages || []}
          />
        )}

        {/* Midnight Sound Controller (hidden, only for scheduled playback) */}
        <MidnightSoundController
          config={midnightConfig}
          nowFn={nowFn}
          autoplayAllowed={autoplayAllowed}
          className="hidden"
        />
      </motion.div>
    </div>
  );
}

