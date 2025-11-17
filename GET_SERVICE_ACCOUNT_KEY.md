# How to Get Firebase Service Account Key

## Step-by-Step Guide

### Step 1: Open Firebase Console
1. Go to: https://console.firebase.google.com/
2. Select your project: **surprise-birthday**

### Step 2: Navigate to Service Accounts
1. Click the **gear icon** (⚙️) next to "Project Overview" in the left sidebar
2. Click **"Project settings"**
3. Click on the **"Service accounts"** tab at the top

### Step 3: Generate Private Key
1. You'll see a section titled **"Firebase Admin SDK"**
2. Click the button: **"Generate new private key"**
3. A warning dialog will appear - click **"Generate key"**
4. A JSON file will automatically download to your computer

### Step 4: Save the File
1. The downloaded file will have a name like: `surprise-birthday-firebase-adminsdk-xxxxx-xxxxxxxxxx.json`
2. **Rename it to:** `serviceAccountKey.json`
3. **Move it to:** `/Users/mohammedmirsa/Desktop/Kunjieeeeee/scripts/` directory

### Step 5: Verify File Location
The file should be at:
```
/Users/mohammedmirsa/Desktop/Kunjieeeeee/scripts/serviceAccountKey.json
```

### Step 6: Run the Seed Script Again
```bash
npm run setup:seed
```

---

## Alternative: Manual Setup (No Service Account Needed)

If you prefer not to use the service account key, you can manually create the document:

1. Go to **Firestore Database** > **Data** in Firebase Console
2. Click **"Start collection"**
3. Collection ID: `greeting`
4. Document ID: `main`
5. Click **"Add field"** and add fields from `seed-data.json`

---

## Security Note

⚠️ **IMPORTANT:** The service account key gives full admin access to your Firebase project. 
- **Never commit it to git** (it's already in .gitignore)
- **Keep it secure and private**
- **Don't share it publicly**

