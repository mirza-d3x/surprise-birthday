# Firebase Setup Scripts

These scripts help automate Firebase setup tasks.

## Prerequisites

1. **Install Firebase Admin SDK:**
   ```bash
   npm install firebase-admin
   ```

2. **Get Service Account Key:**
   - Go to Firebase Console > Project Settings > Service Accounts
   - Click "Generate new private key"
   - Save the JSON file as `serviceAccountKey.json` in this directory
   - **⚠️ NEVER commit this file to git!**

3. **Add to .gitignore:**
   ```gitignore
   scripts/serviceAccountKey.json
   ```

## Scripts

### setAdminClaim.js

Sets admin custom claim on a Firebase user.

**Usage:**
1. Update `USER_UID` in the script with your user's UID
2. Get UID from: Firebase Console > Authentication > Users
3. Run:
   ```bash
   node scripts/setAdminClaim.js
   ```

**What it does:**
- Sets `admin: true` custom claim on the specified user
- User can then access the admin panel
- User may need to log out and back in for changes to take effect

### seedFirestore.js

Seeds Firestore with initial greeting data from `seed-data.json`.

**Usage:**
```bash
node scripts/seedFirestore.js
```

**What it does:**
- Creates `greeting/main` document in Firestore
- Populates it with data from `seed-data.json`
- Converts timestamps to Firestore format

**After running:**
- Update `targetTimestamp` in Firestore to your actual target date
- Upload media files through admin panel
- Update audio URLs after uploading

## Security Notes

- **Never commit `serviceAccountKey.json` to version control**
- This file has full admin access to your Firebase project
- Keep it secure and private
- Consider using environment variables in production

## Alternative: Manual Setup

If you prefer not to use these scripts, you can:
1. Set admin claims via Cloud Functions
2. Manually create Firestore documents in Firebase Console
3. Use the admin panel to configure everything

See `FIREBASE_SETUP.md` for manual setup instructions.

