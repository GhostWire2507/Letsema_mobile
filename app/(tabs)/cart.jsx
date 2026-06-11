import React, { useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../../contexts/AuthContext';
import { useThemeColors } from '../../contexts/ThemeContext';
import { useCartStore } from '../../cartStore';

export default function CartScreen() {
  const { user } = useAuth();
  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const checkout = useCartStore((state) => state.checkout);
  const isCheckingOut = useCartStore((state) => state.isCheckingOut);
  const [lastOrderId, setLastOrderId] = useState(null);
  const colors = useThemeColors();
  const styles = createStyles(colors);

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const fee = Math.max(5, subtotal * 0.07);
    const deliveryFee = items.length ? 15 : 0;
    return { subtotal, fee, deliveryFee, total: subtotal + fee + deliveryFee };
  }, [items]);

  const handleCheckout = async () => {
    try {
      const order = await checkout(user);
      setLastOrderId(order.id);
      Alert.alert('Order placed', 'Your kitchen has received the order.');
    } catch (error) {
      Alert.alert('Checkout failed', error.message || 'Please try again.');
    }
  };

  return (
    <FlashList
      data={items}
      keyExtractor={(item) => item.mealId}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Cart</Text>
          {lastOrderId ? <Text style={styles.success}>Last order: {lastOrderId}</Text> : null}
        </View>
      }
      ListEmptyComponent={<Text style={styles.emptyText}>Your cart is empty.</Text>}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <Image source={{ uri: item.image }} style={styles.image} />
          <View style={styles.body}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.meta}>{item.vendorName}</Text>
            <Text style={styles.price}>M {(item.price * item.quantity).toFixed(2)}</Text>
            <View style={styles.quantityRow}>
              <Pressable style={styles.quantityButton} onPress={() => updateQuantity(item.mealId, item.quantity - 1)}>
                <Text style={styles.quantityButtonText}>-</Text>
              </Pressable>
              <Text style={styles.quantity}>{item.quantity}</Text>
              <Pressable style={styles.quantityButton} onPress={() => updateQuantity(item.mealId, item.quantity + 1)}>
                <Text style={styles.quantityButtonText}>+</Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}
      ListFooterComponent={
        <View style={styles.footer}>
          <View style={styles.totalRow}><Text style={styles.totalLabel}>Subtotal</Text><Text style={styles.totalValue}>M {totals.subtotal.toFixed(2)}</Text></View>
          <View style={styles.totalRow}><Text style={styles.totalLabel}>Service fee</Text><Text style={styles.totalValue}>M {totals.fee.toFixed(2)}</Text></View>
          <View style={styles.totalRow}><Text style={styles.totalLabel}>Delivery</Text><Text style={styles.totalValue}>M {totals.deliveryFee.toFixed(2)}</Text></View>
          <View style={styles.grandRow}><Text style={styles.grandLabel}>Total</Text><Text style={styles.grandValue}>M {totals.total.toFixed(2)}</Text></View>
          <Pressable
            style={[styles.checkoutButton, (!items.length || isCheckingOut) && styles.checkoutButtonDisabled]}
            onPress={handleCheckout}
            disabled={!items.length || isCheckingOut}
          >
            <Text style={styles.checkoutText}>{isCheckingOut ? 'Placing order...' : 'Checkout'}</Text>
          </Pressable>
        </View>
      }
    />
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, backgroundColor: colors.background, flexGrow: 1 },
  header: { marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  success: { marginTop: 8, color: colors.success, fontWeight: '700' },
  emptyText: { color: colors.muted, padding: 24, textAlign: 'center' },
  card: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, marginBottom: 12, overflow: 'hidden' },
  image: { width: 96, minHeight: 118, backgroundColor: colors.surfaceAlt },
  body: { flex: 1, padding: 12 },
  name: { fontSize: 17, fontWeight: '800', color: colors.text },
  meta: { color: colors.muted, marginTop: 4 },
  price: { color: colors.text, fontWeight: '800', marginTop: 8 },
  quantityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 },
  quantityButton: { width: 34, height: 34, borderRadius: 8, backgroundColor: colors.mode === 'dark' ? colors.elevated : '#111', alignItems: 'center', justifyContent: 'center', borderWidth: colors.mode === 'dark' ? 1 : 0, borderColor: colors.border },
  quantityButtonText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  quantity: { minWidth: 24, color: colors.text, textAlign: 'center', fontWeight: '800' },
  footer: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginTop: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  totalLabel: { color: colors.muted },
  totalValue: { color: colors.text, fontWeight: '700' },
  grandRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, marginTop: 4 },
  grandLabel: { color: colors.text, fontSize: 18, fontWeight: '900' },
  grandValue: { color: colors.text, fontSize: 18, fontWeight: '900' },
  checkoutButton: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 14, alignItems: 'center', marginTop: 14 },
  checkoutButtonDisabled: { opacity: 0.45 },
  checkoutText: { color: '#fff', fontWeight: '900', fontSize: 16 },
});
}
