import { useEffect, useState, useRef } from 'react';
import { serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

/**
 * Hook to sync client time with Firebase server time
 * Returns a function that returns the current server-synced time
 * 
 * This avoids client clock drift issues by computing the offset
 * between client time and server time once, then applying that
 * offset to all future time calculations.
 */
export function useServerTimeSync(): () => number {
  const [serverOffset, setServerOffset] = useState<number>(0);
  const offsetRef = useRef<number>(0);
  const lastSyncRef = useRef<number>(Date.now());

  useEffect(() => {
    let mounted = true;

    // Function to sync with server time
    const syncServerTime = async () => {
      try {
        // Use Firestore's serverTimestamp to get server time
        // We'll make a dummy write and read it back to get the timestamp
        const startTime = Date.now();
        
        // Create a temporary document to get server timestamp
        const { doc, setDoc, getDoc, deleteDoc, collection } = await import('firebase/firestore');
        const tempRef = doc(collection(db, '_temp_time_sync'));
        
        await setDoc(tempRef, { timestamp: serverTimestamp() });
        const snapshot = await getDoc(tempRef);
        await deleteDoc(tempRef);
        
        const endTime = Date.now();
        const roundTripTime = endTime - startTime;
        
        if (snapshot.exists() && snapshot.data().timestamp) {
          const serverTime = snapshot.data().timestamp.toMillis();
          const clientTime = startTime + roundTripTime / 2; // Estimate midpoint
          const offset = serverTime - clientTime;
          
          if (mounted) {
            offsetRef.current = offset;
            setServerOffset(offset);
            lastSyncRef.current = Date.now();
          }
        }
      } catch (error) {
        console.warn('Failed to sync server time, using client time:', error);
        // Fallback to client time if sync fails
        if (mounted) {
          offsetRef.current = 0;
          setServerOffset(0);
        }
      }
    };

    // Initial sync
    syncServerTime();

    // Re-sync every 5 minutes to account for clock drift
    const syncInterval = setInterval(() => {
      syncServerTime();
    }, 5 * 60 * 1000);

    return () => {
      mounted = false;
      clearInterval(syncInterval);
    };
  }, []);

  // Return function that computes current server time
  return () => {
    return Date.now() + offsetRef.current;
  };
}

