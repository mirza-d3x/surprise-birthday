# Deploy to Firebase Hosting - Guide

## Option 1: Enable Hosting in Firebase Console (Recommended)

### Step 1: Enable Hosting
1. Go to: https://console.firebase.google.com/project/surprise-birthday/hosting
2. Click **"Get started"**
3. Follow the setup wizard

### Step 2: Deploy via CLI
After enabling hosting in the console, run:
```bash
firebase deploy --only hosting
```

## Option 2: Manual Deployment via Console

1. Go to: https://console.firebase.google.com/project/surprise-birthday/hosting
2. Click **"Get started"**
3. Choose **"Use existing hosting"** or **"Add another site"**
4. Upload the `dist` folder contents

## Option 3: Fix CLI and Deploy

If you're having issues with Firebase CLI:

1. **Re-authenticate:**
   ```bash
   firebase login --reauth
   ```

2. **Set the project:**
   ```bash
   firebase use surprise-birthday
   ```

3. **Initialize hosting (if needed):**
   ```bash
   firebase init hosting
   ```
   - Use existing configuration
   - Public directory: `dist`
   - Single-page app: Yes
   - Set up automatic builds: No

4. **Deploy:**
   ```bash
   firebase deploy --only hosting
   ```

## After Deployment

Your app will be available at:
- `https://surprise-birthday.web.app`
- `https://surprise-birthday.firebaseapp.com`

## Build is Ready!

✅ Your production build is in the `dist/` folder and ready to deploy!

