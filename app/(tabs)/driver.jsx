import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useAuth } from '../../contexts/AuthContext';
import { subscribeDriverOrders, updateOrder } from '../../firestoreService';
import { OrderStatus } from '../../types';

export default function DriverScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState([]);

  useEffect(() => subscribeDriverOrders(user?.id, setOrders), [user?.id]);

  const activeDeliveries = useMemo(
    () => orders.filter((order) => ![OrderStatus.DELIVERED, OrderStatus.COMPLETED, OrderStatus.CANCELLED].includes(order.status)),
    [orders]
  );

  const setStatus = async (orderId, status) => {
    try {
      await updateOrder(orderId, { status });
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
            <Pressable style={styles.actionButton} onPress={() => setStatus(item.id, OrderStatus.PICKED_UP)}>
              <Text style={styles.actionText}>Picked up</Text>
            </Pressable>
            <Pressable style={styles.actionButton} onPress={() => setStatus(item.id, OrderStatus.IN_TRANSIT)}>
              <Text style={styles.actionText}>On way</Text>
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

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, backgroundColor: '#F8F8F7', flexGrow: 1 },
  header: { marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '900', color: '#161616' },
  subtitle: { color: '#666', marginTop: 8 },
  emptyText: { color: '#666', padding: 24, textAlign: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#eee', padding: 14, marginBottom: 12 },
  name: { fontSize: 17, fontWeight: '900', color: '#161616' },
  meta: { color: '#666', marginTop: 6 },
  status: { color: '#3A7D44', fontWeight: '800', textTransform: 'capitalize', marginTop: 8 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionButton: { flex: 1, backgroundColor: '#111', borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  actionText: { color: '#fff', fontWeight: '800', fontSize: 12 },
});
