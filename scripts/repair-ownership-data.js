#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

async function main() {
  const envPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const localPath = path.join(process.cwd(), 'service-account.json');
  const knownAdminKeyPath = path.join(
    process.cwd(),
    'letsema-90d16-firebase-adminsdk-fbsvc-95fe49abc8.json'
  );
  const serviceAccountPath =
    envPath ||
    (fs.existsSync(localPath) ? localPath : null) ||
    (fs.existsSync(knownAdminKeyPath) ? knownAdminKeyPath : null);

  if (!serviceAccountPath) throw new Error('Firebase service account JSON was not found.');

  const admin = require('firebase-admin');
  const adminApp = require('firebase-admin/app');
  const adminFirestore = require('firebase-admin/firestore');
  const serviceAccount = require(path.resolve(serviceAccountPath));

  if (!adminApp.getApps().length) {
    adminApp.initializeApp({ credential: admin.cert(serviceAccount) });
  }

  const db = adminFirestore.getFirestore(adminApp.getApps()[0]);
  let repairedFavorites = 0;
  let repairedTracking = 0;
  let deletedStaleDocs = 0;

  const batch = db.batch();

  const favorites = await db.collection('favorites').get();
  for (const doc of favorites.docs) {
    const data = doc.data();
    const canonicalId = `${data.userId}_${data.mealId}`;
    if (!data.userId || !data.mealId || doc.id === canonicalId) continue;

    batch.set(db.collection('favorites').doc(canonicalId), { ...data, id: canonicalId }, { merge: true });
    batch.delete(doc.ref);
    repairedFavorites++;
    deletedStaleDocs++;
  }

  const tracking = await db.collection('deliveryTracking').get();
  for (const doc of tracking.docs) {
    const data = doc.data();
    const orderId = data.orderId || doc.id;
    const orderSnapshot = await db.collection('orders').doc(orderId).get();
    if (!orderSnapshot.exists) continue;

    const order = orderSnapshot.data();
    const canonical = {
      ...data,
      orderId,
      userId: data.userId || order.userId || '',
      vendorId: data.vendorId || order.vendorId || order.kitchenId || order.kitchenPartnerId || '',
      driverId: data.driverId || order.driverId || '',
      status: data.status || order.status || 'pending',
    };

    const canonicalRef = db.collection('deliveryTracking').doc(orderId);
    batch.set(canonicalRef, canonical, { merge: true });
    if (doc.id !== orderId) {
      batch.delete(doc.ref);
      deletedStaleDocs++;
    }
    repairedTracking++;
  }

  await batch.commit();

  console.log(JSON.stringify({ repairedFavorites, repairedTracking, deletedStaleDocs }, null, 2));
}

main().catch((error) => {
  console.error('Ownership repair failed:', error);
  process.exit(1);
});
