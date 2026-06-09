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

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      isCheckingOut: false,
      addItem: (meal, quantity = 1) =>
        set((state) => {
          const existing = state.items.find((item) => item.mealId === meal.id);
          if (existing) {
            return {
              items: state.items.map((item) =>
                item.mealId === meal.id ? { ...item, quantity: item.quantity + quantity } : item
              ),
            };
          }

          return {
            items: [
              ...state.items,
              {
                mealId: meal.id,
                name: meal.name,
                price: Number(meal.price || 0),
                quantity,
                image: meal.image,
                vendorId: meal.kitchenId || meal.kitchenPartnerId || meal.vendorId || '',
                vendorName: meal.kitchenName || meal.vendorName || 'Kitchen',
              },
            ],
          };
        }),
      updateQuantity: (mealId, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((item) => item.mealId !== mealId)
              : state.items.map((item) => (item.mealId === mealId ? { ...item, quantity } : item)),
        })),
      removeItem: (mealId) => set((state) => ({ items: state.items.filter((item) => item.mealId !== mealId) })),
      clearCart: () => set({ items: [] }),
      getCart: () => calculateCart(get().items),
      checkout: async (user) => {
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
          set({ items: [] });
          return order;
        } finally {
          set({ isCheckingOut: false });
        }
      },
    }),
    {
      name: 'letsema-mobile-cart',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ items: state.items }),
    }
  )
);
