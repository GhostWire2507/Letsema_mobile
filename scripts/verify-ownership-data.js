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

  if (!serviceAccountPath) {
    throw new Error('Firebase service account JSON was not found.');
  }

  const admin = require('firebase-admin');
  const adminApp = require('firebase-admin/app');
  const adminFirestore = require('firebase-admin/firestore');
  const serviceAccount = require(path.resolve(serviceAccountPath));

  if (!adminApp.getApps().length) {
    adminApp.initializeApp({ credential: admin.cert(serviceAccount) });
  }

  const db = adminFirestore.getFirestore(adminApp.getApps()[0]);
  const failures = [];

  const getAll = async (collectionName) => {
    const snapshot = await db.collection(collectionName).get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  };

  const [users, kitchens, meals, specials, orders, tracking, favorites] = await Promise.all([
    getAll('users'),
    getAll('kitchens'),
    getAll('meals'),
    getAll('dailySpecials'),
    getAll('orders'),
    getAll('deliveryTracking'),
    getAll('favorites'),
  ]);

  const userIds = new Set(users.map((item) => item.id));
  const kitchenIds = new Set(kitchens.map((item) => item.id));
  const mealIds = new Set(meals.map((item) => item.id));
  const orderById = new Map(orders.map((item) => [item.id, item]));

  for (const kitchen of kitchens) {
    if (!kitchen.ownerId) failures.push(`kitchens/${kitchen.id} missing ownerId`);
    if (!kitchen.kitchenPartnerId) failures.push(`kitchens/${kitchen.id} missing kitchenPartnerId`);
    if (kitchen.ownerId && !userIds.has(kitchen.ownerId)) failures.push(`kitchens/${kitchen.id} ownerId does not reference a user`);
  }

  for (const meal of meals) {
    if (!meal.kitchenPartnerId) failures.push(`meals/${meal.id} missing kitchenPartnerId`);
    if (!meal.kitchenId) failures.push(`meals/${meal.id} missing kitchenId`);
    if (meal.kitchenId && !kitchenIds.has(meal.kitchenId)) failures.push(`meals/${meal.id} kitchenId does not reference a kitchen`);
  }

  for (const special of specials) {
    if (!special.kitchenPartnerId) failures.push(`dailySpecials/${special.id} missing kitchenPartnerId`);
    if (!special.mealId) failures.push(`dailySpecials/${special.id} missing mealId`);
    if (special.mealId && !mealIds.has(special.mealId)) failures.push(`dailySpecials/${special.id} mealId does not reference a meal`);
  }

  for (const order of orders) {
    if (!order.userId) failures.push(`orders/${order.id} missing userId`);
    if (!order.vendorId) failures.push(`orders/${order.id} missing vendorId`);
    if (order.userId && !userIds.has(order.userId)) failures.push(`orders/${order.id} userId does not reference a user`);
    if (order.vendorId && !userIds.has(order.vendorId)) failures.push(`orders/${order.id} vendorId does not reference a user`);
  }

  for (const track of tracking) {
    const order = orderById.get(track.orderId || track.id);
    if (!track.userId) failures.push(`deliveryTracking/${track.id} missing userId`);
    if (!track.vendorId) failures.push(`deliveryTracking/${track.id} missing vendorId`);
    if (order && track.userId !== order.userId) failures.push(`deliveryTracking/${track.id} userId mismatch`);
    if (order && track.vendorId !== order.vendorId) failures.push(`deliveryTracking/${track.id} vendorId mismatch`);
  }

  for (const favorite of favorites) {
    const expectedId = `${favorite.userId}_${favorite.mealId}`;
    if (favorite.id !== expectedId) failures.push(`favorites/${favorite.id} should be ${expectedId}`);
    if (!userIds.has(favorite.userId)) failures.push(`favorites/${favorite.id} userId does not reference a user`);
    if (!mealIds.has(favorite.mealId)) failures.push(`favorites/${favorite.id} mealId does not reference a meal`);
  }

  const [customerOrders, sellerOrders, driverOrders] = await Promise.all([
    db.collection('orders').where('userId', '==', 'customer-20').get(),
    db.collection('orders').where('vendorId', '==', 'seller-1').get(),
    db.collection('orders').where('driverId', '==', 'driver-11').get(),
  ]);

  const summary = {
    users: users.length,
    kitchens: kitchens.length,
    meals: meals.length,
    dailySpecials: specials.length,
    orders: orders.length,
    deliveryTracking: tracking.length,
    favorites: favorites.length,
    sampleCustomerOrders: customerOrders.size,
    sampleSellerOrders: sellerOrders.size,
    sampleDriverOrders: driverOrders.size,
    failures: failures.length,
  };

  console.log(JSON.stringify(summary, null, 2));

  if (failures.length) {
    console.error('\nOwnership verification failures:');
    for (const failure of failures) console.error(`- ${failure}`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('Ownership verification failed:', error);
  process.exit(1);
});
