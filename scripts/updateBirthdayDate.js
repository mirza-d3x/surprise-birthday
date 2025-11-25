/**
 * Script to update birthday date in Firestore
 * Updates targetTimestamp, midnightStartDate, and midnightEndDate
 */

import admin from 'firebase-admin';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { DateTime } from 'luxon';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const SERVICE_ACCOUNT_PATH = join(__dirname, 'serviceAccountKey.json');

// Birthday date: November 21, 2025
const BIRTHDAY_YEAR = 2025;
const BIRTHDAY_MONTH = 11; // November
const BIRTHDAY_DAY = 21;
const TIMEZONE = 'Asia/Kolkata';

// Check if service account file exists
if (!existsSync(SERVICE_ACCOUNT_PATH)) {
  console.error('❌ Service account key not found!');
  console.log('\nTo get your service account key:');
  console.log('1. Go to Firebase Console > Project Settings > Service Accounts');
  console.log('2. Click "Generate new private key"');
  console.log('3. Save the JSON file as "serviceAccountKey.json" in the scripts/ directory');
  process.exit(1);
}

try {
  const serviceAccount = JSON.parse(readFileSync(SERVICE_ACCOUNT_PATH, 'utf8'));
  
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });

  console.log('✅ Firebase Admin initialized');

  // Calculate timestamps
  const targetDate = DateTime.fromObject(
    { year: BIRTHDAY_YEAR, month: BIRTHDAY_MONTH, day: BIRTHDAY_DAY, hour: 0, minute: 0, second: 0 },
    { zone: TIMEZONE }
  );
  const targetTimestamp = targetDate.toMillis();
  
  // Start date: today at midnight
  const startDate = DateTime.now().setZone(TIMEZONE).startOf('day').toMillis();
  
  // End date: target date (inclusive)
  const endDate = targetTimestamp;

  console.log(`\n📅 Setting up birthday date: November ${BIRTHDAY_DAY}, ${BIRTHDAY_YEAR}`);
  console.log(`Timezone: ${TIMEZONE}`);
  console.log(`Target Timestamp: ${targetTimestamp}`);
  console.log(`Start Date: ${startDate}`);
  console.log(`End Date: ${endDate}`);

  const db = admin.firestore();
  const docRef = db.collection('greeting').doc('main');

  // Update the document
  await docRef.update({
    targetTimestamp: targetTimestamp,
    targetTimezone: TIMEZONE,
    midnightStartDate: startDate,
    midnightEndDate: endDate,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  console.log('\n✅ Successfully updated birthday date!');
  console.log('\nUpdated fields:');
  console.log(`- targetTimestamp: ${targetTimestamp}`);
  console.log(`- targetTimezone: ${TIMEZONE}`);
  console.log(`- midnightStartDate: ${startDate}`);
  console.log(`- midnightEndDate: ${endDate}`);
  console.log(`\n🎉 Your birthday greeting is now set for November ${BIRTHDAY_DAY}, ${BIRTHDAY_YEAR}!`);
  
  process.exit(0);
} catch (error) {
  console.error('❌ Error:', error.message);
  if (error.code === 'not-found') {
    console.log('\nThe greeting/main document does not exist.');
    console.log('Please run: npm run setup:seed first');
  }
  process.exit(1);
}

