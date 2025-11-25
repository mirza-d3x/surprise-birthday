/**
 * Privacy-friendly visitor tracking
 * Tracks visits without requiring login or storing sensitive data
 */

import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

export interface VisitorLog {
  timestamp: any; // Firestore Timestamp
  ipHash: string; // Hashed IP for privacy
  location?: {
    country?: string;
    city?: string;
    region?: string;
  };
  preciseLocation?: {
    latitude: number;
    longitude: number;
    address?: string; // Full address from reverse geocoding
    accuracy?: number; // GPS accuracy in meters
  };
  userAgent: string;
  referrer: string;
  screenSize?: {
    width: number;
    height: number;
  };
  timezone?: string;
  language?: string;
  visitorName?: string; // Optional, if visitor wants to leave name
  visitDuration?: number; // In milliseconds
  pageViews?: number;
}

/**
 * Hash IP address for privacy (simple hash, not cryptographic)
 */
function hashIP(ip: string): string {
  // Simple hash function for privacy
  let hash = 0;
  for (let i = 0; i < ip.length; i++) {
    const char = ip.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(16);
}

/**
 * Get visitor's IP address (client-side approximation)
 * Note: This gets the public IP, not the exact one
 */
export async function getVisitorIP(): Promise<string> {
  try {
    // Try to get IP from a public service
    const response = await fetch('https://api.ipify.org?format=json');
    const data = await response.json();
    return data.ip || 'unknown';
  } catch (error) {
    return 'unknown';
  }
}

/**
 * Get location from IP (approximate)
 */
async function getLocationFromIP(ip: string): Promise<{ country?: string; city?: string; region?: string }> {
  if (ip === 'unknown') return {};
  
  try {
    // Using ipapi.co (free tier allows 1000 requests/day)
    const response = await fetch(`https://ipapi.co/${ip}/json/`);
    const data = await response.json();
    return {
      country: data.country_name,
      city: data.city,
      region: data.region,
    };
  } catch (error) {
    // Fallback: try to get from browser timezone
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      return { region: timezone };
    } catch {
      return {};
    }
  }
}

/**
 * Get precise location using browser geolocation API
 * Returns GPS coordinates and reverse-geocoded address
 */
export async function getPreciseLocation(): Promise<{
  latitude: number;
  longitude: number;
  address?: string;
  accuracy?: number;
} | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }

    // Request location with timeout
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        
        // Try to get address from coordinates (reverse geocoding)
        let address: string | undefined;
        try {
          // Using OpenStreetMap Nominatim (free, no API key needed)
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
          );
          const data = await response.json();
          
          if (data.address) {
            // Build readable address
            const addr = data.address;
            const parts = [
              addr.house_number,
              addr.road,
              addr.neighbourhood || addr.suburb,
              addr.city || addr.town || addr.village,
              addr.state,
              addr.country,
            ].filter(Boolean);
            address = parts.join(', ');
          }
        } catch (error) {
          // Silently fail - we still have coordinates
          console.warn('Reverse geocoding failed:', error);
        }

        resolve({
          latitude,
          longitude,
          address,
          accuracy,
        });
      },
      (error) => {
        // User denied permission or location unavailable
        console.warn('Geolocation error:', error.message);
        resolve(null);
      },
      {
        enableHighAccuracy: true, // Try to get most accurate location
        timeout: 10000, // 10 second timeout
        maximumAge: 0, // Don't use cached location
      }
    );
  });
}

/**
 * Log a visitor to Firestore
 */
export async function logVisitor(visitorName?: string): Promise<void> {
  try {
    const startTime = Date.now();
    
    // Get visitor information
    const ip = await getVisitorIP();
    const ipHash = hashIP(ip);
    const location = await getLocationFromIP(ip);
    
    const visitorLog: Omit<VisitorLog, 'timestamp'> = {
      ipHash,
      location,
      userAgent: navigator.userAgent,
      referrer: document.referrer || 'direct',
      screenSize: {
        width: window.screen.width,
        height: window.screen.height,
      },
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      language: navigator.language,
      ...(visitorName ? { visitorName } : {}),
      pageViews: 1,
    };

    // Log to Firestore
    await addDoc(collection(db, 'greeting/visitors/logs'), {
      ...visitorLog,
      timestamp: serverTimestamp(),
    });

    // Track visit duration (will be updated on page unload)
    const visitStartTime = startTime;
    window.addEventListener('beforeunload', () => {
      const duration = Date.now() - visitStartTime;
      // Note: This won't always fire, but it's best effort
      addDoc(collection(db, 'greeting/visitors/logs'), {
        ...visitorLog,
        timestamp: serverTimestamp(),
        visitDuration: duration,
      }).catch(() => {
        // Silently fail on unload
      });
    });
  } catch (error) {
    // Silently fail - don't break the user experience
    console.warn('Failed to log visitor:', error);
  }
}

/**
 * Log an error to Firestore
 */
export async function logError(
  error: Error | string,
  context?: string,
  additionalData?: Record<string, any>
): Promise<void> {
  try {
    await addDoc(collection(db, 'greeting/logs'), {
      type: 'error',
      message: typeof error === 'string' ? error : error.message,
      stack: typeof error === 'string' ? undefined : error.stack,
      context: context || 'unknown',
      userAgent: navigator.userAgent,
      url: window.location.href,
      timestamp: serverTimestamp(),
      ...additionalData,
    });
  } catch (err) {
    // Silently fail - don't break the user experience
    console.warn('Failed to log error:', err);
  }
}

