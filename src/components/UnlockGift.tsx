import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useCountdown } from '../hooks/useCountdown';
import { useServerTimeSync } from '../hooks/useServerTimeSync';
import { MediaFile } from '../types';

interface UnlockGiftProps {
  unlockTimestamp: number;
  unlockTimezone: string;
  correctPIN?: string;
  unlockImages?: MediaFile[];
}

/**
 * Unlock Gift component
 * Shows button, popup for passcode entry, and countdown to unlock time
 */
export function UnlockGift({ unlockTimestamp, unlockTimezone, correctPIN, unlockImages = [] }: UnlockGiftProps) {
  const [showPopup, setShowPopup] = useState(false);
  const [showCountdownPopup, setShowCountdownPopup] = useState(false);
  const [showGiftPopup, setShowGiftPopup] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [passcode, setPasscode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const nowFn = useServerTimeSync();
  const unlockCountdown = useCountdown(unlockTimestamp, unlockTimezone, nowFn);

  // Show gift popup when countdown is past and images are available
  useEffect(() => {
    if (unlockCountdown.isPast && unlockImages.length > 0 && !showGiftPopup && !showCountdownPopup && !showPopup) {
      // Auto-show gift popup when unlocked
      setShowGiftPopup(true);
    }
  }, [unlockCountdown.isPast, unlockImages.length, showGiftPopup, showCountdownPopup, showPopup]);

  const handleOpenPopup = () => {
    setShowPopup(true);
  };

  const handleClosePopup = () => {
    setShowPopup(false);
    setPasscode('');
  };

  // Check if PIN is predictable (for logging purposes only, not blocking)
  const isPredictablePIN = (pin: string): boolean => {
    // Check for repeated digits (111111, 222222, etc.)
    if (/^(\d)\1{5}$/.test(pin)) {
      return true;
    }

    // Check for sequential ascending (123456, 234567, etc.)
    const digits = pin.split('').map(Number);
    let isSequentialAsc = true;
    for (let i = 1; i < digits.length; i++) {
      if (digits[i] !== digits[i - 1] + 1) {
        isSequentialAsc = false;
        break;
      }
    }
    if (isSequentialAsc) return true;

    // Check for sequential descending (654321, 543210, etc.)
    let isSequentialDesc = true;
    for (let i = 1; i < digits.length; i++) {
      if (digits[i] !== digits[i - 1] - 1) {
        isSequentialDesc = false;
        break;
      }
    }
    if (isSequentialDesc) return true;

    // Check for common patterns
    const commonPINs = [
      '000000', '111111', '222222', '333333', '444444', '555555',
      '666666', '777777', '888888', '999999',
      '123456', '654321', '012345', '543210',
      '123123', '321321', '112233', '332211',
      '121212', '212121', '101010', '010101'
    ];
    if (commonPINs.includes(pin)) {
      return true;
    }

    // Check for alternating patterns (121212, 010101, etc.)
    if (/^(\d{2})\1{2}$/.test(pin)) {
      return true;
    }

    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // PIN must be exactly 6 digits
    const trimmedPasscode = passcode.trim();
    if (!trimmedPasscode || trimmedPasscode.length !== 6) {
      alert('Please enter a valid 6-digit PIN');
      return;
    }

    // Validate it's all numbers
    if (!/^\d{6}$/.test(trimmedPasscode)) {
      alert('PIN must contain only numbers (0-9)');
      return;
    }

    setIsSubmitting(true);
    try {
      // Check if PIN is predictable
      const isPredictable = isPredictablePIN(trimmedPasscode);
      
      // Check if PIN is correct (if admin has set one)
      const isCorrect = correctPIN ? trimmedPasscode === correctPIN : null;

      // Get IP address from localStorage (cached when visitor loaded the page)
      // This is much faster than fetching it during submission
      const ip = localStorage.getItem('visitor_ip') || 'unknown';

      // Save PIN attempt to Firestore (always save, even if predictable)
      await addDoc(collection(db, 'greeting/unlock/attempts'), {
        passcode: trimmedPasscode,
        pinLength: 6,
        isCorrect: isCorrect, // true if correct, false if wrong, null if not set yet
        isPredictable: isPredictable, // true if predictable pattern detected
        timestamp: serverTimestamp(),
        ip: ip, // IP address cached from page load
      });

      console.log('PIN saved successfully:', trimmedPasscode, { isCorrect, isPredictable });

      // If PIN is predictable, don't show countdown - just close popup with message
      if (isPredictable) {
        alert('This PIN pattern is too predictable. Please enter a more secure PIN.');
        setShowPopup(false);
        setPasscode('');
        setIsSubmitting(false);
        return;
      }

      // Only show countdown for non-predictable PINs
      setShowPopup(false);
      setPasscode('');
      setShowCountdownPopup(true);
    } catch (error) {
      console.error('Error saving PIN attempt:', error);
      alert('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format countdown for display
  const formatCountdown = () => {
    if (unlockCountdown.isPast) {
      return 'Unlock time has arrived!';
    }
    return `${unlockCountdown.days}d ${unlockCountdown.hours}h ${unlockCountdown.minutes}m ${unlockCountdown.seconds}s`;
  };

  const handleNextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % unlockImages.length);
  };

  const handlePrevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + unlockImages.length) % unlockImages.length);
  };

  return (
    <>
      {/* Unlock Button - Show when countdown is not past and no popups are open */}
      {!showPopup && !showCountdownPopup && !showGiftPopup && !unlockCountdown.isPast && (
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1.2 }}
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleOpenPopup}
          className="mt-6 sm:mt-8 bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 hover:from-pink-700 hover:via-purple-700 hover:to-blue-700 text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl shadow-2xl text-base sm:text-lg md:text-xl font-bold border-2 border-white/20 backdrop-blur-sm"
        >
          🎁 Unlock Your Gift
        </motion.button>
      )}

      {/* View Gift Button - Show when unlocked, popup is closed, and images are available */}
      {!showPopup && !showCountdownPopup && !showGiftPopup && unlockCountdown.isPast && unlockImages.length > 0 && (
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1.2 }}
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowGiftPopup(true)}
          className="mt-6 sm:mt-8 bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 hover:from-pink-700 hover:via-purple-700 hover:to-blue-700 text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl shadow-2xl text-base sm:text-lg md:text-xl font-bold border-2 border-white/20 backdrop-blur-sm"
        >
          🎁 View Your Gift
        </motion.button>
      )}

      {/* Unlock Button - Show when unlocked but no images (fallback) */}
      {!showPopup && !showCountdownPopup && !showGiftPopup && unlockCountdown.isPast && unlockImages.length === 0 && (
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1.2 }}
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleOpenPopup}
          className="mt-6 sm:mt-8 bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 hover:from-pink-700 hover:via-purple-700 hover:to-blue-700 text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl shadow-2xl text-base sm:text-lg md:text-xl font-bold border-2 border-white/20 backdrop-blur-sm"
        >
          🎁 Unlock Your Gift
        </motion.button>
      )}

      {/* Passcode Popup */}
      <AnimatePresence>
        {showPopup && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleClosePopup}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            >
              {/* Popup */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-gradient-to-br from-white to-pink-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl shadow-2xl p-6 sm:p-8 max-w-md w-full border-2 border-pink-200/50 dark:border-gray-700"
              >
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-2 text-center">
                  🎁 Unlock Your Gift
                </h2>
                <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 mb-6 text-center">
                  Enter your phone passcode to unlock your gift
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="passcode" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Phone Passcode
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      id="passcode"
                      value={passcode}
                      onChange={(e) => {
                        // Only allow numeric input, max 6 digits
                        const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setPasscode(value);
                      }}
                      placeholder="000000"
                      className="w-full px-4 py-3 rounded-lg border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-center text-2xl font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                      maxLength={6}
                      minLength={6}
                      pattern="[0-9]{6}"
                      autoFocus
                    />
                    <p className="text-xs text-gray-500 mt-1 text-center">
                      {passcode.length}/6 digits {passcode.length === 6 && '✓'}
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={handleClosePopup}
                      className="flex-1 px-4 py-3 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!passcode.trim() || passcode.length !== 6 || isSubmitting}
                      className="flex-1 px-4 py-3 bg-gradient-to-r from-pink-600 to-purple-600 text-white rounded-lg font-medium hover:from-pink-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg"
                    >
                      {isSubmitting ? 'Submitting...' : 'Unlock'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Countdown Popup */}
      <AnimatePresence>
        {showCountdownPopup && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCountdownPopup(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            >
              {/* Countdown Popup */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-gradient-to-br from-pink-500/20 via-purple-500/20 to-blue-500/20 backdrop-blur-md rounded-2xl p-6 sm:p-8 max-w-md w-full border border-white/20 shadow-2xl"
              >
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="text-center"
                >
                  <h3 className="text-xl sm:text-2xl md:text-3xl font-bold text-white mb-4 drop-shadow-lg">
                    ⏳ Wait for sometime to unlock your gift
                  </h3>
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-white/20 mb-4">
                    <p className="text-sm sm:text-base text-white/80 mb-2">Unlock Time:</p>
                    <motion.div
                      key={`${unlockCountdown.days}-${unlockCountdown.hours}-${unlockCountdown.minutes}-${unlockCountdown.seconds}`}
                      initial={{ scale: 1.1 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.3 }}
                      className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white font-mono"
                    >
                      {formatCountdown()}
                    </motion.div>
                  </div>
                  <button
                    onClick={() => setShowCountdownPopup(false)}
                    className="w-full px-4 py-3 bg-gradient-to-r from-pink-600 to-purple-600 text-white rounded-lg font-medium hover:from-pink-700 hover:to-purple-700 transition-all shadow-lg"
                  >
                    Close
                  </button>
                </motion.div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Gift Images Popup - Shows when unlocked */}
      <AnimatePresence>
        {showGiftPopup && unlockImages.length > 0 && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowGiftPopup(false)}
              className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            >
              {/* Gift Images Popup */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-gradient-to-br from-pink-500/20 via-purple-500/20 to-blue-500/20 backdrop-blur-md rounded-2xl p-4 sm:p-6 max-w-4xl w-full max-h-[90vh] border border-white/20 shadow-2xl flex flex-col"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl sm:text-2xl md:text-3xl font-bold text-white drop-shadow-lg">
                    🎁 Your Gift!
                  </h3>
                  <button
                    onClick={() => setShowGiftPopup(false)}
                    className="text-white/80 hover:text-white text-2xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors"
                  >
                    ×
                  </button>
                </div>

                {/* Image Carousel */}
                <div className="relative flex-1 flex items-center justify-center min-h-[400px] sm:min-h-[500px]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentImageIndex}
                      initial={{ opacity: 0, x: 100 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -100 }}
                      transition={{ duration: 0.3 }}
                      className="w-full h-full flex items-center justify-center"
                    >
                      <img
                        src={unlockImages[currentImageIndex].url}
                        alt={`Gift ${currentImageIndex + 1}`}
                        className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-2xl"
                      />
                    </motion.div>
                  </AnimatePresence>

                  {/* Navigation Arrows */}
                  {unlockImages.length > 1 && (
                    <>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={handlePrevImage}
                        className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white rounded-full w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center text-2xl sm:text-3xl shadow-lg z-10"
                        aria-label="Previous image"
                      >
                        ‹
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={handleNextImage}
                        className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white rounded-full w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center text-2xl sm:text-3xl shadow-lg z-10"
                        aria-label="Next image"
                      >
                        ›
                      </motion.button>
                    </>
                  )}

                  {/* Image Counter */}
                  {unlockImages.length > 1 && (
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 text-white px-3 py-1.5 rounded-full text-sm font-medium">
                      {currentImageIndex + 1} / {unlockImages.length}
                    </div>
                  )}
                </div>

                {/* Dots Indicator */}
                {unlockImages.length > 1 && (
                  <div className="flex justify-center gap-2 mt-4">
                    {unlockImages.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setCurrentImageIndex(idx)}
                        className={`rounded-full transition-all ${
                          idx === currentImageIndex
                            ? 'bg-white w-8 h-2'
                            : 'bg-white/40 w-2 h-2 hover:bg-white/60'
                        }`}
                        aria-label={`Go to image ${idx + 1}`}
                      />
                    ))}
                  </div>
                )}

                {/* Close Button */}
                <button
                  onClick={() => setShowGiftPopup(false)}
                  className="mt-4 w-full px-4 py-3 bg-gradient-to-r from-pink-600 to-purple-600 text-white rounded-lg font-medium hover:from-pink-700 hover:to-purple-700 transition-all shadow-lg"
                >
                  Close
                </button>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

