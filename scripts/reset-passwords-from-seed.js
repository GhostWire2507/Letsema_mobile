#!/usr/bin/env node

/**
 * Resets ALL Firebase Auth user passwords for the emails present in data/firebase-seed.json
 * to the same password.
 *
 * Usage:
 *   node scripts/reset-passwords-from-seed.js
 *
 * Requirements:
 * - A Firebase Admin service account JSON file.
 * - Place the file as 'service-account.json' in the project root.
 */

const fs = require('fs');
const path = require('path');

async function main() {
  const PASSWORD = process.env.SEED_PASSWORD || '123456';

  // Priority order:
  //   1) GOOGLE_APPLICATION_CREDENTIALS env var
  //   2) service-account.json in project root
  //   3) letshema-90d16-firebase-adminsdk-*.json in project root (common naming for this repo)
  //   4) google-services.json in project root (only if it actually is a service account key)
  const envPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const localPath = path.join(process.cwd(), 'service-account.json');
  const googleServicesJsonPath = path.join(process.cwd(), 'google-services.json');
  const knownAdminKeyPath = path.join(
    process.cwd(),
    'letsema-90d16-firebase-adminsdk-fbsvc-95fe49abc8.json'
  );

  const serviceAccountPath =
    envPath ||
    (fs.existsSync(localPath) ? localPath : null) ||
    (fs.existsSync(knownAdminKeyPath) ? knownAdminKeyPath : null) ||
    (fs.existsSync(googleServicesJsonPath) ? googleServicesJsonPath : null);


  if (!serviceAccountPath) {
    console.error('Error: Firebase Service Account key not found.');
    console.error('Please place your service account JSON file at:');
    console.error(`  ${localPath}`);
    console.error('\nAlternatively, set the GOOGLE_APPLICATION_CREDENTIALS environment variable.');
    process.exit(1);
  }

  // Force Node to load firebase-admin from this project's node_modules.
  // This avoids RN/Expo/bundler edge cases.
  const adminPath = require.resolve('firebase-admin');
  const admin = require(adminPath);
  const adminApp = require('firebase-admin/app');
  const adminAuth = require('firebase-admin/auth');

  // firebase-admin v14 exposes `admin.cert(serviceAccount)`.
  const serviceAccount = require(path.resolve(serviceAccountPath));

  if (!admin?.cert || typeof admin.cert !== 'function') {
    console.error('Error: `firebase-admin` SDK not properly loaded (missing admin.cert()).');
    console.error('Resolved firebase-admin from:');
    console.error(`  ${adminPath}`);
    process.exit(1);
  }

  // Initialize using firebase-admin/app.
  if (!adminApp.getApps().length) {
    adminApp.initializeApp({
      credential: admin.cert(serviceAccount),
    });
  }

  const initializedApps = adminApp.getApps();
  if (!initializedApps.length) {
    console.error('Error: firebase-admin did not initialize apps.');
    console.error('Decoded service account project_id:', serviceAccount?.project_id);
    process.exit(1);
  }

  // firebase-admin v14 in this setup requires using the auth module with the app instance.
  const appInstance = initializedApps[0];
  const auth = adminAuth.getAuth(appInstance);

  if (!auth || typeof auth.getUserByEmail !== 'function') {
    console.error('Error: auth client not initialized with expected methods.');
    console.error('getUserByEmail type:', typeof auth?.getUserByEmail);
    process.exit(1);
  }






  const seedPath = path.join(process.cwd(), 'data', 'firebase-seed.json');
  if (!fs.existsSync(seedPath)) {
    console.error(`Error: Seed file not found at: ${seedPath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(seedPath, 'utf8');
  const seed = JSON.parse(raw);

  const emails = new Set();
  const maybeAddEmail = (u) => {
    const e = u?.email;
    if (typeof e === 'string' && e.trim().length) {
      emails.add(e.trim().toLowerCase());
    }
  };

  // Seed structure expected: arrays under these keys.
  const userCollections = ['users', 'kitchens', 'drivers'];
  for (const key of userCollections) {
    const arr = seed[key];
    if (!Array.isArray(arr)) continue;
    for (const entry of arr) maybeAddEmail(entry);
  }

  // Common case: top-level users array.
  if (Array.isArray(seed.users)) {
    for (const u of seed.users) maybeAddEmail(u);
  }

  const emailList = Array.from(emails);
  if (!emailList.length) {
    console.error('No emails found in seed file. Aborting.');
    process.exit(1);
  }

  console.log(`Found ${emailList.length} unique emails to reset.`);
  console.log(`Resetting password to: ${PASSWORD}`);

  let success = 0;
  let failed = 0;

  for (let i = 0; i < emailList.length; i++) {
    const email = emailList[i];
    try {
      const userRecord = await auth.getUserByEmail(email);
      await auth.updateUser(userRecord.uid, { password: PASSWORD });



      success++;
      process.stdout.write(`\r[${i + 1}/${emailList.length}] OK: ${email}          `);
    } catch (err) {
      failed++;
      const msg = err?.errorInfo?.code ? `${err.errorInfo.code}` : err?.message;
      process.stdout.write(`\r[${i + 1}/${emailList.length}] FAIL: ${email} (${msg})        `);
    }
  }

  console.log('\nDone.');
  console.log({ success, failed });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

