/**
 * Script to seed Firestore with initial greeting data
 * 
 * Usage:
 * 1. Get Service Account Key from Firebase Console > Project Settings > Service Accounts
 * 2. Save it as serviceAccountKey.json in this directory
 * 3. Run: node scripts/seedFirestore.js
 * 
 * IMPORTANT: Never commit serviceAccountKey.json to git!
 */

import admin from 'firebase-admin';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const SERVICE_ACCOUNT_PATH = join(__dirname, 'serviceAccountKey.json');
const SEED_DATA_PATH = join(__dirname, '..', 'seed-data.json');

// Check if service account file exists
if (!existsSync(SERVICE_ACCOUNT_PATH)) {
  console.error('❌ Service account key not found!');
  console.log('\nTo get your service account key:');
  console.log('1. Go to Firebase Console > Project Settings > Service Accounts');
  console.log('2. Click "Generate new private key"');
  console.log('3. Save the JSON file as "serviceAccountKey.json" in the scripts/ directory');
  process.exit(1);
}

// Check if seed data exists
if (!existsSync(SEED_DATA_PATH)) {
  console.error('❌ seed-data.json not found!');
  process.exit(1);
}

// Initialize Firebase Admin
try {
  const serviceAccount = JSON.parse(readFileSync(SERVICE_ACCOUNT_PATH, 'utf8'));
  const seedData = JSON.parse(readFileSync(SEED_DATA_PATH, 'utf8'));
  
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });

  console.log('✅ Firebase Admin initialized');
  console.log('Seeding Firestore with initial data...');

  const db = admin.firestore();

  // Convert seed data to Firestore format
  const firestoreData = {
    ...seedData,
    // Convert Timestamp objects
    backgroundMusic: seedData.backgroundMusic.map(track => ({
      ...track,
      uploadedAt: admin.firestore.Timestamp.fromMillis(
        new Date(track.uploadedAt._seconds * 1000).getTime()
      ),
    })),
    midnightSound: seedData.midnightSound ? {
      ...seedData.midnightSound,
      uploadedAt: admin.firestore.Timestamp.fromMillis(
        new Date(seedData.midnightSound.uploadedAt._seconds * 1000).getTime()
      ),
    } : null,
    updatedAt: admin.firestore.Timestamp.fromMillis(
      new Date(seedData.updatedAt._seconds * 1000).getTime()
    ),
  };

  // Write to Firestore
  db.collection('greeting').doc('main').set(firestoreData)
    .then(() => {
      console.log('✅ Successfully seeded Firestore!');
      console.log('\nDocument created: greeting/main');
      console.log('\nNext steps:');
      console.log('1. Update targetTimestamp to your actual target date');
      console.log('2. Upload media files through the admin panel');
      console.log('3. Update audio URLs after uploading files');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Error seeding Firestore:', error.message);
      process.exit(1);
    });
} catch (error) {
  console.error('❌ Error:', error.message);
  if (error.message.includes('Cannot find module') || error.message.includes('Unexpected token')) {
    console.log('\nMake sure:');
    console.log('1. serviceAccountKey.json is valid JSON');
    console.log('2. seed-data.json is valid JSON');
    console.log('3. Both files are in the correct locations');
  }
  process.exit(1);
}
