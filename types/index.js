export const UserRole = Object.freeze({
  ADMIN: 'admin',
  KITCHEN_PARTNER: 'kitchen_partner',
  CUSTOMER: 'customer',
  DELIVERY_DRIVER: 'delivery_driver',
  MEMBER: 'member',
});

export const UserStatus = Object.freeze({
  ACTIVE: 'active',
  PENDING: 'pending',
  SUSPENDED: 'suspended',
});

export const OrderStatus = Object.freeze({
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  PREPARING: 'preparing',
  READY_FOR_PICKUP: 'ready_for_pickup',
  ASSIGNED_TO_DRIVER: 'assigned_to_driver',
  DRIVER_ACCEPTED: 'driver_accepted',
  PICKED_UP: 'picked_up',
  IN_TRANSIT: 'in_transit',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  CONFIRMED_BY_CUSTOMER: 'confirmed_by_customer',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
});

export const MealCategory = Object.freeze({
  TRADITIONAL: 'Traditional',
  CURRY: 'Curry',
  DESSERT: 'Dessert',
  SNACK: 'Snack',
  BEVERAGE: 'Beverage',
  BREAKFAST: 'Breakfast',
  LUNCH: 'Lunch',
  DINNER: 'Dinner',
});

export const TRANSACTION_FEE_RATE = 0.07;

/**
 * Normalizes role strings from backend/seed data to internal UserRole constants.
 * Handles common aliases like 'seller', 'vendor', and 'driver'.
 */
export const normalizeRole = (role) => {
  const r = String(role || '').toLowerCase();
  if (r === 'seller' || r === 'vendor' || r === 'kitchen_partner') return UserRole.KITCHEN_PARTNER;
  if (r === 'driver' || r === 'delivery_driver') return UserRole.DELIVERY_DRIVER;
  if (r === 'admin') return UserRole.ADMIN;
  if (r === 'member') return UserRole.MEMBER;
  return UserRole.CUSTOMER;
};

export const mapBackendUserToUser = (backendUser) => {
  return {
    ...backendUser,
    id: backendUser._id || backendUser.id || backendUser.uid || '',
    name: backendUser.name || backendUser.displayName || backendUser.email?.split('@')[0] || '',
    email: backendUser.email || '',
    role: normalizeRole(backendUser.role),
    status: backendUser.status || UserStatus.PENDING,
    kitchenId: backendUser.kitchenId || backendUser.vendorId || backendUser.kitchenPartnerId || '',
    avatar: backendUser.avatar || backendUser.photoURL || '',
    bio: backendUser.bio || '',
    address: backendUser.address || '',
    location: backendUser.location || '',
    currentLocation: backendUser.currentLocation || null,
  };
};
