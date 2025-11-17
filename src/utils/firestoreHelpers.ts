import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { PlaybackLog } from '../types';

/**
 * Log a playback attempt to Firestore for debugging
 * This is optional and controlled by admin settings
 */
export async function logPlaybackAttempt(log: PlaybackLog): Promise<void> {
  try {
    await addDoc(collection(db, 'greeting/logs'), {
      ...log,
      loggedAt: serverTimestamp(),
    });
  } catch (error) {
    // Silently fail - logging is optional
    console.warn('Failed to log playback attempt:', error);
  }
}

