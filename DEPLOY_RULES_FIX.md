# Fix: Deploy Firestore Rules

## The Issue
Firebase CLI authentication expired. You need to re-authenticate.

## Solution 1: Re-authenticate Firebase CLI (Recommended)

Run this command in your terminal:
```bash
firebase login --reauth
```

This will:
1. Open your browser
2. Ask you to sign in with Google
3. Grant permissions
4. Re-authenticate the CLI

Then try deploying again:
```bash
firebase deploy --only firestore:rules
```

## Solution 2: Deploy via Firebase Console (Easier)

If CLI doesn't work, use the web console:

### Step 1: Open Firestore Rules
1. Go to: https://console.firebase.google.com/project/surprise-birthday/firestore/rules
2. Or: Firebase Console > Firestore Database > Rules

### Step 2: Copy Rules
Open `firestore.rules` file and copy ALL contents:
```bash
cat firestore.rules
```

### Step 3: Paste and Publish
1. Paste the rules into the Firebase Console editor
2. Click **"Publish"** button
3. Rules are now deployed!

## Solution 3: Check Authentication Status

First, check if you're logged in:
```bash
firebase login:list
```

If you see your account, try:
```bash
firebase logout
firebase login
```

Then deploy:
```bash
firebase deploy --only firestore:rules
```

---

**Quick Fix**: Use Solution 2 (Firebase Console) - it's the easiest and doesn't require CLI authentication!

