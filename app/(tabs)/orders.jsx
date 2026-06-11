import React, { useEffect, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useAuth } from '../../contexts/AuthContext';
import { useThemeColors } from '../../contexts/ThemeContext';
import { subscribeDriverOrders, subscribeOrders, subscribeOwnedKitchen, subscribeSellerOrders, subscribeUserOrders } from '../../firestoreService';
import { money } from '../../constants/theme';
import { UserRole } from '../../types';

export default function OrdersScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [kitchen, setKitchen] = useState(null);
  const [orders, setOrders] = useState([]);
  const colors = useThemeColors();
  const styles = createStyles(colors);

  useEffect(() => {
    if (user?.role === UserRole.KITCHEN_PARTNER || user?.role === 'kitchen_partner') {
      return subscribeOwnedKitchen(user, setKitchen);
    }
    setKitchen(null);
    return undefined;
  }, [user]);

  useEffect(() => {
    if (!user?.id) {
      setOrders([]);
      return undefined;
    }

    if (user.role === UserRole.ADMIN || user.role === 'admin') return subscribeOrders(setOrders);
    if (user.role === UserRole.KITCHEN_PARTNER || user.role === 'kitchen_partner') return subscribeSellerOrders(kitchen?.ownerId || user.id, setOrders);
    if (user.role === UserRole.DELIVERY_DRIVER || user.role === 'delivery_driver') return subscribeDriverOrders(user.id, setOrders);
    return subscribeUserOrders(user.id, setOrders);
  }, [kitchen?.ownerId, user?.id, user?.role]);

  return (
    <FlashList
      data={orders}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Orders</Text>
          <Text style={styles.subtitle}>Track your recent Letsema orders.</Text>
        </View>
      }
      ListEmptyComponent={<Text style={styles.emptyText}>No orders yet.</Text>}
      renderItem={({ item }) => (
        <Pressable style={styles.card} onPress={() => router.push(`/order/${item.id}`)}>
          <View style={styles.row}>
            <Text style={styles.name}>{item.vendorName || 'Kitchen order'}</Text>
            <Text style={styles.status}>{String(item.status || 'pending').replaceAll('_', ' ')}</Text>
          </View>
          <Text style={styles.meta}>{item.items?.length || 0} items • {new Date(item.createdAt).toLocaleDateString()}</Text>
          <Text style={styles.total}>{money(item.total || item.finalPrice)}</Text>
        </Pressable>
      )}
    />
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, backgroundColor: colors.background, flexGrow: 1 },
  header: { marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  subtitle: { color: colors.muted, marginTop: 8 },
  emptyText: { color: colors.muted, padding: 24, textAlign: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  name: { flex: 1, fontSize: 17, fontWeight: '800', color: colors.text },
  status: { color: colors.primary, fontWeight: '800', textTransform: 'capitalize' },
  meta: { color: colors.muted, marginTop: 8 },
  total: { color: colors.text, fontSize: 18, fontWeight: '900', marginTop: 10 },
});
}
