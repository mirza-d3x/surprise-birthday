# 🚀 Quick Firebase Initialization

## Method 1: Using Firebase CLI (Recommended)

### Step 1: Login to Firebase

```bash
firebase login
```

This will open your browser for Google authentication.

### Step 2: Create Project in Console

1. Go to: https://console.firebase.google.com/
2. Click **"Add project"** or **"Create a project"**
3. Enter project name: `surprise-birthday`
4. Click **Continue** → **Continue** → **Create project**
5. Wait for project creation (30-60 seconds)
6. **Note your Project ID** (shown after creation)

### Step 3: Initialize Firebase in This Project

```bash
firebase init
```

**When prompted, select:**
- ✅ **Firestore**: Configure security rules and indexes
- ✅ **Storage**: Configure security rules  
- ⚠️ **Hosting**: Optional (you can skip this for now)

**Choose your project** from the list (the one you just created)

**Use these file paths:**
- Firestore rules file: `firestore.rules` (already exists)
- Firestore indexes file: `firestore.indexes.json` (already exists)
- Storage rules file: `storage.rules` (already exists)
- Public directory: `dist` (for hosting, if you selected it)

### Step 4: Update .firebaserc

The `.firebaserc` file should be auto-updated, but verify it has your project ID:

```json
{
  "projects": {
    "default": "your-actual-project-id"
  }
}
```

### Step 5: Deploy Security Rules

```bash
firebase deploy --only firestore:rules,storage:rules
```

### Step 6: Get Firebase Config

1. Go to Firebase Console > Project Settings > General
2. Scroll to "Your apps" section
3. Click the **Web icon** (`</>`)
4. Register app (if not already done)
5. Copy the config values

### Step 7: Create .env File

```bash
cp .env.example .env
```

Then edit `.env` and add your Firebase config values.

---

## Method 2: Manual Setup (If CLI Doesn't Work)

Follow the detailed guide in `FIREBASE_INIT_GUIDE.md`

---

## After Initialization

1. **Enable Services:**
   - Authentication (Email/Password)
   - Firestore Database
   - Storage

2. **Create Admin User:**
   - Authentication > Users > Add user

3. **Set Admin Permissions:**
   ```bash
   npm run setup:admin
   ```

4. **Seed Initial Data:**
   ```bash
   npm run setup:seed
   ```

5. **Test the App:**
   ```bash
   npm run dev
   ```

---

**Need help?** See `FIREBASE_SETUP.md` for detailed instructions.

