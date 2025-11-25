import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { collection, query, orderBy, limit, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

interface Wish {
  id: string;
  name: string;
  message: string;
  timestamp: Timestamp | any;
  approved: boolean;
}

interface WishesDisplayProps {
  enabled: boolean;
}

/**
 * Component to display wishes in a carousel/marquee
 * Only shows if enabled by admin
 */
export function WishesDisplay({ enabled }: WishesDisplayProps) {
  const [wishes, setWishes] = useState<Wish[]>([]);

  useEffect(() => {
    if (!enabled) {
      setWishes([]);
      return;
    }

    // Query without where clause first to avoid index requirement
    // We'll filter approved wishes in the client
    const q = query(
      collection(db, 'greeting/wishes/messages'),
      orderBy('timestamp', 'desc'),
      limit(100) // Show last 100 wishes
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const wishesData = snapshot.docs
          .map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
          .filter((wish: any) => wish.approved !== false) as Wish[]; // Filter approved wishes
        setWishes(wishesData);
      },
      (error) => {
        console.error('Error loading wishes:', error);
      }
    );

    return unsubscribe;
  }, [enabled]);

  if (!enabled || wishes.length === 0) {
    return null;
  }

  // Duplicate wishes for seamless loop
  const duplicatedWishes = [...wishes, ...wishes];

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.5 }}
      className="fixed bottom-16 sm:bottom-20 md:bottom-24 left-0 right-0 z-40 overflow-hidden"
    >
      <div className="relative">
        {/* Gradient overlays for smooth fade effect */}
        <div className="absolute left-0 top-0 bottom-0 w-16 sm:w-24 md:w-32 lg:w-40 bg-gradient-to-r from-transparent via-white/80 to-transparent dark:from-transparent dark:via-gray-800/80 dark:to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-16 sm:w-24 md:w-32 lg:w-40 bg-gradient-to-l from-transparent via-white/80 to-transparent dark:from-transparent dark:via-gray-800/80 dark:to-transparent z-10 pointer-events-none" />
        
        {/* Scrolling marquee */}
        <div className="flex animate-scroll">
          {duplicatedWishes.map((wish, index) => (
            <motion.div
              key={`${wish.id}-${index}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.02, y: -5 }}
              className="flex-shrink-0 mx-2 sm:mx-3 md:mx-4 bg-gradient-to-br from-white/95 to-pink-50/95 dark:from-gray-800/95 dark:to-gray-900/95 backdrop-blur-sm rounded-xl shadow-xl p-3 sm:p-4 border border-pink-200/50 dark:border-pink-800 
                min-w-[250px] max-w-[280px]
                sm:min-w-[300px] sm:max-w-[350px]
                md:min-w-[350px] md:max-w-[400px]
                lg:min-w-[400px] lg:max-w-[450px]
                xl:min-w-[450px] xl:max-w-[500px]
                2xl:min-w-[500px] 2xl:max-w-[600px]"
            >
              <div className="flex items-start gap-2 mb-2">
                <span className="text-lg sm:text-xl md:text-2xl">💝</span>
                <div>
                  <p className="font-semibold text-pink-600 dark:text-pink-400 text-xs sm:text-sm md:text-base">
                    {wish.name}
                  </p>
                  <span className="text-xs text-gray-500">wishes:</span>
                </div>
              </div>
              <p className="text-gray-700 dark:text-gray-300 text-xs sm:text-sm md:text-base leading-relaxed">
                "{wish.message}"
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

