# Firebase Setup Guide

This guide will walk you through creating and configuring your Firebase project for SurpriseBirthday.

## Step 1: Create Firebase Project

1. **Go to Firebase Console**
   - Visit: https://console.firebase.google.com/
   - Sign in with your Google account

2. **Create New Project**
   - Click "Add project" or "Create a project"
   - Enter project name: `surprise-birthday` (or your preferred name)
   - Click "Continue"

3. **Configure Google Analytics (Optional)**
   - You can enable or disable Google Analytics
   - For this app, it's optional
   - Click "Continue" and then "Create project"
   - Wait for project creation (30-60 seconds)

## Step 2: Enable Required Services

### 2.1 Enable Authentication

1. In Firebase Console, click **Authentication** in the left sidebar
2. Click **Get started**
3. Click on **Sign-in method** tab
4. Click on **Email/Password**
5. Toggle **Enable** to ON
6. Click **Save**

### 2.2 Enable Firestore Database

1. Click **Firestore Database** in the left sidebar
2. Click **Create database**
3. Choose **Start in test mode** (we'll update rules later)
4. Select a **location** (choose closest to your users)
   - For India: `asia-south1` (Mumbai)
   - For US: `us-central1`
   - For Europe: `europe-west1`
5. Click **Enable**
6. Wait for database creation

### 2.3 Enable Storage

1. Click **Storage** in the left sidebar
2. Click **Get started**
3. Choose **Start in test mode** (we'll update rules later)
4. Use the same location as Firestore
5. Click **Done**

## Step 3: Register Web App

1. Click the **Web icon** (`</>`) in the project overview
2. Register app:
   - App nickname: `SurpriseBirthday Web`
   - You can skip Firebase Hosting for now
   - Click **Register app**
3. **Copy the Firebase configuration**
   - You'll see a config object like:
   ```javascript
   const firebaseConfig = {
     apiKey: "AIza...",
     authDomain: "your-project.firebaseapp.com",
     projectId: "your-project-id",
     storageBucket: "your-project.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abcdef"
   };
   ```

## Step 4: Configure Environment Variables

1. In your project root, copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Open `.env` and fill in your Firebase config:
   ```env
   VITE_FIREBASE_API_KEY=AIza... (from step 3)
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
   VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
   ```

## Step 5: Deploy Security Rules

### 5.1 Firestore Rules

1. In Firebase Console, go to **Firestore Database** > **Rules**
2. Replace the default rules with the contents of `firestore.rules`:
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       function isAdmin() {
         return request.auth != null && (
           request.auth.token.admin == true ||
           request.auth.uid == request.resource.data.adminUID
         );
       }
       
       match /greeting/{document} {
         allow read: if true;
         allow write: if isAdmin();
       }
       
       match /greeting/logs/{logId} {
         allow read: if true;
         allow create: if true;
         allow update, delete: if isAdmin();
       }
     }
   }
   ```
3. Click **Publish**

### 5.2 Storage Rules

1. In Firebase Console, go to **Storage** > **Rules**
2. Replace the default rules with the contents of `storage.rules`:
   ```javascript
   rules_version = '2';
   service firebase.storage {
     match /b/{bucket}/o {
       function isAdmin() {
         return request.auth != null && (
           request.auth.token.admin == true ||
           request.auth.uid == resource.metadata.adminUID
         );
       }
       
       match /greeting-media/{allPaths=**} {
         allow read: if true;
         allow write: if isAdmin();
       }
     }
   }
   ```
3. Click **Publish**

## Step 6: Create Admin User

### Option 1: Create User via Console (Recommended for Testing)

1. Go to **Authentication** > **Users**
2. Click **Add user**
3. Enter email and password
4. Click **Add user**
5. **Copy the User UID** (you'll need this)

### Option 2: Create User via App

1. Run the app: `npm run dev`
2. Go to `/admin`
3. Try to log in (will create account if using Email/Password)
4. Note: You'll need to set admin permissions (see Step 7)

## Step 7: Set Admin Permissions

You have three options:

### Option A: Custom Claims (Recommended for Production)

**Using Firebase Admin SDK (requires Node.js):**

1. Install Firebase Admin SDK:
   ```bash
   npm install -g firebase-tools
   npm install firebase-admin
   ```

2. Create a script `scripts/setAdminClaim.js`:
   ```javascript
   const admin = require('firebase-admin');
   const serviceAccount = require('./path/to/serviceAccountKey.json');

   admin.initializeApp({
     credential: admin.credential.cert(serviceAccount)
   });

   const uid = 'YOUR_USER_UID_HERE';

   admin.auth().setCustomUserClaims(uid, { admin: true })
     .then(() => {
       console.log('Admin claim set successfully');
       process.exit(0);
     })
     .catch((error) => {
       console.error('Error setting admin claim:', error);
       process.exit(1);
     });
   ```

3. Get Service Account Key:
   - Go to Firebase Console > Project Settings > Service Accounts
   - Click "Generate new private key"
   - Save the JSON file securely
   - **Never commit this file to git!**

4. Run the script:
   ```bash
   node scripts/setAdminClaim.js
   ```

### Option B: Environment Variable (Easier for Development)

1. Get your User UID from Authentication > Users
2. Add to `.env`:
   ```env
   VITE_ADMIN_UID=your_user_uid_here
   ```

### Option C: Admin Token (Development Only)

1. Add to `.env`:
   ```env
   VITE_ADMIN_TOKEN=your_secret_token_here
   ```

## Step 8: Seed Initial Data

1. Go to **Firestore Database** > **Data**
2. Click **Start collection**
3. Collection ID: `greeting`
4. Click **Next**
5. Document ID: `main`
6. Click **Add field** and add fields from `seed-data.json`

**OR use the Firebase Console Import:**

1. Go to Firestore Database
2. Click the three dots menu
3. Select "Import"
4. Upload a JSON file (you'll need to convert seed-data.json format)

**OR use the Admin Panel:**

1. After logging in as admin, the app will create the document structure automatically
2. You can then edit all fields through the UI

## Step 9: Test the Setup

1. **Start the app:**
   ```bash
   npm install
   npm run dev
   ```

2. **Test public view:**
   - Visit: http://localhost:5173
   - Should show the greeting (or "No data found" if not seeded)

3. **Test admin panel:**
   - Visit: http://localhost:5173/admin
   - Log in with your admin credentials
   - Should see the admin panel

4. **Test file upload:**
   - In admin panel, try uploading an image
   - Check Firebase Storage to verify file was uploaded

## Troubleshooting

### "Permission denied" errors
- Check that security rules are published
- Verify admin permissions are set correctly
- Check browser console for specific error messages

### "No data found"
- Create the `greeting/main` document in Firestore
- Use `seed-data.json` as a reference
- Or use the admin panel to create it

### Authentication not working
- Verify Email/Password is enabled in Authentication
- Check that `.env` file has correct values
- Clear browser cache and try again

### Storage upload fails
- Check Storage rules are published
- Verify admin permissions
- Check file size limits (default is 5MB, can be increased)

## Next Steps

After setup is complete:
1. Upload background music tracks
2. Upload midnight sound
3. Upload images/video
4. Configure midnight schedule
5. Customize messages and theme
6. Deploy to production

---

**Need help?** Check the main `README.md` for more details.

