import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useAuth } from '../../contexts/AuthContext';
import { useThemeColors } from '../../contexts/ThemeContext';
import { subscribeDriverOrders, updateOrder } from '../../firestoreService';
import { OrderStatus } from '../../types';

export default function DriverScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const colors = useThemeColors();
  const styles = createStyles(colors);

  useEffect(() => subscribeDriverOrders(user?.id, setOrders), [user?.id]);

  const activeDeliveries = useMemo(
    () => orders.filter((order) => ![OrderStatus.COMPLETED, OrderStatus.CONFIRMED_BY_CUSTOMER, OrderStatus.CANCELLED].includes(order.status)),
    [orders]
  );

  const setStatus = async (orderId, status) => {
    try {
      await updateOrder(orderId, { status }, user);
    } catch (error) {
      Alert.alert('Could not update delivery', error.message || 'Please try again.');
    }
  };

  return (
    <FlashList
      data={activeDeliveries}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Driver dashboard</Text>
          <Text style={styles.subtitle}>{activeDeliveries.length} active deliveries assigned.</Text>
        </View>
      }
      ListEmptyComponent={<Text style={styles.emptyText}>No active deliveries yet.</Text>}
      renderItem={({ item }) => (
        <Pressable style={styles.card} onPress={() => router.push(`/order/${item.id}`)}>
          <Text style={styles.name}>{item.vendorName || 'Kitchen pickup'}</Text>
          <Text style={styles.meta}>{item.items?.length || 0} items • M {Number(item.total || 0).toFixed(2)}</Text>
          <Text style={styles.status}>{String(item.status || 'pending').replaceAll('_', ' ')}</Text>
          <View style={styles.actions}>
            <Pressable style={styles.actionButton} onPress={() => setStatus(item.id, OrderStatus.DRIVER_ACCEPTED)}>
              <Text style={styles.actionText}>Accept</Text>
            </Pressable>
            <Pressable style={styles.actionButton} onPress={() => setStatus(item.id, OrderStatus.PICKED_UP)}>
              <Text style={styles.actionText}>Picked up</Text>
            </Pressable>
            <Pressable style={styles.actionButton} onPress={() => setStatus(item.id, OrderStatus.OUT_FOR_DELIVERY)}>
              <Text style={styles.actionText}>Out</Text>
            </Pressable>
            <Pressable style={styles.actionButton} onPress={() => setStatus(item.id, OrderStatus.DELIVERED)}>
              <Text style={styles.actionText}>Delivered</Text>
            </Pressable>
          </View>
        </Pressable>
      )}
    />
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, backgroundColor: colors.background, flexGrow: 1 },
  header: { marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '900', color: colors.text },
  subtitle: { color: colors.muted, marginTop: 8 },
  emptyText: { color: colors.muted, padding: 24, textAlign: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12 },
  name: { fontSize: 17, fontWeight: '900', color: colors.text },
  meta: { color: colors.muted, marginTop: 6 },
  status: { color: colors.primaryDark, fontWeight: '800', textTransform: 'capitalize', marginTop: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  actionButton: { minWidth: '47%', flexGrow: 1, backgroundColor: colors.mode === 'dark' ? colors.elevated : '#111', borderRadius: 8, paddingVertical: 10, alignItems: 'center', borderWidth: colors.mode === 'dark' ? 1 : 0, borderColor: colors.border },
  actionText: { color: '#fff', fontWeight: '800', fontSize: 12 },
});
}
