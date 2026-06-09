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
  PICKED_UP: 'picked_up',
  IN_TRANSIT: 'in_transit',
  DELIVERED: 'delivered',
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

export const mapBackendUserToUser = (backendUser) => {
  return {
    id: backendUser._id || backendUser.id || backendUser.uid || '',
    name: backendUser.name || backendUser.displayName || backendUser.email?.split('@')[0] || '',
    email: backendUser.email || '',
    role: backendUser.role || UserRole.MEMBER,
    status: backendUser.status || UserStatus.PENDING,
    avatar: backendUser.avatar || backendUser.photoURL || '',
    bio: backendUser.bio || '',
    address: backendUser.address || '',
    location: backendUser.location || '',
    currentLocation: backendUser.currentLocation || null,
    ...backendUser,
  };
};

