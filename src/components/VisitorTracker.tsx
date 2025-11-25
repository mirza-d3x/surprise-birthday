import { useEffect } from 'react';
import { logVisitor, getVisitorIP, getPreciseLocation } from '../utils/visitorTracking';
import { collection, addDoc, serverTimestamp, updateDoc, query, orderBy, getDocs, limit } from 'firebase/firestore';
import { db } from '../config/firebase';

/**
 * VisitorTracker component
 * Tracks visitors anonymously and optionally allows them to leave their name
 * Also caches IP address and gets precise location for gift delivery
 */
export function VisitorTracker() {
  useEffect(() => {
    // Log visitor on mount (non-blocking)
    logVisitor().catch(() => {
      // Silently fail
    });
    
    // Fetch and cache IP address in background (doesn't block user experience)
    // This IP will be used later for unlock attempts without delay
    getVisitorIP()
      .then((ip) => {
        // Store IP in localStorage for quick access during unlock attempts
        localStorage.setItem('visitor_ip', ip);
      })
      .catch(() => {
        // Silently fail - set fallback value
        localStorage.setItem('visitor_ip', 'unknown');
      });

    // Get precise location for gift delivery (runs in background)
    // This will request location permission from browser
    getPreciseLocation()
      .then((preciseLocation) => {
        if (preciseLocation) {
          // Find the most recent visitor log and update it with precise location
          // This is done in background, doesn't affect user experience
          const logsRef = collection(db, 'greeting/visitors/logs');
          const q = query(logsRef, orderBy('timestamp', 'desc'), limit(1));
          
          getDocs(q)
            .then((snapshot) => {
              if (!snapshot.empty) {
                const latestLog = snapshot.docs[0];
                updateDoc(latestLog.ref, {
                  preciseLocation: preciseLocation,
                }).catch(() => {
                  // Silently fail - location will be saved in next visit
                });
              } else {
                // If no log found, create a new one with precise location
                addDoc(logsRef, {
                  preciseLocation: preciseLocation,
                  timestamp: serverTimestamp(),
                  locationRequested: true,
                }).catch(() => {
                  // Silently fail
                });
              }
            })
            .catch(() => {
              // Silently fail
            });
        }
      })
      .catch(() => {
        // Silently fail - location permission denied or unavailable
      });
  }, []);

  return null; // This component doesn't render anything
}

