# Firebase Project Creation & Initialization Guide

This guide will walk you through creating a Firebase project and initializing it for this app.

## Step 1: Create Firebase Project (Web Console)

Since Firebase CLI has an issue, we'll use the web console:

1. **Go to Firebase Console**
   - Visit: https://console.firebase.google.com/
   - Sign in with your Google account

2. **Create New Project**
   - Click "Add project" or "Create a project"
   - Project name: `surprise-birthday` (or your preferred name)
   - Click "Continue"
   - (Optional) Enable/disable Google Analytics
   - Click "Create project"
   - Wait 30-60 seconds for project creation

3. **Note Your Project ID**
   - After creation, you'll see your Project ID (e.g., `surprise-birthday-abc123`)
   - **Copy this Project ID** - you'll need it later

## Step 2: Enable Required Services

### Enable Authentication

1. In Firebase Console, click **Authentication** in left sidebar
2. Click **Get started**
3. Click **Sign-in method** tab
4. Click **Email/Password**
5. Toggle **Enable** to ON
6. Click **Save**

### Enable Firestore Database

1. Click **Firestore Database** in left sidebar
2. Click **Create database**
3. Choose **Start in test mode** (we'll update rules)
4. Select location (e.g., `asia-south1` for India, `us-central1` for US)
5. Click **Enable**
6. Wait for database creation

### Enable Storage

1. Click **Storage** in left sidebar
2. Click **Get started**
3. Choose **Start in test mode** (we'll update rules)
4. Use same location as Firestore
5. Click **Done**

## Step 3: Register Web App

1. Click the **Web icon** (`</>`) in project overview
2. Register app:
   - App nickname: `SurpriseBirthday Web`
   - Skip Firebase Hosting for now
   - Click **Register app**
3. **Copy the Firebase configuration** - you'll see:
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

## Step 4: Update Configuration Files

### Update .firebaserc

1. Open `.firebaserc` in your project
2. Replace `your-project-id-here` with your actual Project ID:
   ```json
   {
     "projects": {
       "default": "surprise-birthday-abc123"
     }
   }
   ```

### Create .env file

1. Copy `.env.example` to `.env`:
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

### Option A: Using Firebase Console (Easier)

**Firestore Rules:**
1. Go to **Firestore Database** > **Rules**
2. Copy contents of `firestore.rules` from your project
3. Paste into the rules editor
4. Click **Publish**

**Storage Rules:**
1. Go to **Storage** > **Rules**
2. Copy contents of `storage.rules` from your project
3. Paste into the rules editor
4. Click **Publish**

### Option B: Using Firebase CLI (If working)

If you fix Firebase CLI, you can deploy:
```bash
firebase deploy --only firestore:rules,storage:rules
```

## Step 6: Create Admin User

1. Go to **Authentication** > **Users**
2. Click **Add user**
3. Enter email and password
4. Click **Add user**
5. **Copy the User UID** (you'll need this for admin setup)

## Step 7: Set Admin Permissions

### Option 1: Using Script (Recommended)

1. Get Service Account Key:
   - Go to **Project Settings** > **Service Accounts**
   - Click **Generate new private key**
   - Save the JSON file as `scripts/serviceAccountKey.json`

2. Update `scripts/setAdminClaim.js`:
   - Replace `YOUR_USER_UID_HERE` with your user's UID

3. Run:
   ```bash
   npm run setup:admin
   ```

### Option 2: Environment Variable

Add to `.env`:
```env
VITE_ADMIN_UID=your_user_uid_here
```

## Step 8: Seed Initial Data

### Option 1: Using Script

```bash
npm run setup:seed
```

### Option 2: Manual Setup

1. Go to **Firestore Database** > **Data**
2. Click **Start collection**
3. Collection ID: `greeting`
4. Document ID: `main`
5. Add fields from `seed-data.json`

## Step 9: Test the Setup

1. Start the app:
   ```bash
   npm run dev
   ```

2. Test public view: http://localhost:5173
3. Test admin panel: http://localhost:5173/admin

## Troubleshooting

### Firebase CLI Issues

If Firebase CLI doesn't work, you can:
- Use Firebase Console for all operations
- Reinstall Firebase CLI: `npm install -g firebase-tools`
- Or skip CLI entirely - everything can be done via console

### Permission Denied Errors

- Check security rules are published
- Verify admin permissions are set
- Check browser console for specific errors

---

**Next Steps:**
- Upload media files through admin panel
- Configure midnight sound schedule
- Customize messages and theme
- Deploy to production

