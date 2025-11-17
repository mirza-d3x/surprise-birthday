# 🎯 Firebase Setup - Step by Step

You're already logged in to Firebase! Follow these steps:

## ✅ Step 1: Create Firebase Project (Web Console)

1. **Open Firebase Console:**
   - Go to: https://console.firebase.google.com/
   - You should see your account (mohammedmirsa010@gmail.com)

2. **Create New Project:**
   - Click **"Add project"** or **"Create a project"**
   - Project name: `surprise-birthday` (or any name you prefer)
   - Click **Continue**
   - (Optional) Enable/disable Google Analytics
   - Click **Continue** → **Create project**
   - Wait 30-60 seconds

3. **Note Your Project ID:**
   - After creation, you'll see your Project ID
   - Example: `surprise-birthday-abc123`
   - **Copy this - you'll need it!**

## ✅ Step 2: Enable Services

### Enable Authentication:
1. Click **Authentication** in left sidebar
2. Click **Get started**
3. Click **Sign-in method** tab
4. Click **Email/Password**
5. Toggle **Enable** to ON
6. Click **Save**

### Enable Firestore:
1. Click **Firestore Database** in left sidebar
2. Click **Create database**
3. Choose **Start in test mode**
4. Select location (e.g., `asia-south1` for India)
5. Click **Enable**

### Enable Storage:
1. Click **Storage** in left sidebar
2. Click **Get started**
3. Choose **Start in test mode**
4. Use same location as Firestore
5. Click **Done**

## ✅ Step 3: Register Web App

1. Click the **Web icon** (`</>`) in project overview
2. App nickname: `SurpriseBirthday Web`
3. Skip Firebase Hosting (we'll set it up later)
4. Click **Register app**
5. **Copy the Firebase config** - you'll see:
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

## ✅ Step 4: Update Project Files

### Update .firebaserc:
```bash
# Edit .firebaserc and replace with your project ID
```

Or run this command (replace YOUR_PROJECT_ID):
```bash
echo '{"projects":{"default":"YOUR_PROJECT_ID"}}' > .firebaserc
```

### Create .env file:
```bash
cp .env.example .env
```

Then edit `.env` and add your Firebase config:
```env
VITE_FIREBASE_API_KEY=your_api_key_from_step_3
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

## ✅ Step 5: Deploy Security Rules

### Option A: Using Firebase Console (Easier)

**Firestore Rules:**
1. Go to **Firestore Database** > **Rules**
2. Copy contents from `firestore.rules` file
3. Paste into rules editor
4. Click **Publish**

**Storage Rules:**
1. Go to **Storage** > **Rules**
2. Copy contents from `storage.rules` file
3. Paste into rules editor
4. Click **Publish**

### Option B: Using CLI

```bash
firebase deploy --only firestore:rules,storage:rules
```

## ✅ Step 6: Create Admin User

1. Go to **Authentication** > **Users**
2. Click **Add user**
3. Enter email: `admin@example.com` (use your email)
4. Enter password (choose a strong password)
5. Click **Add user**
6. **Copy the User UID** (shown after creation)

## ✅ Step 7: Set Admin Permissions

### Option 1: Using Script (Recommended)

1. Get Service Account Key:
   - Go to **Project Settings** > **Service Accounts**
   - Click **Generate new private key**
   - Save as `scripts/serviceAccountKey.json`

2. Edit `scripts/setAdminClaim.js`:
   - Replace `YOUR_USER_UID_HERE` with your User UID from Step 6

3. Run:
   ```bash
   npm run setup:admin
   ```

### Option 2: Environment Variable (Easier)

Add to `.env`:
```env
VITE_ADMIN_UID=your_user_uid_from_step_6
```

## ✅ Step 8: Seed Initial Data

### Option 1: Using Script
```bash
npm run setup:seed
```

### Option 2: Manual
1. Go to **Firestore Database** > **Data**
2. Click **Start collection**
3. Collection ID: `greeting`
4. Document ID: `main`
5. Add fields from `seed-data.json`

## ✅ Step 9: Test Everything

```bash
npm run dev
```

- Public view: http://localhost:5173
- Admin panel: http://localhost:5173/admin
- Log in with your admin credentials

---

## 🎉 You're Done!

Your Firebase project is now set up and ready to use!

**Next steps:**
- Upload media files through admin panel
- Customize messages and theme
- Configure midnight sound schedule
- Deploy to production

