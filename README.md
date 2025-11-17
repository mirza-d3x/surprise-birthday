# SurpriseBirthday - Web App

A complete, production-ready web application for creating personalized birthday greetings with dynamic content, background music, and scheduled midnight sounds. Built with React, TypeScript, Vite, Tailwind CSS, and Firebase.

## Features

- 🎉 **Dynamic Content**: All content stored in Firestore and editable in real-time
- 🎵 **Background Music**: Multiple tracks with full player controls
- 🕛 **Scheduled Midnight Sounds**: Automatic playback at midnight (server-time synced)
- 📱 **Responsive Design**: Works seamlessly from phones to smart TVs
- 🎨 **Live Editing**: Admin panel for real-time content updates
- ⏰ **Countdown Timer**: Timezone-aware countdown to target date
- 🎊 **Confetti Animation**: Automatic confetti on reveal
- 🔄 **Message Rotation**: Random message rotation every 60 seconds
- 🔐 **Admin Authentication**: Secure admin access with Firebase Auth

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS
- **Backend**: Firebase (Firestore, Storage, Auth)
- **Time Handling**: Luxon (timezone support)
- **Animations**: Canvas Confetti

## Setup Instructions

### 1. Prerequisites

- Node.js 18+ and npm/yarn
- Google account for Firebase

### 2. Install Dependencies

```bash
npm install
```

### 3. Firebase Setup

**📖 See [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) for detailed step-by-step instructions.**

Quick summary:
1. Create Firebase project at https://console.firebase.google.com/
2. Enable Authentication (Email/Password)
3. Enable Firestore Database
4. Enable Storage
5. Register web app and copy config
6. Deploy security rules
7. Create admin user and set permissions

**Or use the quick checklist: [FIREBASE_CHECKLIST.md](./FIREBASE_CHECKLIST.md)**

### 4. Firebase Configuration

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Enable the following services:
   - **Authentication** (Email/Password provider)
   - **Firestore Database**
   - **Storage**

3. Copy `.env.example` to `.env` and fill in your Firebase credentials:

```bash
cp .env.example .env
```

4. Get your Firebase config from: Firebase Console > Project Settings > General > Your apps
5. Update `.env` with your values:

```env
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 4. Deploy Security Rules

#### Firestore Rules

Deploy `firestore.rules` to your Firebase project:

```bash
firebase deploy --only firestore:rules
```

Or manually copy the rules from `firestore.rules` to Firebase Console > Firestore Database > Rules.

#### Storage Rules

Deploy `storage.rules` to your Firebase project:

```bash
firebase deploy --only storage
```

Or manually copy the rules from `storage.rules` to Firebase Console > Storage > Rules.

### 5. Set Up Admin Access

**Option 1: Using Script (Recommended)**
```bash
# First, get service account key from Firebase Console
# Update USER_UID in scripts/setAdminClaim.js
# Then run:
npm run setup:admin
```

**Option 2: Manual Setup**

You have three options for admin authentication:

#### Option 1: Custom Claims (Recommended for Production)

Set a custom claim `admin: true` on your admin user. You can do this via:

- **Firebase Console**: Not directly supported, use Cloud Functions
- **Cloud Functions**: Create a function to set the claim
- **Admin SDK**: Use Firebase Admin SDK in a server environment

Example Cloud Function:

```javascript
const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

exports.setAdminClaim = functions.https.onCall(async (data, context) => {
  // Verify the caller has permission
  if (context.auth.token.admin !== true) {
    throw new functions.https.HttpsError('permission-denied', 'Only admins can set claims');
  }
  
  const uid = data.uid;
  await admin.auth().setCustomUserClaims(uid, { admin: true });
  return { success: true };
});
```

#### Option 2: Environment Variable (Development)

Set `VITE_ADMIN_UID` in your `.env` file to your Firebase Auth user UID:

```env
VITE_ADMIN_UID=your_admin_user_uid_here
```

#### Option 3: Admin Token (Fallback)

Set `VITE_ADMIN_TOKEN` in your `.env` file (for development only):

```env
VITE_ADMIN_TOKEN=your_secret_token_here
```

**Note**: In production, implement proper token verification server-side.

### 6. Seed Initial Data

**Option 1: Using Script (Recommended)**
```bash
# First, get service account key from Firebase Console
# Then run:
npm run setup:seed
```

**Option 2: Manual Setup**
1. Create a Firestore collection named `greeting`
2. Create a document with ID `main`
3. Copy the structure from `seed-data.json` and paste it into the document
4. Update the following fields:
   - `targetTimestamp`: Unix timestamp in milliseconds for the target date
   - `midnightStartDate`: Start date for midnight sounds (Unix ms)
   - `midnightEndDate`: End date for midnight sounds (default: targetTimestamp)
   - Replace placeholder audio URLs with actual Storage URLs after uploading files

### 7. Upload Media Files

1. Go to `/admin` and log in
2. Upload background music tracks, midnight sound, images, and video
3. Files will be stored in `greeting-media/` in Firebase Storage

### 8. Run the Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### 9. Build for Production

```bash
npm run build
```

The production build will be in the `dist` directory.

## Audio Configuration

### Background Music

- **Supported Formats**: MP3, AAC, MP4 (audio), OGG
- **Recommended Bitrate**: 128-192 kbps for mobile, 256 kbps for TV
- **File Size**: Keep under 5MB per track for faster loading
- **Upload**: Use the Admin Panel to upload multiple tracks
- **Controls**: Play/pause, volume, mute, next track, loop toggle
- **Autoplay**: Starts muted by default for browser compliance

### Midnight Sound

- **Scheduling**: Plays at 00:00:00 in the configured timezone
- **Server Time Sync**: Uses `useServerTimeSync` hook to avoid client clock drift
- **Timezone**: Configured via `midnightTimezone` (IANA format, e.g., "Asia/Kolkata")
- **Date Range**: Plays between `midnightStartDate` and `midnightEndDate` (inclusive)
- **Missed Playback**: If `allowMissedPlayback` is true, attempts to play missed midnights when client reconnects

### Autoplay Policies

Browsers block autoplay with sound to prevent unwanted audio. This app handles this by:

1. **Default Muted**: Background music starts muted
2. **User Gesture**: Requires user interaction (tap/click) to unmute
3. **Visual CTA**: Shows "Tap to play music" button if autoplay is blocked
4. **Smart TV Support**: Large screens (1920px+) can enable `allowAutoPlayOnLargeScreens` for more permissive autoplay

**Recommendations**:
- Upload short, silent-muted precursor tracks if absolute autoplay is required
- Always provide clear visual controls for audio
- Test on target devices (mobile, tablet, TV) before deployment

## Testing Midnight Sound

### Using Admin Panel

1. Go to `/admin` and navigate to "Midnight Sound" section
2. Click "Simulate Midnight" button
3. This uses server-synced time to preview the midnight sound without waiting

### Manual Testing

1. Set `midnightStartDate` to a recent past date
2. Set `midnightEndDate` to a future date
3. Set `midnightTimezone` to your local timezone
4. Wait for midnight or use the simulate function

### Debugging

1. Enable logging in Admin Panel (if implemented)
2. Check `greeting/logs` collection in Firestore for playback attempts
3. Check browser console for errors
4. Verify server time sync is working (check `useServerTimeSync` hook)

## Server Time Sync

The app uses `useServerTimeSync` hook to compute accurate server time:

1. **Initial Sync**: Makes a Firestore write/read to get server timestamp
2. **Offset Calculation**: Computes offset between client and server time
3. **Periodic Re-sync**: Re-syncs every 5 minutes to account for clock drift
4. **Timezone Conversion**: Uses Luxon to convert server time to target timezone

**Why This Matters**: Client clocks can drift or be incorrect. Using server time ensures midnight sounds play at the correct time across all devices.

## Project Structure

```
src/
├── components/
│   ├── AdminPanel.tsx       # Admin interface for editing
│   ├── AudioPlayer.tsx       # Background music player
│   ├── Login.tsx             # Admin login component
│   ├── MidnightSoundController.tsx  # Midnight sound controls
│   └── PublicView.tsx        # Public-facing greeting view
├── config/
│   └── firebase.ts           # Firebase initialization
├── hooks/
│   ├── useCountdown.ts       # Countdown timer hook
│   ├── useMessagesRotation.ts # Message rotation hook
│   ├── useScheduledSounds.ts # Midnight sound scheduling hook
│   └── useServerTimeSync.ts  # Server time synchronization hook
├── types/
│   └── index.ts              # TypeScript type definitions
├── utils/
│   ├── auth.ts               # Authentication utilities
│   ├── firestoreHelpers.ts   # Firestore helper functions
│   └── storage.ts            # Storage upload utilities
├── App.tsx                   # Main app component with routing
├── main.tsx                  # App entry point
└── index.css                 # Global styles
```

## Data Model

### Firestore Document: `greeting/main`

See `seed-data.json` for the complete structure. Key fields:

- `title`, `subtitle`: Greeting text
- `messages`: Array of rotating messages
- `pinnedMessage`: Optional pinned message (shown first)
- `targetTimestamp`: Target date/time (Unix ms)
- `targetTimezone`: IANA timezone string
- `backgroundMusic`: Array of audio tracks
- `backgroundDefaults`: Default audio settings
- `midnightSound`: Midnight sound file
- `midnightEnabled`: Enable/disable midnight sound
- `midnightTimezone`: Timezone for midnight scheduling
- `midnightStartDate`, `midnightEndDate`: Date range (Unix ms)
- `theme`: Background and text colors
- `reveal`: Enable confetti animation
- `rotationIntervalMs`: Message rotation interval

## Security

- **Firestore Rules**: Public read, admin-only write
- **Storage Rules**: Public read, admin-only write
- **Admin Access**: Custom claims, UID match, or token (dev only)
- **Authentication**: Firebase Email/Password auth

## Troubleshooting

### Audio Not Playing

1. Check browser autoplay policies (Chrome blocks autoplay with sound)
2. Verify user has interacted with the page
3. Check browser console for errors
4. Verify audio file URLs are accessible
5. Test with different audio formats (MP3, AAC)

### Midnight Sound Not Triggering

1. Verify `midnightEnabled` is true
2. Check `midnightStartDate` and `midnightEndDate` are correct
3. Verify `midnightTimezone` is correct (IANA format)
4. Check server time sync is working
5. Use Admin Panel "Simulate Midnight" to test
6. Check browser console for errors

### Admin Access Denied

1. Verify custom claim is set: `admin: true`
2. Check `VITE_ADMIN_UID` matches your user UID
3. Verify Firebase Auth is working
4. Check browser console for auth errors

### Firestore Permission Denied

1. Verify security rules are deployed
2. Check user is authenticated (for writes)
3. Verify admin status is correctly set
4. Check Firestore rules in Firebase Console

## Deployment

### Vercel

1. Install Vercel CLI: `npm i -g vercel`
2. Run `vercel` in project directory
3. Add environment variables in Vercel dashboard
4. Deploy: `vercel --prod`

### Netlify

1. Install Netlify CLI: `npm i -g netlify-cli`
2. Build: `npm run build`
3. Deploy: `netlify deploy --prod --dir=dist`

### Firebase Hosting

1. Install Firebase CLI: `npm i -g firebase-tools`
2. Initialize: `firebase init hosting`
3. Build: `npm run build`
4. Deploy: `firebase deploy --only hosting`

## License

MIT

## Support

For issues or questions, please check:
- Firebase Documentation: https://firebase.google.com/docs
- React Documentation: https://react.dev
- Luxon Documentation: https://moment.github.io/luxon/

---

**Built with ❤️ for Yashika (Moleey, Kunjiee, My little princess, Yaashieee)**

