import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MediaFile } from '../types';

interface ImageGalleryProps {
  images: MediaFile[];
}

/**
 * Image Gallery component to display uploaded images in a slideshow
 * Auto-rotates through images with smooth transitions
 */
export function ImageGallery({ images }: ImageGalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Auto-rotate images every 4 seconds
  useEffect(() => {
    if (images.length <= 1 || isPaused) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, 4000); // Change image every 4 seconds

    return () => clearInterval(interval);
  }, [images.length, isPaused]);

  if (images.length === 0) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.3 }}
      className="fixed z-30
        top-2 right-2 
        w-[120px] h-[160px]
        xs:w-[140px] xs:h-[180px]
        sm:w-[160px] sm:h-[200px]
        sm:top-4 sm:right-4
        md:w-[180px] md:h-[220px]
        lg:w-[200px] lg:h-[240px]
        xl:w-[220px] xl:h-[260px]
        2xl:w-[240px] 2xl:h-[280px]
        4xl:w-[280px] 4xl:h-[320px]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setTimeout(() => setIsPaused(false), 2000)}
    >
      <motion.div
        whileHover={{ scale: 1.05 }}
        className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-md rounded-lg sm:rounded-xl shadow-2xl overflow-hidden border-2 border-pink-300/50 dark:border-pink-700/50"
      >
        {/* Slideshow Container */}
        <div className="relative w-full h-full bg-gray-100 dark:bg-gray-900 overflow-hidden">
          {/* Single Image Slideshow */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, x: 100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -100 }}
              transition={{ 
                duration: 0.5, 
                ease: "easeInOut" 
              }}
              className="absolute inset-0 w-full h-full"
            >
              <img
                src={images[currentIndex].url}
                alt={`Image ${currentIndex + 1}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </motion.div>
          </AnimatePresence>
          
          {/* Image counter - smaller and subtle */}
          {images.length > 1 && (
            <div className="absolute top-1 right-1 sm:top-2 sm:right-2 bg-black/60 text-white px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-full text-[10px] xs:text-xs sm:text-sm font-medium">
              {currentIndex + 1}/{images.length}
            </div>
          )}

          {/* Navigation arrows - smaller and more subtle */}
          {images.length > 1 && (
            <>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setCurrentIndex((prev) => (prev - 1 + images.length) % images.length)}
                className="absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 active:bg-black text-white rounded-full 
                  w-6 h-6 xs:w-7 xs:h-7
                  sm:w-8 sm:h-8
                  md:w-9 md:h-9
                  lg:w-10 lg:h-10
                  flex items-center justify-center transition-all text-sm xs:text-base sm:text-lg md:text-xl lg:text-2xl
                  touch-manipulation shadow-md z-10"
                aria-label="Previous image"
              >
                ‹
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setCurrentIndex((prev) => (prev + 1) % images.length)}
                className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 active:bg-black text-white rounded-full 
                  w-6 h-6 xs:w-7 xs:h-7
                  sm:w-8 sm:h-8
                  md:w-9 md:h-9
                  lg:w-10 lg:h-10
                  flex items-center justify-center transition-all text-sm xs:text-base sm:text-lg md:text-xl lg:text-2xl
                  touch-manipulation shadow-md z-10"
                aria-label="Next image"
              >
                ›
              </motion.button>
            </>
          )}
        </div>

        {/* Dots indicator - smaller and compact */}
        {images.length > 1 && (
          <div className="flex justify-center gap-1 xs:gap-1.5 sm:gap-2 p-1.5 sm:p-2 bg-white/50 dark:bg-gray-800/50">
            {images.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`rounded-full transition-all touch-manipulation
                  ${idx === currentIndex
                    ? 'bg-pink-500 dark:bg-pink-400'
                    : 'bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 active:bg-gray-500'
                  }
                  w-1.5 h-1.5 xs:w-2 xs:h-2 sm:w-2.5 sm:h-2.5
                  ${idx === currentIndex ? 'w-4 xs:w-5 sm:w-6' : ''}
                `}
                aria-label={`Go to image ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

