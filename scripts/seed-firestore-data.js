#!/usr/bin/env node

/**
 * Updates Firestore database with data from data/firebase-seed.json using merge.
 *
 * Usage:
 *   node scripts/seed-firestore-data.js
 *
 * Requirements:
 * - A Firebase Admin service account JSON file.
 * - Place the file as 'service-account.json' in the project root.
 */

const fs = require('fs');
const path = require('path');
const { Timestamp } = require('firebase-admin/firestore');

async function main() {
  // --- Firebase Admin SDK Initialization (reused from other scripts) ---
  const envPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const localPath = path.join(process.cwd(), 'service-account.json');
  const googleServicesJsonPath = path.join(process.cwd(), 'google-services.json');

  const serviceAccountPath =
    envPath ||
    (fs.existsSync(localPath) ? localPath : null) ||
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
  const adminFirestore = require('firebase-admin/firestore');

  const serviceAccount = require(path.resolve(serviceAccountPath));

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

  const db = adminFirestore.getFirestore(initializedApps[0]);
  // --- End Firebase Admin SDK Initialization ---

  const seedFile = process.env.SEED_FILE || 'firebase-seed.json';
  const seedPath = path.join(process.cwd(), 'data', seedFile);
  if (!fs.existsSync(seedPath)) {
    console.error(`Error: Seed file not found at: ${seedPath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(seedPath, 'utf8');
  const seedData = JSON.parse(raw);
  const mealsById = new Map((seedData.meals || []).map((meal) => [meal.id || meal._id, meal]));
  const ordersById = new Map((seedData.orders || []).map((order) => [order.id || order._id || order.orderId, order]));
  const usersById = new Map((seedData.users || []).map((u) => [u.id || u._id, u]));
  const kitchensById = new Map((seedData.kitchens || []).map((k) => [k.id || k.ownerId || k.kitchenPartnerId, k]));

  function normalizeSeedDocument(collectionName, docData) {
    const data = { ...docData };

    if (collectionName === 'kitchens') {
      data.ownerId = data.ownerId || data.kitchenPartnerId || data.vendorId || data.id || data._id;
      data.kitchenPartnerId = data.kitchenPartnerId || data.ownerId;
    }

    if (collectionName === 'meals') {
      data.kitchenPartnerId = data.kitchenPartnerId || data.kitchenId || data.vendorId;
      data.kitchenId = data.kitchenId || data.kitchenPartnerId;
      data.vendorId = data.vendorId || data.kitchenPartnerId;
    }

    if (collectionName === 'dailySpecials') {
      const mealId = typeof data.meal === 'string' ? data.meal : data.mealId;
      const meal = mealsById.get(mealId);
      data.mealId = mealId;
      data.kitchenPartnerId = data.kitchenPartnerId || data.kitchenId || meal?.kitchenPartnerId || meal?.kitchenId || meal?.vendorId;
      data.kitchenId = data.kitchenId || data.kitchenPartnerId;
    }

    if (collectionName === 'orders') {
      const user = usersById.get(data.userId);
      const kitchen = kitchensById.get(data.vendorId || data.kitchenId);
      
      data.orderId = data.orderId || data.id || data._id;
      data.vendorId = data.vendorId || data.kitchenId || data.kitchenPartnerId;
      data.kitchenId = data.kitchenId || data.vendorId;
      data.kitchenPartnerId = data.kitchenPartnerId || data.vendorId;
      
      // Ensure compliance with TODO2.md Order Model
      data.customerName = data.customerName || user?.name || 'Valued Customer';
      data.customerEmail = data.customerEmail || user?.email || '';
      data.customerPhone = data.customerPhone || user?.phone || '';

      data.kitchenName = data.kitchenName || kitchen?.name || kitchen?.kitchenName || 'Letsema Kitchen';
      data.status = mapToTODO2Status(data.status);
      data.paymentStatus = data.paymentStatus || 'paid';
    }

    if (collectionName === 'deliveryTracking') {
      const orderId = data.orderId || data.id || data._id;
      const order = ordersById.get(orderId);
      data.orderId = orderId;
      data.userId = data.userId || order?.userId || '';
      data.vendorId = data.vendorId || order?.vendorId || order?.kitchenId || order?.kitchenPartnerId || '';
      data.driverId = data.driverId || order?.driverId || '';

      // Normalize step labels to TODO2 recommended workflow
      if (Array.isArray(data.steps)) {
        data.steps = data.steps.map(step => {
          const label = step.label;
          if (label === 'Order Received' || label === 'Pending') return { ...step, label: 'Pending' };
          if (label === 'Accepted') return { ...step, label: 'Accepted' };
          if (label === 'Ready For Pickup') return { ...step, label: 'Ready for Pickup' };
          if (label === 'Picked Up') return { ...step, label: 'Picked Up' };
          if (label === 'On The Way') return { ...step, label: 'Out for Delivery' };
          return step;
        });
        // Filter out duplicate normalized labels if necessary
      }
    }

    if (collectionName === 'favorites') {
      data.id = `${data.userId}_${data.mealId}`;
    }

    return data;
  }

  function mapToTODO2Status(status) {
    const map = {
      'Pending': 'pending',
      'Accepted': 'accepted',
      'Preparing': 'preparing',
      'Ready for Pickup': 'ready_for_pickup',
      'Assigned to Driver': 'assigned_to_driver',
      'Driver Accepted': 'driver_accepted',
      'Out for Delivery': 'out_for_delivery',
      'Delivered': 'delivered',
      'Confirmed by Customer': 'confirmed_by_customer',
      'Completed': 'completed',
      'Cancelled': 'cancelled',
      'in_transit': 'out_for_delivery',
      'on_the_way': 'out_for_delivery',
      'picked_up': 'out_for_delivery',
      'pending': 'pending',
      'accepted': 'accepted',
      'preparing': 'preparing',
      'ready_for_pickup': 'ready_for_pickup',
      'assigned_to_driver': 'assigned_to_driver',
      'driver_accepted': 'driver_accepted',
      'out_for_delivery': 'out_for_delivery',
      'delivered': 'delivered',
      'confirmed_by_customer': 'confirmed_by_customer',
      'completed': 'completed',
      'cancelled': 'cancelled'
    };
    return map[status] || status;
  }

  function convertTimestamps(value) {
    if (Array.isArray(value)) return value.map(convertTimestamps);
    if (!value || typeof value !== 'object') return value;

    const converted = {};
    for (const [key, nestedValue] of Object.entries(value)) {
      if (
        ['createdAt', 'updatedAt', 'lastUpdated', 'timestamp'].includes(key) &&
        typeof nestedValue === 'string'
      ) {
        const date = new Date(nestedValue);
        converted[key] = Number.isNaN(date.getTime()) ? nestedValue : Timestamp.fromDate(date);
      } else {
        converted[key] = convertTimestamps(nestedValue);
      }
    }
    return converted;
  }

  let totalDocs = 0;
  let docsWritten = 0;
  let docsSkipped = 0;
  let docsFailed = 0;
  let batch = db.batch();
  let batchOps = 0;

  async function commitBatch() {
    if (!batchOps) return;
    await batch.commit();
    batch = db.batch();
    batchOps = 0;
  }

  console.log('Starting Firestore data update (merging changes)...');

  for (const collectionName in seedData) {
    if (Object.hasOwnProperty.call(seedData, collectionName)) {
      const documents = seedData[collectionName];

      if (!Array.isArray(documents)) {
        console.warn(`Skipping "${collectionName}": Not an array.`, documents);
        continue;
      }

      console.log(`\nUpdating collection: "${collectionName}" (${documents.length} items)`);

      for (const rawDocData of documents) {
        totalDocs++;
        const docData = normalizeSeedDocument(collectionName, rawDocData);
        const docId = docData.id || docData._id; // Prioritize 'id', then '_id'

        if (!docId) {
          console.warn(`  Skipping document in "${collectionName}": No 'id' or '_id' field found.`, docData);
          docsSkipped++;
          continue;
        }

        try {
          const dataToSet = convertTimestamps(docData);
          const ref = db.collection(collectionName).doc(docId);
          batch.set(ref, dataToSet, { merge: true });
          batchOps++;
          docsWritten++;

          if (batchOps >= 450) {
            await commitBatch();
            console.log(`  Wrote ${docsWritten}/${totalDocs} documents so far...`);
          }
        } catch (error) {
          docsFailed++;
          console.error(`\n  Error updating document ${collectionName}/${docId}:`, error.message);
        }
      }
    }
  }

  await commitBatch();

  console.log('\n\nFirestore update complete.');
  console.log({ totalDocs, docsWritten, docsSkipped, docsFailed });
}

main().catch((e) => {
  console.error('An unexpected error occurred during seeding:', e);
  process.exit(1);
});
