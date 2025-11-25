# Fix Admin Permissions - Step by Step

## The Problem
You're getting "Missing or insufficient permissions" because Firestore rules don't recognize you as admin.

## Quick Fix (Choose One)

### Option 1: Add Your UID to Firestore Rules (Easiest)

1. **Get Your User UID:**
   - Go to: https://console.firebase.google.com/project/surprise-birthday/authentication/users
   - Find your user account
   - Copy the UID (long string of characters)

2. **Update firestore.rules:**
   - Open `firestore.rules`
   - Find: `request.auth.uid == 'YOUR_ADMIN_UID_HERE'`
   - Replace `YOUR_ADMIN_UID_HERE` with your actual UID
   - Save the file

3. **Deploy Rules:**
   - **Via Console** (Easiest):
     - Go to: https://console.firebase.google.com/project/surprise-birthday/firestore/rules
     - Copy updated rules from `firestore.rules`
     - Paste and click "Publish"
   
   - **Via CLI** (if authenticated):
     ```bash
     firebase deploy --only firestore:rules
     ```

4. **Refresh the app** and try again!

### Option 2: Set Custom Claim (Recommended for Production)

1. **Get Service Account Key:**
   - Go to: https://console.firebase.google.com/project/surprise-birthday/settings/serviceaccounts
   - Click "Generate new private key"
   - Save as `scripts/serviceAccountKey.json`

2. **Get Your User UID:**
   - Go to: https://console.firebase.google.com/project/surprise-birthday/authentication/users
   - Copy your UID

3. **Update Script:**
   - Open `scripts/setAdminClaim.js`
   - Replace `YOUR_USER_UID_HERE` with your actual UID

4. **Run Script:**
   ```bash
   npm run setup:admin
   ```

5. **Log out and log back in** to the admin panel

### Option 3: Use Environment Variable (Quick Test)

1. **Get Your User UID** (same as above)

2. **Add to .env:**
   ```env
   VITE_ADMIN_UID=your_actual_uid_here
   ```

3. **Update firestore.rules** to include your UID (see Option 1)

4. **Restart dev server:**
   ```bash
   npm run dev
   ```

## After Fixing

1. **Log out** from admin panel (if logged in)
2. **Log back in**
3. **Try enabling wishes** - it should work now!

## Verify It's Working

After fixing, you should be able to:
- ✅ Enable/disable wishes toggle
- ✅ Edit greeting content
- ✅ Upload files
- ✅ See visitor logs
- ✅ Manage wishes

---

**Recommended:** Use Option 1 (add UID to rules) - it's the quickest fix!

