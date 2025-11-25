import { Timestamp } from 'firebase/firestore';

export interface GreetingMessage {
  id: string;
  text: string;
}

export interface MediaFile {
  url: string;
  name: string;
  size: number;
  contentType: string;
  uploadedAt: Timestamp;
}

export interface BackgroundMusicTrack extends MediaFile {
  id: string;
}

export interface MidnightSound extends MediaFile {
  id: string;
}

export interface BackgroundDefaults {
  defaultTrackId?: string;
  defaultVolume?: number; // 0-1
  loop?: boolean;
  autoplay?: boolean;
}

export interface Theme {
  background: string;
  textColor: string;
}

export interface GreetingData {
  title: string;
  subtitle?: string;
  messages: GreetingMessage[];
  pinnedMessage: string | null;
  targetTimestamp: number; // unix ms
  targetTimezone: string; // IANA timezone
  timezoneNotes?: string;
  images: MediaFile[];
  imagesEnabled: boolean;
  video: MediaFile | null;
  videoEnabled: boolean;
  backgroundMusic: BackgroundMusicTrack[];
  backgroundDefaults: BackgroundDefaults;
  midnightSound: MidnightSound | null;
  midnightEnabled: boolean;
  midnightTimezone: string; // IANA
  midnightStartDate: number; // unix ms
  midnightEndDate: number; // unix ms
  allowMissedPlayback: boolean;
  allowAutoPlayOnLargeScreens?: boolean;
  theme: Theme;
  reveal: boolean;
  rotationIntervalMs: number;
  wishesEnabled: boolean;
  unlockTimestamp?: number; // unix ms - when gift unlocks
  unlockTimezone?: string; // IANA timezone
  correctPIN?: string; // The correct 6-digit PIN set by admin
  unlockImages?: MediaFile[]; // Images to display when gift is unlocked
  updatedAt: Timestamp;
}

export interface MidnightConfig {
  sound: MidnightSound | null;
  enabled: boolean;
  timezone: string;
  startDate: number;
  endDate: number;
  allowMissedPlayback: boolean;
  allowAutoPlayOnLargeScreens?: boolean;
}

export interface PlaybackLog {
  timestamp: number;
  type: 'midnight' | 'background';
  success: boolean;
  error?: string;
  clientTime: number;
  serverTime: number;
}

