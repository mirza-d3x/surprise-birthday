# Quick Fix for Service Account Key

## The Issue
The seed script needs a Firebase service account key to authenticate and write to Firestore.

## Solution: Get Service Account Key

### Method 1: Direct Link (Easiest)
1. **Click this link:** https://console.firebase.google.com/project/surprise-birthday/settings/serviceaccounts/adminsdk
2. Click **"Generate new private key"**
3. Click **"Generate key"** (confirm the warning)
4. File downloads automatically

### Method 2: Manual Navigation
1. Go to: https://console.firebase.google.com/
2. Select project: **surprise-birthday**
3. Click **⚙️ Settings** → **Project settings**
4. Click **Service accounts** tab
5. Click **"Generate new private key"**
6. Click **"Generate key"**

## After Downloading

### Option A: Using Terminal (Recommended)
```bash
# This will find and move the downloaded file
mv ~/Downloads/surprise-birthday-*.json scripts/serviceAccountKey.json
```

### Option B: Manual
1. Find the downloaded file (usually in Downloads folder)
2. Rename it to: `serviceAccountKey.json`
3. Move it to: `scripts/` directory

### Verify It's in the Right Place
```bash
ls scripts/serviceAccountKey.json
```

Should show: `scripts/serviceAccountKey.json`

## Then Run the Seed Script
```bash
npm run setup:seed
```

---

## Alternative: Manual Setup (No Service Account Needed)

If you don't want to use the service account key, you can manually create the document:

1. Go to **Firestore Database** > **Data**
2. Click **"Start collection"**
3. Collection ID: `greeting`
4. Document ID: `main`
5. Click **"Add field"** for each field in `seed-data.json`

To see the structure:
```bash
cat seed-data.json
```

---

**Need help?** The service account key is just for the automated script. Manual setup works too!

