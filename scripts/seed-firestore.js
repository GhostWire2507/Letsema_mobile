#!/usr/bin/env node

/**
 * Seeds the Firestore database with data from data/firebase-seed.json.
 * Wipes current data from targeted collections before populating.
 * 
 * Usage: node scripts/seed-firestore.js
 */

const fs = require('fs');
const path = require('path');
const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

async function main() {
  // Logic to find service account (matching reset-passwords-from-seed.js)
  const localPath = path.join(process.cwd(), 'service-account.json');
  const knownAdminKeyPath = path.join(
    process.cwd(),
    'letsema-90d16-firebase-adminsdk-fbsvc-95fe49abc8.json'
  );
  
  const serviceAccountPath = fs.existsSync(localPath) ? localPath : 
                           (fs.existsSync(knownAdminKeyPath) ? knownAdminKeyPath : null);

  if (!serviceAccountPath) {
    console.error('Error: Firebase Service Account key not found.');
    console.error('Please place your service account JSON file at project root as service-account.json.');
    process.exit(1);
  }

  const serviceAccount = require(path.resolve(serviceAccountPath));

  if (!getApps().length) {
    initializeApp({
      credential: cert(serviceAccount),
    });
  }

  const db = getFirestore();
  const seedPath = path.join(process.cwd(), 'data', 'firebase-seed.json');
  
  if (!fs.existsSync(seedPath)) {
    console.error(`Error: Seed file not found at ${seedPath}`);
    process.exit(1);
  }

  const seedData = JSON.parse(fs.readFileSync(seedPath, 'utf8'));

  // Define collections to be wiped completely for a clean reset
  const ALL_COLLECTIONS = [
    'users', 'kitchens', 'drivers', 'meals', 'mealReviews', 'orders', 
    'dailySpecials', 'notifications', 'ratings', 'rewards', 
    'favorites', 'deliveryTracking', 'stats', 'auditLogs', 'reviews', 'transactions'
  ];

  console.log('--- Letsema Firestore Seeder ---');
  console.log(`Target collections: ${ALL_COLLECTIONS.join(', ')}`);

  for (const collectionName of ALL_COLLECTIONS) {
    process.stdout.write(`Processing ${collectionName}... `);
    
    // 1. Delete all current documents in the collection
    const snapshot = await db.collection(collectionName).get();
    if (!snapshot.empty) {
      const batchSize = 400; 
      let docs = snapshot.docs;
      for (let i = 0; i < docs.length; i += batchSize) {
        const batch = db.batch();
        docs.slice(i, i + batchSize).forEach(doc => batch.delete(doc.ref));
        await batch.commit();
      }
      process.stdout.write(`Deleted ${snapshot.size} docs. `);
    }

    // 2. Populate with data if present in seed file
    const dataArray = seedData[collectionName];
    if (Array.isArray(dataArray) && dataArray.length > 0) {
      const batch = db.batch();
      dataArray.forEach((item) => {
        const docId = item.id || item._id || item.uid;
        if (!docId) return;
        batch.set(db.collection(collectionName).doc(docId), item);
      });
      await batch.commit();
      process.stdout.write(`Seeded ${dataArray.length} docs.`);
    }
    process.stdout.write('\n');
  }

  console.log('\n✅ Data population complete.');
}

main().catch(err => {
  console.error('\n❌ Seeding failed:', err);
  process.exit(1);
});