#!/usr/bin/env node

/**
 * Creates Firebase Auth users for all emails found in data/firebase-seed.json.
 *
 * Usage:
 *   node scripts/create-auth-users-from-seed.js
 *
 * Requirements:
 * - firebase-admin credentials available (same logic as reset-passwords-from-seed.js)
 */

const fs = require('fs');
const path = require('path');

const DEFAULT_PASSWORD = process.env.SEED_PASSWORD || '123456';

async function main() {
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

  const adminPath = require.resolve('firebase-admin');
  const admin = require(adminPath);
  const adminApp = require('firebase-admin/app');
  const adminAuth = require('firebase-admin/auth');

  const serviceAccount = require(path.resolve(serviceAccountPath));

  if (!adminApp.getApps().length) {
    adminApp.initializeApp({
      credential: admin.cert(serviceAccount),
    });
  }

  const initializedApps = adminApp.getApps();
  const appInstance = initializedApps[0];
  const auth = adminAuth.getAuth(appInstance);

  const seedFile = process.env.SEED_FILE || 'firebase-seed.json';
  const seedPath = path.join(process.cwd(), 'data', seedFile);
  if (!fs.existsSync(seedPath)) {
    console.error(`Error: Seed file not found at: ${seedPath}`);
    process.exit(1);
  }

  const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));

  // Collect candidate users from seed.
  // We only need email + optional display name.
  const userCollections = ['users', 'kitchens', 'drivers'];

  const emails = new Map(); // email -> { displayName }

  const addFromEntry = (entry) => {
    if (!entry) return;
    const email = typeof entry.email === 'string' ? entry.email.trim().toLowerCase() : null;
    if (!email) return;

    const displayName =
      typeof entry.name === 'string' && entry.name.trim().length ? entry.name.trim() : undefined;

    if (!emails.has(email)) {
      emails.set(email, { displayName });
    }
  };

  for (const key of userCollections) {
    const arr = seed[key];
    if (!Array.isArray(arr)) continue;
    for (const entry of arr) addFromEntry(entry);
  }

  // Also handle top-level users array if present.
  if (Array.isArray(seed.users)) {
    for (const u of seed.users) addFromEntry(u);
  }

  const emailList = Array.from(emails.keys());
  if (!emailList.length) {
    console.error('No emails found in seed file. Aborting.');
    process.exit(1);
  }

  console.log(`Found ${emailList.length} unique emails in seed.`);
  console.log(`Ensuring users exist in Firebase Auth. Default password: ${DEFAULT_PASSWORD}`);

  let created = 0;
  let alreadyExisted = 0;
  let failed = 0;

  // Firebase Admin supports batching by catching errors per user.
  for (let i = 0; i < emailList.length; i++) {
    const email = emailList[i];
    try {
      // If user exists, ok.
      await auth.getUserByEmail(email);
      alreadyExisted++;
      process.stdout.write(`\r[${i + 1}/${emailList.length}] EXISTS: ${email}          `);
      continue;
    } catch (err) {
      // If not found, create. Otherwise rethrow.
      const code = err?.errorInfo?.code;
      const notFound =
        code === 'auth/user-not-found' ||
        err?.message?.includes?.('User not found') ||
        err?.message?.includes?.('no user record');

      if (!notFound) {
        failed++;
        process.stdout.write(`\r[${i + 1}/${emailList.length}] FAIL: ${email} (${code || err?.message})        `);
        continue;
      }
    }

    // Create user
    try {
      const { displayName } = emails.get(email) || {};
      await auth.createUser({
        email,
        password: DEFAULT_PASSWORD,
        displayName,
        emailVerified: false,
      });
      created++;
      process.stdout.write(`\r[${i + 1}/${emailList.length}] CREATED: ${email}          `);
    } catch (err) {
      failed++;
      const msg = err?.errorInfo?.code ? `${err.errorInfo.code}` : err?.message;
      process.stdout.write(`\r[${i + 1}/${emailList.length}] FAIL: ${email} (${msg})        `);
    }
  }

  console.log('\nDone.');
  console.log({ created, alreadyExisted, failed });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

