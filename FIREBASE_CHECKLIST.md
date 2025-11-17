# Firebase Setup Checklist

Use this checklist to ensure you've completed all Firebase setup steps.

## ✅ Project Creation
- [ ] Created Firebase project at https://console.firebase.google.com/
- [ ] Project name: _______________________
- [ ] Project ID: _______________________

## ✅ Services Enabled
- [ ] **Authentication** enabled
  - [ ] Email/Password provider enabled
- [ ] **Firestore Database** created
  - [ ] Location selected: _______________________
- [ ] **Storage** enabled
  - [ ] Location selected: _______________________

## ✅ Web App Registered
- [ ] Web app registered in Firebase Console
- [ ] Firebase config copied
- [ ] `.env` file created with all config values:
  - [ ] `VITE_FIREBASE_API_KEY`
  - [ ] `VITE_FIREBASE_AUTH_DOMAIN`
  - [ ] `VITE_FIREBASE_PROJECT_ID`
  - [ ] `VITE_FIREBASE_STORAGE_BUCKET`
  - [ ] `VITE_FIREBASE_MESSAGING_SENDER_ID`
  - [ ] `VITE_FIREBASE_APP_ID`

## ✅ Security Rules Deployed
- [ ] **Firestore Rules** updated and published
  - [ ] Rules copied from `firestore.rules`
  - [ ] Rules published successfully
- [ ] **Storage Rules** updated and published
  - [ ] Rules copied from `storage.rules`
  - [ ] Rules published successfully

## ✅ Admin User Created
- [ ] Admin user created in Authentication
- [ ] User UID: _______________________
- [ ] Admin permissions set (choose one):
  - [ ] Custom claim `admin: true` set (via script or Cloud Functions)
  - [ ] `VITE_ADMIN_UID` added to `.env`
  - [ ] `VITE_ADMIN_TOKEN` added to `.env` (dev only)

## ✅ Initial Data Seeded
- [ ] `greeting/main` document created in Firestore
- [ ] Data structure matches `seed-data.json`
- [ ] `targetTimestamp` updated to actual target date
- [ ] `midnightStartDate` and `midnightEndDate` configured

## ✅ Testing
- [ ] App runs locally: `npm run dev`
- [ ] Public view loads: http://localhost:5173
- [ ] Admin panel accessible: http://localhost:5173/admin
- [ ] Can log in as admin
- [ ] Can upload files (test with an image)
- [ ] Files appear in Firebase Storage
- [ ] Changes save to Firestore

## ✅ Media Files (Optional - can do later)
- [ ] Background music tracks uploaded
- [ ] Midnight sound uploaded
- [ ] Images uploaded
- [ ] Video uploaded (optional)
- [ ] Audio URLs updated in Firestore

## Notes

- **Service Account Key**: If using setup scripts, service account key saved securely (NOT in git)
- **Environment Variables**: `.env` file is in `.gitignore` (not committed)
- **Security**: Rules allow public read, admin-only write

---

**Next Steps After Setup:**
1. Customize messages in admin panel
2. Upload and configure media files
3. Set midnight sound schedule
4. Test on different devices
5. Deploy to production

