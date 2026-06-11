import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { createOrder } from './firestoreService';
import { OrderStatus, TRANSACTION_FEE_RATE } from './types';

const deliveryFee = 15;

function calculateCart(items) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const fee = Math.max(5, subtotal * TRANSACTION_FEE_RATE);
  const total = subtotal + fee + deliveryFee;
  return { items, subtotal, fee, deliveryFee, total };
}

const guestCartOwner = 'guest';

function cartOwnerId(user) {
  return user?.id || user?.uid || guestCartOwner;
}

export const useCartStore = create(
  persist(
    (set, get) => ({
      activeOwnerId: guestCartOwner,
      cartsByOwner: {},
      items: [],
      isCheckingOut: false,
      lastAddedId: null, // Transient state to trigger UI animations
      setActiveOwner: (ownerId = guestCartOwner) =>
        set((state) => ({
          activeOwnerId: ownerId,
          items: state.cartsByOwner[ownerId] || [],
          lastAddedId: null,
        })),
      persistOwnerItems: (items) =>
        set((state) => ({
          items,
          cartsByOwner: {
            ...state.cartsByOwner,
            [state.activeOwnerId]: items,
          },
        })),
      addItem: (meal, quantity = 1) =>
        {
          const state = get();
          const mealId = meal.id || meal.mealId;
          const existing = state.items.find((item) => item.mealId === mealId);
          
          set({ lastAddedId: mealId });
          // Clear the signal after animation likely finishes
          setTimeout(() => set({ lastAddedId: null }), 800);

          if (existing) {
            get().persistOwnerItems(
              state.items.map((item) =>
                item.mealId === mealId ? { ...item, quantity: item.quantity + quantity } : item
              )
            );
          } else {
            get().persistOwnerItems(
              [
                ...state.items,
                {
                  mealId,
                  name: meal.name,
                  price: Number(meal.price || 0),
                  quantity,
                  image: meal.image,
                  vendorId: meal.kitchenId || meal.kitchenPartnerId || meal.vendorId || '',
                  vendorName: meal.kitchenName || meal.vendorName || 'Kitchen',
                },
              ]
            );
          }
        },
      updateQuantity: (mealId, quantity) =>
        {
          const state = get();
          get().persistOwnerItems(
            quantity <= 0
              ? state.items.filter((item) => item.mealId !== mealId)
              : state.items.map((item) => (item.mealId === mealId ? { ...item, quantity } : item))
          );
        },
      removeItem: (mealId) => {
        const state = get();
        get().persistOwnerItems(state.items.filter((item) => item.mealId !== mealId));
      },
      clearCart: () => get().persistOwnerItems([]),
      getCart: () => calculateCart(get().items),
      checkout: async (user) => {
        const ownerId = cartOwnerId(user);
        if (get().activeOwnerId !== ownerId) get().setActiveOwner(ownerId);
        const cart = calculateCart(get().items);
        if (!user?.id) throw new Error('You need to sign in before checkout.');
        if (!cart.items.length) throw new Error('Your cart is empty.');

        set({ isCheckingOut: true });
        try {
          const order = await createOrder({
            userId: user.id,
            vendorId: cart.items[0]?.vendorId || '',
            vendorName: cart.items[0]?.vendorName || '',
            items: cart.items,
            subtotal: cart.subtotal,
            deliveryFee: cart.deliveryFee,
            fee: cart.fee,
            total: cart.total,
            status: OrderStatus.PENDING,
          });
          get().clearCart();
          return order;
        } finally {
          set({ isCheckingOut: false });
        }
      },
    }),
    {
      name: 'letsema-mobile-cart',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ activeOwnerId: state.activeOwnerId, cartsByOwner: state.cartsByOwner }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const ownerId = state.activeOwnerId || guestCartOwner;
        state.items = state.cartsByOwner?.[ownerId] || [];
      },
    }
  )
);
