/**
 * Script to set admin custom claim on a Firebase user
 * 
 * Usage:
 * 1. Get Service Account Key from Firebase Console > Project Settings > Service Accounts
 * 2. Save it as serviceAccountKey.json in this directory
 * 3. Update USER_UID below with your user's UID
 * 4. Run: node scripts/setAdminClaim.js
 * 
 * IMPORTANT: Never commit serviceAccountKey.json to git!
 */

import admin from 'firebase-admin';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Update these values
const USER_UID = 'YOUR_USER_UID_HERE'; // Get from Firebase Console > Authentication > Users
const SERVICE_ACCOUNT_PATH = join(__dirname, 'serviceAccountKey.json');

// Check if service account file exists
if (!existsSync(SERVICE_ACCOUNT_PATH)) {
  console.error('❌ Service account key not found!');
  console.log('\nTo get your service account key:');
  console.log('1. Go to Firebase Console > Project Settings > Service Accounts');
  console.log('2. Click "Generate new private key"');
  console.log('3. Save the JSON file as "serviceAccountKey.json" in the scripts/ directory');
  console.log('4. Update USER_UID in this script');
  process.exit(1);
}

// Check if UID is set
if (USER_UID === 'YOUR_USER_UID_HERE') {
  console.error('❌ Please update USER_UID in this script!');
  console.log('\nTo get your User UID:');
  console.log('1. Go to Firebase Console > Authentication > Users');
  console.log('2. Copy the UID of the user you want to make admin');
  console.log('3. Update USER_UID in this script');
  process.exit(1);
}

// Initialize Firebase Admin
try {
  const serviceAccount = JSON.parse(readFileSync(SERVICE_ACCOUNT_PATH, 'utf8'));
  
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });

  console.log('✅ Firebase Admin initialized');
  console.log(`Setting admin claim for user: ${USER_UID}...`);

  // Set custom claim
  admin.auth().setCustomUserClaims(USER_UID, { admin: true })
    .then(() => {
      console.log('✅ Admin claim set successfully!');
      console.log('\nThe user can now access the admin panel.');
      console.log('Note: User may need to log out and log back in for changes to take effect.');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Error setting admin claim:', error.message);
      if (error.code === 'auth/user-not-found') {
        console.log('\nThe user UID does not exist. Please check:');
        console.log('1. User is created in Firebase Authentication');
        console.log('2. UID is correct');
      }
      process.exit(1);
    });
} catch (error) {
  console.error('❌ Error initializing Firebase Admin:', error.message);
  console.log('\nMake sure:');
  console.log('1. serviceAccountKey.json is valid JSON');
  console.log('2. The file is in the scripts/ directory');
  process.exit(1);
}
