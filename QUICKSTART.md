# Quick Start Guide

## 1. Install Dependencies

```bash
npm install
```

## 2. Set Up Firebase

**📖 For detailed instructions, see [FIREBASE_SETUP.md](./FIREBASE_SETUP.md)**

Quick steps:
1. Create a Firebase project at https://console.firebase.google.com/
2. Enable:
   - Authentication (Email/Password)
   - Firestore Database
   - Storage
3. Register web app and copy Firebase config
4. Copy `.env.example` to `.env` and add your Firebase config

## 3. Deploy Security Rules

**Firestore Rules:**
- Go to Firebase Console > Firestore Database > Rules
- Copy contents of `firestore.rules` and paste

**Storage Rules:**
- Go to Firebase Console > Storage > Rules
- Copy contents of `storage.rules` and paste

## 4. Create Firestore Document

1. Go to Firestore Database
2. Create collection: `greeting`
3. Create document with ID: `main`
4. Copy structure from `seed-data.json` and paste
5. Update `targetTimestamp` to your target date (Unix milliseconds)

## 5. Set Admin Access

**Option 1 (Recommended):** Use setup script
```bash
# Get service account key from Firebase Console
# Update USER_UID in scripts/setAdminClaim.js
npm run setup:admin
```

**Option 2:** Add to `.env`:
```env
VITE_ADMIN_UID=your_firebase_user_uid
```

**Option 3 (Dev only):** Add to `.env`:
```env
VITE_ADMIN_TOKEN=your_secret_token
```

## 6. Run Development Server

```bash
npm run dev
```

Visit `http://localhost:5173` for public view
Visit `http://localhost:5173/admin` for admin panel

## 7. Upload Media

1. Log in to `/admin`
2. Upload background music, midnight sound, images, and video
3. Configure audio settings and midnight schedule

## 8. Build for Production

```bash
npm run build
```

Deploy the `dist` folder to your hosting service.

---

**Need help?** 
- See `README.md` for detailed documentation
- See `FIREBASE_SETUP.md` for Firebase setup guide
- Use `FIREBASE_CHECKLIST.md` to track your progress

