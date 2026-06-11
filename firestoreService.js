import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

import seedData from './data/firebase-seed.json';
import { db, firebaseInitializationError } from './firebase';
import { OrderStatus, UserRole } from './types';

// Toggle this to true to bypass Firestore and use local JSON data
const USE_LOCAL_DATA = false;

export const collectionNames = {
  users: 'users',
  kitchens: 'kitchens',
  drivers: 'drivers',
  meals: 'meals',
  mealReviews: 'mealReviews',
  orders: 'orders',
  dailySpecials: 'dailySpecials',
  notifications: 'notifications',
  ratings: 'ratings',
  rewards: 'rewards',
  favorites: 'favorites',
  deliveryTracking: 'deliveryTracking',
  stats: 'stats',
  auditLogs: 'auditLogs',
  reviews: 'reviews',
};

const fallbackImage = 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=800';

export function toIsoDate(value) {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  if (typeof value.toDate === 'function') return value.toDate().toISOString();
  return new Date(value).toISOString();
}

export function haversineKm(a, b) {
  if (!a?.latitude || !a?.longitude || !b?.latitude || !b?.longitude) return null;
  const earthRadius = 6371;
  const latDelta = ((b.latitude - a.latitude) * Math.PI) / 180;
  const lonDelta = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const h =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(lonDelta / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function formatDistance(distanceKm) {
  return Number.isFinite(distanceKm) ? `${distanceKm.toFixed(1)} km away` : 'Distance unavailable';
}

export function todayName(date = new Date()) {
  return date.toLocaleDateString(undefined, { weekday: 'long' });
}

const trackingStepLabels = [
  'Pending',
  'Accepted',
  'Preparing',
  'Ready for Pickup',
  'Assigned to Driver',
  'Picked Up',
  'Out for Delivery',
  'Delivered',
  'Confirmed by Customer',
  'Completed',
];

const trackingStepByStatus = {
  [OrderStatus.PENDING]: 0,
  [OrderStatus.ACCEPTED]: 1,
  [OrderStatus.PREPARING]: 2,
  [OrderStatus.READY_FOR_PICKUP]: 3,
  [OrderStatus.ASSIGNED_TO_DRIVER]: 4,
  [OrderStatus.DRIVER_ACCEPTED]: 4,
  [OrderStatus.PICKED_UP]: 5,
  [OrderStatus.IN_TRANSIT]: 6,
  [OrderStatus.OUT_FOR_DELIVERY]: 6,
  [OrderStatus.DELIVERED]: 7,
  [OrderStatus.CONFIRMED_BY_CUSTOMER]: 8,
  [OrderStatus.COMPLETED]: 9,
};

function buildTrackingSteps(status, existingSteps = []) {
  const completedThrough = trackingStepByStatus[status] ?? 0;
  const now = new Date().toISOString();

  return trackingStepLabels.map((label, index) => {
    const existing = existingSteps.find((step) => step.label === label) || {};
    const completed = index <= completedThrough;
    return {
      label,
      completed,
      timestamp: completed ? existing.timestamp || now : null,
    };
  });
}

export function normalizeKitchen(docId, data = {}) {
  const latitude = Number(data.latitude ?? data.location?.latitude ?? data.coordinates?.latitude);
  const longitude = Number(data.longitude ?? data.location?.longitude ?? data.coordinates?.longitude);

  return {
    id: docId || data.id,
    ownerId: data.ownerId || data.kitchenPartnerId || data.vendorId || docId || data.id,
    name: data.name || data.kitchenName || 'Kitchen',
    logo: data.logo || data.avatar || fallbackImage,
    avatar: data.avatar || data.logo || fallbackImage,
    bannerImage: data.bannerImage || data.image || fallbackImage,
    description: data.description || data.bio || '',
    address: data.address || data.location || '',
    city: data.city || '',
    district: data.district || '',
    country: data.country || 'Lesotho',
    latitude: Number.isFinite(latitude) ? latitude : null,
    longitude: Number.isFinite(longitude) ? longitude : null,
    openingHours: data.openingHours || 'Open today',
    rating: Number(data.rating || data.averageRating || 0),
    reviewCount: Number(data.reviewCount || 0),
    orderCount: Number(data.orderCount || 0),
    mealCount: Number(data.mealCount || 0),
    status: data.status || 'active',
    isOpen: data.isOpen ?? data.status === 'active',
    createdAt: toIsoDate(data.createdAt),
  };
}

function kitchenOwnerIds(kitchenIdOrUser) {
  const id = typeof kitchenIdOrUser === 'string' ? kitchenIdOrUser : kitchenIdOrUser?.id || kitchenIdOrUser?.uid;
  const kitchenId = typeof kitchenIdOrUser === 'string' ? kitchenIdOrUser : kitchenIdOrUser?.kitchenId;
  return [...new Set([id, kitchenId].filter(Boolean))];
}

function ownsKitchenRecord(record, ownerIds = []) {
  const ids = new Set(ownerIds);
  return ids.has(record?.id) || ids.has(record?.ownerId) || ids.has(record?.kitchenId) || ids.has(record?.kitchenPartnerId) || ids.has(record?.vendorId);
}

function canAccessOrder(order, user) {
  if (!order || !user?.id) return false;
  if (user.role === UserRole.ADMIN || user.role === 'admin') return true;
  return order.userId === user.id || order.vendorId === user.id || order.kitchenPartnerId === user.id || order.driverId === user.id;
}

function canUpdateOrder(order, user, updates = {}) {
  if (!order || !user?.id) return false;
  if (user.role === UserRole.ADMIN || user.role === 'admin') return true;
  if (order.vendorId === user.id || order.kitchenPartnerId === user.id) return true;
  if (order.driverId === user.id) return true;
  return (
    order.userId === user.id &&
    order.status === OrderStatus.DELIVERED &&
    [OrderStatus.CONFIRMED_BY_CUSTOMER, OrderStatus.COMPLETED].includes(updates.status)
  );
}

export function normalizeMeal(docId, data = {}, kitchens = [], userLocation = null) {
  const kitchenId = data.kitchenId || data.kitchenPartnerId || data.vendorId;
  const kitchen = kitchens.find((item) => item.id === kitchenId);
  const distanceKm = userLocation && kitchen ? haversineKm(userLocation, kitchen) : null;

  return {
    id: docId || data.id,
    kitchenId,
    kitchenPartnerId: kitchenId,
    kitchenName: data.kitchenName || kitchen?.name || data.vendorName || '',
    name: data.name || '',
    description: data.description || '',
    image: data.image || data.images?.[0] || fallbackImage,
    images: data.images || [data.image || fallbackImage],
    price: Number(data.price || 0),
    category: data.category || 'Traditional',
    categories: data.categories || [data.category || 'Traditional'],
    cuisine: data.cuisine || data.category || 'Traditional',
    tags: data.tags || data.attributes || [],
    dietaryTags: data.dietaryTags || [],
    attributes: data.attributes || [],
    ingredients: data.ingredients || [],
    preparationTime: Number(data.preparationTime || data.prepTime || 30),
    rating: Number(data.averageRating ?? data.rating ?? 0),
    averageRating: Number(data.averageRating ?? data.rating ?? 0),
    reviewCount: Number(data.reviewCount || 0),
    orderCount: Number(data.orderCount || 0),
    isVegetarian: Boolean(data.isVegetarian),
    isSpicy: Boolean(data.isSpicy),
    containsDairy: Boolean(data.containsDairy),
    containsNuts: Boolean(data.containsNuts),
    containsChili: Boolean(data.containsChili),
    isPopular: Boolean(data.isPopular) || Number(data.orderCount || 0) > 20,
    isOpen: data.isOpen ?? kitchen?.isOpen ?? true,
    createdAt: toIsoDate(data.createdAt),
    distanceKm,
    distanceLabel: formatDistance(distanceKm),
  };
}

export function normalizeSpecial(docId, data = {}, meals = [], kitchens = []) {
  const mealId = typeof data.meal === 'string' ? data.meal : data.mealId;
  const meal = meals.find((item) => item.id === mealId);
  const kitchenId = data.kitchenId || data.kitchenPartnerId || meal?.kitchenId;
  const kitchen = kitchens.find((item) => item.id === kitchenId);

  return {
    id: docId || data.id,
    title: data.title || meal?.name || 'Daily special',
    description: data.description || meal?.description || '',
    mealId,
    meal,
    kitchenId,
    kitchenPartnerId: data.kitchenPartnerId || kitchenId,
    kitchenName: data.kitchenName || kitchen?.name || meal?.kitchenName || '',
    discount: Number(data.discount || 0),
    dayOfWeek: data.dayOfWeek || todayName(),
    isActive: data.isActive !== false,
    image: data.image || meal?.image || fallbackImage,
    rating: Number(data.rating || meal?.rating || 0),
    createdAt: toIsoDate(data.createdAt),
  };
}

function emptyUnsubscribe() {}

export function subscribeCollection(collectionName, callback, options = {}) {
  if (USE_LOCAL_DATA) {
    const data = seedData[collectionName] || [];
    callback(data);
    return emptyUnsubscribe;
  }

  if (!db) {
    callback([]);
    return emptyUnsubscribe;
  }

  const constraints = options.constraints || [];
  const collectionRef = collection(db, collectionName);
  const collectionQuery = constraints.length ? query(collectionRef, ...constraints) : collectionRef;

  return onSnapshot(
    collectionQuery,
    (snapshot) => callback(snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }))),
    (error) => {
      console.warn(`Firestore ${collectionName} subscription failed:`, error);
      callback([]);
    }
  );
}

export async function getCollection(collectionName, constraints = []) {
  if (USE_LOCAL_DATA) {
    return seedData[collectionName] || [];
  }

  if (!db) return [];
  const collectionRef = collection(db, collectionName);
  const collectionQuery = constraints.length ? query(collectionRef, ...constraints) : collectionRef;
  const snapshot = await getDocs(collectionQuery);
  return snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }));
}

export async function getDocument(collectionName, id) {
  if (USE_LOCAL_DATA) {
    const item = (seedData[collectionName] || []).find(d => d.id === id || d.uid === id);
    return item || null;
  }

  if (!db || !id) return null;
  const snapshot = await getDoc(doc(db, collectionName, id));
  return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
}

export function subscribeKitchens(callback) {
  return subscribeCollection(collectionNames.kitchens, (kitchens) => {
    callback(kitchens.map((item) => normalizeKitchen(item.id, item)));
  });
}

export function subscribeOwnedKitchen(user, callback) {
  const ownerIds = kitchenOwnerIds(user);
  if (!ownerIds.length) {
    callback(null);
    return emptyUnsubscribe;
  }

  return subscribeCollection(collectionNames.kitchens, (kitchens) => {
    const owned = kitchens.map((item) => normalizeKitchen(item.id, item)).find((item) => ownsKitchenRecord(item, ownerIds));
    callback(owned || null);
  });
}

export function subscribeMeals(callback, kitchens = [], userLocation = null) {
  return subscribeCollection(
    collectionNames.meals,
    (meals) => callback(meals.map((item) => normalizeMeal(item.id, item, kitchens, userLocation))),
    { constraints: [orderBy('createdAt', 'desc'), limit(100)] }
  );
}

export function subscribeKitchenMeals(kitchenId, callback, kitchens = []) {
  if (!kitchenId) {
    callback([]);
    return emptyUnsubscribe;
  }

  return subscribeCollection(
    collectionNames.meals,
    (meals) => callback(meals.map((item) => normalizeMeal(item.id, item, kitchens))),
    { constraints: [where('kitchenPartnerId', '==', kitchenId), orderBy('createdAt', 'desc'), limit(100)] }
  );
}

export function subscribeKitchenSpecials(kitchenId, callback, meals = [], kitchens = []) {
  if (!kitchenId) {
    callback([]);
    return emptyUnsubscribe;
  }

  return subscribeCollection(
    collectionNames.dailySpecials,
    (specials) => callback(specials.map((item) => normalizeSpecial(item.id, item, meals, kitchens))),
    { constraints: [where('kitchenPartnerId', '==', kitchenId), orderBy('createdAt', 'desc'), limit(100)] }
  );
}

export function subscribeSpecials(callback, meals = [], kitchens = []) {
  return subscribeCollection(
    collectionNames.dailySpecials,
    (specials) => callback(specials.map((item) => normalizeSpecial(item.id, item, meals, kitchens))),
    { constraints: [orderBy('createdAt', 'desc'), limit(100)] }
  );
}

export function subscribeUserOrders(userId, callback) {
  if (!userId) {
    callback([]);
    return emptyUnsubscribe;
  }

  return subscribeCollection(
    collectionNames.orders,
    (orders) => callback(orders.map((order) => ({ ...order, createdAt: toIsoDate(order.createdAt) }))),
    { constraints: [where('userId', '==', userId), orderBy('createdAt', 'desc')] }
  );
}

export function subscribeOrderTracking(orderId, callback) {
  if (!orderId || !db) {
    callback(null);
    return emptyUnsubscribe;
  }

  return onSnapshot(
    doc(db, collectionNames.deliveryTracking, orderId),
    (snapshot) => callback(snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null),
    (error) => {
      console.warn('Delivery tracking subscription failed:', error);
      callback(null);
    }
  );
}

export function subscribeAuthorizedOrder(orderId, user, callback) {
  if (!orderId || !db || !user?.id) {
    callback(null);
    return emptyUnsubscribe;
  }

  return onSnapshot(
    doc(db, collectionNames.orders, orderId),
    (snapshot) => {
      if (!snapshot.exists()) {
        callback(null);
        return;
      }
      const order = { id: snapshot.id, ...snapshot.data() };
      callback(canAccessOrder(order, user) ? { ...order, createdAt: toIsoDate(order.createdAt) } : null);
    },
    (error) => {
      console.warn('Order subscription failed:', error);
      callback(null);
    }
  );
}

export function subscribeSellerOrders(kitchenId, callback) {
  if (!kitchenId) {
    callback([]);
    return emptyUnsubscribe;
  }

  return subscribeCollection(
    collectionNames.orders,
    (orders) => callback(orders.map((order) => ({ ...order, createdAt: toIsoDate(order.createdAt) }))),
    { constraints: [where('vendorId', '==', kitchenId), orderBy('createdAt', 'desc')] }
  );
}

export function subscribeDriverOrders(driverId, callback) {
  if (!driverId) {
    callback([]);
    return emptyUnsubscribe;
  }

  return subscribeCollection(
    collectionNames.orders,
    (orders) => callback(orders.map((order) => ({ ...order, createdAt: toIsoDate(order.createdAt) }))),
    { constraints: [where('driverId', '==', driverId), orderBy('createdAt', 'desc')] }
  );
}

export function subscribeUsers(callback) {
  return subscribeCollection(collectionNames.users, (users) => {
    callback(users.map((user) => ({ ...user, createdAt: toIsoDate(user.createdAt) })));
  });
}

export function subscribeOrders(callback, max = 100) {
  return subscribeCollection(
    collectionNames.orders,
    (orders) => callback(orders.map((order) => ({ ...order, createdAt: toIsoDate(order.createdAt) }))),
    { constraints: [orderBy('createdAt', 'desc'), limit(max)] }
  );
}

export async function createMeal(mealData) {
  if (!db) throw new Error(firebaseInitializationError || 'Firebase is not configured. Menu management requires Firestore.');
  if (!mealData.kitchenPartnerId && !mealData.kitchenId) throw new Error('Meal must be attached to a kitchen owner.');

  const mealRef = await addDoc(collection(db, collectionNames.meals), {
    ...mealData,
    kitchenId: mealData.kitchenId || mealData.kitchenPartnerId,
    kitchenPartnerId: mealData.kitchenPartnerId || mealData.kitchenId,
    averageRating: 0,
    rating: 0,
    reviewCount: 0,
    orderCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return { id: mealRef.id, ...mealData, rating: 0, reviewCount: 0, orderCount: 0, createdAt: new Date().toISOString() };
}

export async function updateMeal(mealId, updates) {
  if (!db || !mealId) throw new Error(firebaseInitializationError || 'Firebase is not configured. Menu management requires Firestore.');
  if (updates?.ownerId) {
    const meal = await getDocument(collectionNames.meals, mealId);
    if (!ownsKitchenRecord(meal, kitchenOwnerIds(updates.ownerId))) throw new Error('You can only update meals owned by your kitchen.');
    delete updates.ownerId;
  }
  await updateDoc(doc(db, collectionNames.meals, mealId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteMeal(mealId, ownerId = null) {
  if (!db || !mealId) throw new Error(firebaseInitializationError || 'Firebase is not configured. Menu management requires Firestore.');
  if (ownerId) {
    const meal = await getDocument(collectionNames.meals, mealId);
    if (!ownsKitchenRecord(meal, kitchenOwnerIds(ownerId))) throw new Error('You can only delete meals owned by your kitchen.');
  }
  await deleteDoc(doc(db, collectionNames.meals, mealId));
}

export async function createSpecial(specialData) {
  if (!db) throw new Error(firebaseInitializationError || 'Firebase is not configured. Special creation requires Firestore.');
  if (!specialData.kitchenPartnerId && !specialData.kitchenId) throw new Error('Special must be attached to a kitchen owner.');

  const specialRef = await addDoc(collection(db, collectionNames.dailySpecials), {
    ...specialData,
    kitchenId: specialData.kitchenId || specialData.kitchenPartnerId,
    kitchenPartnerId: specialData.kitchenPartnerId || specialData.kitchenId,
    isActive: specialData.isActive ?? true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return { id: specialRef.id, ...specialData, createdAt: new Date().toISOString() };
}

export async function updateSpecial(specialId, updates) {
  if (!db || !specialId) throw new Error('Firebase is not configured. Special management requires Firestore.');
  if (updates?.ownerId) {
    const special = await getDocument(collectionNames.dailySpecials, specialId);
    if (!ownsKitchenRecord(special, kitchenOwnerIds(updates.ownerId))) throw new Error('You can only update specials owned by your kitchen.');
    delete updates.ownerId;
  }
  await updateDoc(doc(db, collectionNames.dailySpecials, specialId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteSpecial(specialId, ownerId = null) {
  if (!db || !specialId) throw new Error('Firebase is not configured. Special management requires Firestore.');
  if (ownerId) {
    const special = await getDocument(collectionNames.dailySpecials, specialId);
    if (!ownsKitchenRecord(special, kitchenOwnerIds(ownerId))) throw new Error('You can only delete specials owned by your kitchen.');
  }
  await deleteDoc(doc(db, collectionNames.dailySpecials, specialId));
}

export function subscribeFavourites(userId, callback) {
  if (!userId) {
    callback([]);
    return emptyUnsubscribe;
  }

  return subscribeCollection(collectionNames.favorites, (favorites) => callback(favorites.map((item) => item.mealId)), {
    constraints: [where('userId', '==', userId)],
  });
}

export async function setFavourite(userId, mealId, isFavourite) {
  if (!db || !userId || !mealId) return;
  const favouriteId = `${userId}_${mealId}`;
  const favouriteRef = doc(db, collectionNames.favorites, favouriteId);

  if (isFavourite) {
    await setDoc(favouriteRef, { userId, mealId, createdAt: serverTimestamp() }, { merge: true });
  } else {
    await deleteDoc(favouriteRef);
  }
}

export function subscribeMealReviews(mealId, callback) {
  if (!mealId) {
    callback([]);
    return emptyUnsubscribe;
  }

  return subscribeCollection(
    collectionNames.mealReviews,
    (reviews) =>
      callback(
        reviews.map((review) => ({
          ...review,
          createdAt: toIsoDate(review.createdAt),
          replies: review.replies || [],
          photos: review.photos || [],
          helpfulCount: Number(review.helpfulCount || 0),
        }))
      ),
    { constraints: [where('mealId', '==', mealId), orderBy('createdAt', 'desc')] }
  );
}

export async function addMealReview(mealId, user, rating, comment, photos = []) {
  if (!db) throw new Error('Firebase is not configured. Reviews require Firestore.');
  if (!mealId || !user?.id || !rating) throw new Error('Review details are incomplete.');

  const meal = await getDocument(collectionNames.meals, mealId);
  await addDoc(collection(db, collectionNames.mealReviews), {
    mealId,
    userId: user.id,
    userName: user.name,
    userAvatar: user.avatar || '',
    kitchenPartnerId: meal?.kitchenId || meal?.kitchenPartnerId || null,
    kitchenName: meal?.kitchenName || '',
    rating,
    comment,
    photos,
    helpfulCount: 0,
    replies: [],
    createdAt: serverTimestamp(),
  });

  const reviews = await getCollection(collectionNames.mealReviews, [where('mealId', '==', mealId)]);
  const averageRating = reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / Math.max(reviews.length, 1);
  await updateDoc(doc(db, collectionNames.meals, mealId), {
    averageRating,
    rating: averageRating,
    reviewCount: reviews.length,
    updatedAt: serverTimestamp(),
  });
}

export async function addReviewReply(reviewId, user, comment) {
  if (!db || !reviewId || !user?.id || !comment?.trim()) throw new Error('Invalid reply submission.');
  const reply = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    userId: user.id,
    userName: user.name,
    userRole: user.role,
    comment,
    createdAt: new Date().toISOString(),
  };

  await updateDoc(doc(db, collectionNames.mealReviews, reviewId), {
    replies: arrayUnion(reply),
    updatedAt: serverTimestamp(),
  });

  return reply;
}

export async function createOrder(orderData) {
  if (!db) throw new Error(firebaseInitializationError || 'Firebase is not configured. Checkout requires Firestore.');

  const subtotal = orderData.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryFee = Number(orderData.deliveryFee || 0);
  const fee = Number(orderData.fee || 0);
  const discountApplied = Number(orderData.discountAmount ?? orderData.discount ?? 0);
  const discountedSubtotal = Math.max(0, subtotal - discountApplied);
  const finalPrice = Math.max(0, discountedSubtotal + deliveryFee + fee);

  const orderRef = await addDoc(collection(db, collectionNames.orders), {
    ...orderData,
    kitchenId: orderData.kitchenId || orderData.vendorId || '',
    kitchenPartnerId: orderData.kitchenPartnerId || orderData.vendorId || '',
    driverId: orderData.driverId || '',
    status: OrderStatus.PENDING,
    originalPrice: subtotal,
    subtotal,
    deliveryFee,
    fee,
    discountApplied,
    finalPrice,
    total: finalPrice,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await setDoc(doc(db, collectionNames.deliveryTracking, orderRef.id), {
    orderId: orderRef.id,
    userId: orderData.userId,
    vendorId: orderData.vendorId || '',
    kitchenId: orderData.kitchenId || orderData.vendorId || '',
    kitchenPartnerId: orderData.kitchenPartnerId || orderData.vendorId || '',
    driverId: orderData.driverId || '',
    status: OrderStatus.PENDING,
    steps: buildTrackingSteps(OrderStatus.PENDING),
    updatedAt: serverTimestamp(),
  });

  return {
    id: orderRef.id,
    orderId: orderRef.id,
    ...orderData,
    status: OrderStatus.PENDING,
    subtotal,
    deliveryFee,
    fee,
    discountApplied,
    finalPrice,
    total: finalPrice,
    createdAt: new Date().toISOString(),
  };
}

export async function updateOrder(orderId, updates, actor = null) {
  if (!db || !orderId) throw new Error('Firebase is not configured. Order management requires Firestore.');
  const orderRef = doc(db, collectionNames.orders, orderId);
  const orderSnapshot = await getDoc(orderRef);
  if (!orderSnapshot.exists()) throw new Error(`Order ${orderId} does not exist in Firestore.`);
  const order = { id: orderSnapshot.id, ...orderSnapshot.data() };
  if (actor && !canUpdateOrder(order, actor, updates)) throw new Error('You are not allowed to update this order.');

  await updateDoc(orderRef, {
    ...updates,
    ...(updates.status === OrderStatus.DELIVERED ? { deliveredAt: serverTimestamp() } : {}),
    ...(updates.status === OrderStatus.CONFIRMED_BY_CUSTOMER || updates.status === OrderStatus.COMPLETED
      ? { customerConfirmedAt: serverTimestamp(), completedAt: serverTimestamp() }
      : {}),
    updatedAt: serverTimestamp(),
  });

  if (updates?.status || updates?.driverId) {
    const trackingRef = doc(db, collectionNames.deliveryTracking, orderId);
    const trackingSnapshot = await getDoc(trackingRef);
    const existingTracking = trackingSnapshot.exists() ? trackingSnapshot.data() : {};
    const currentStatus = updates.status || order.status || OrderStatus.PENDING;

    await setDoc(
      trackingRef,
      {
        orderId,
        userId: order.userId || '',
        vendorId: order.vendorId || '',
        kitchenId: order.kitchenId || order.vendorId || '',
        kitchenPartnerId: order.kitchenPartnerId || order.vendorId || '',
        driverId: updates.driverId || order.driverId || '',
        status: currentStatus,
        steps:
          currentStatus === OrderStatus.CANCELLED
            ? existingTracking.steps || buildTrackingSteps(OrderStatus.PENDING)
            : buildTrackingSteps(currentStatus, existingTracking.steps),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }
}

export async function assignDriver(orderId, driver, actor = null) {
  if (!driver?.id) throw new Error('Choose a driver before assigning delivery.');
  await updateOrder(orderId, {
    driverId: driver.id,
    driverName: driver.name || driver.email || 'Driver',
    driverLocation: driver.currentLocation || null,
    status: OrderStatus.ASSIGNED_TO_DRIVER,
  }, actor);
}

export async function confirmOrderReceipt(orderId, actor) {
  await updateOrder(orderId, { status: OrderStatus.COMPLETED }, actor);
}

export async function getAuthorizedOrder(orderId, user) {
  const order = await getDocument(collectionNames.orders, orderId);
  if (!order) return null;
  if (!canAccessOrder(order, user)) throw new Error('You are not allowed to view this order.');
  return order;
}

export async function updateUserStatus(userId, status, updates = {}) {
  if (!db || !userId) throw new Error('Firebase is not configured. User management requires Firestore.');

  await setDoc(
    doc(db, collectionNames.users, userId),
    {
      status,
      isSuspended: status === 'suspended',
      ...updates,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function filterMeals(meals, filters = {}) {
  const queryText = filters.search?.trim().toLowerCase();
  let result = [...meals];

  if (queryText) {
    result = result.filter((meal) =>
      [meal.name, meal.kitchenName, meal.category, meal.cuisine, ...(meal.ingredients || [])]
        .join(' ')
        .toLowerCase()
        .includes(queryText)
    );
  }

  if (filters.openOnly) result = result.filter((meal) => meal.isOpen);
  if (filters.popularOnly) result = result.filter((meal) => meal.isPopular);
  if (filters.sort === 'rating') result.sort((a, b) => b.rating - a.rating);
  if (filters.sort === 'price') result.sort((a, b) => a.price - b.price);
  if (filters.sort === 'newest') result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return result;
}

export function rankWhatsGoodToday(meals, specials = []) {
  const todaySpecialMealIds = new Set(
    specials
      .filter((special) => special.isActive && String(special.dayOfWeek).toLowerCase() === todayName().toLowerCase())
      .map((special) => special.mealId)
  );

  return [...meals]
    .map((meal) => ({
      ...meal,
      discoveryScore:
        meal.rating * 20 +
        Math.min(meal.orderCount, 100) * 0.4 +
        (todaySpecialMealIds.has(meal.id) ? 18 : 0) -
        Math.min(meal.price / 10, 12),
    }))
    .sort((a, b) => b.discoveryScore - a.discoveryScore);
}
