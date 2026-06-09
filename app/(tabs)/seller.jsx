import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useAuth } from '../../contexts/AuthContext';
import {
  createSpecial,
  deleteSpecial,
  subscribeKitchenMeals,
  subscribeSellerOrders,
  subscribeSpecials,
  updateOrder,
  updateSpecial,
} from '../../firestoreService';
import { OrderStatus } from '../../types';
import { colors } from '../../constants/theme';

export default function SellerScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [meals, setMeals] = useState([]);
  const [specials, setSpecials] = useState([]);
  const [specialTitle, setSpecialTitle] = useState('');
  const [discount, setDiscount] = useState('15');

  useEffect(() => subscribeSellerOrders(user?.id, setOrders), [user?.id]);
  useEffect(() => subscribeKitchenMeals(user?.id, setMeals), [user?.id]);
  useEffect(() => subscribeSpecials(setSpecials, meals, []), [meals]);

  const stats = useMemo(() => {
    const active = orders.filter(
      (order) => ![OrderStatus.DELIVERED, OrderStatus.COMPLETED, OrderStatus.CANCELLED].includes(order.status)
    ).length;
    const revenue = orders.reduce((sum, order) => sum + Number(order.total || order.finalPrice || 0), 0);
    return { active, revenue };
  }, [orders]);

  const setStatus = async (orderId, status) => {
    try {
      await updateOrder(orderId, { status });
    } catch (error) {
      Alert.alert('Could not update order', error.message || 'Please try again.');
    }
  };

  const sellerSpecials = useMemo(() => specials.filter((special) => special.kitchenId === user?.id), [specials, user?.id]);

  const createDefaultSpecial = async () => {
    if (!meals.length) {
      Alert.alert('No meals yet', 'Add a meal before creating a special.');
      return;
    }

    try {
      const meal = meals[0];
      await createSpecial({
        title: specialTitle || `${meal.name} special`,
        description: `Limited offer from ${user?.name || 'this kitchen'}.`,
        mealId: meal.id,
        kitchenId: user?.id,
        kitchenName: user?.name,
        discount: Number(discount || 15),
        dayOfWeek: new Date().toLocaleDateString(undefined, { weekday: 'long' }),
        startTime: '08:00',
        endTime: '20:00',
        isActive: true,
      });
      setSpecialTitle('');
      setDiscount('15');
    } catch (error) {
      Alert.alert('Could not create special', error.message || 'Please try again.');
    }
  };

  return (
    <FlashList
      data={orders}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View>
          <Text style={styles.title}>Seller dashboard</Text>
          <View style={styles.statsRow}>
            <View style={styles.statCard}><Text style={styles.statValue}>{stats.active}</Text><Text style={styles.statLabel}>Active</Text></View>
            <View style={styles.statCard}><Text style={styles.statValue}>M {stats.revenue.toFixed(0)}</Text><Text style={styles.statLabel}>Revenue</Text></View>
          </View>
          <View style={styles.managementRow}>
            <Pressable style={styles.managementButton} onPress={() => router.push('/(tabs)/menu')}>
              <Text style={styles.managementText}>Menu</Text>
            </Pressable>
            <Pressable style={styles.managementButton} onPress={() => router.push('/(tabs)/add-meal')}>
              <Text style={styles.managementText}>Add meal</Text>
            </Pressable>
          </View>
          <View style={styles.specialPanel}>
            <Text style={styles.sectionTitle}>Specials</Text>
            <TextInput
              value={specialTitle}
              onChangeText={setSpecialTitle}
              placeholder="Special title"
              style={styles.input}
            />
            <TextInput
              value={discount}
              onChangeText={setDiscount}
              placeholder="Discount %"
              keyboardType="numeric"
              style={styles.input}
            />
            <Pressable style={styles.specialButton} onPress={createDefaultSpecial}>
              <Text style={styles.managementText}>Create special from first meal</Text>
            </Pressable>
            {sellerSpecials.map((special) => (
              <View key={special.id} style={styles.specialRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.specialTitle}>{special.title}</Text>
                  <Text style={styles.meta}>{special.discount}% off • {special.isActive ? 'Active' : 'Paused'}</Text>
                </View>
                <Pressable style={styles.tinyButton} onPress={() => updateSpecial(special.id, { isActive: !special.isActive })}>
                  <Text style={styles.tinyText}>{special.isActive ? 'Pause' : 'Run'}</Text>
                </Pressable>
                <Pressable style={[styles.tinyButton, styles.deleteTinyButton]} onPress={() => deleteSpecial(special.id)}>
                  <Text style={styles.deleteTinyText}>Delete</Text>
                </Pressable>
              </View>
            ))}
          </View>
          <Text style={styles.sectionTitle}>Orders</Text>
        </View>
      }
      ListEmptyComponent={<Text style={styles.emptyText}>No seller orders yet.</Text>}
      renderItem={({ item }) => (
        <Pressable style={styles.card} onPress={() => router.push(`/order/${item.id}`)}>
          <Text style={styles.name}>{item.items?.[0]?.name || item.vendorName || 'Order'}</Text>
          <Text style={styles.meta}>{item.items?.length || 0} items • M {Number(item.total || 0).toFixed(2)}</Text>
          <Text style={styles.status}>{String(item.status || 'pending').replaceAll('_', ' ')}</Text>
          <View style={styles.actions}>
            <Pressable style={styles.actionButton} onPress={() => setStatus(item.id, OrderStatus.ACCEPTED)}>
              <Text style={styles.actionText}>Accept</Text>
            </Pressable>
            <Pressable style={styles.actionButton} onPress={() => setStatus(item.id, OrderStatus.PREPARING)}>
              <Text style={styles.actionText}>Prepare</Text>
            </Pressable>
            <Pressable style={styles.actionButton} onPress={() => setStatus(item.id, OrderStatus.READY_FOR_PICKUP)}>
              <Text style={styles.actionText}>Ready</Text>
            </Pressable>
          </View>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, backgroundColor: colors.background, flexGrow: 1 },
  title: { fontSize: 28, fontWeight: '900', color: colors.charcoal, marginBottom: 14 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  statCard: { flex: 1, backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14 },
  statValue: { fontSize: 22, fontWeight: '900', color: colors.primary },
  statLabel: { color: '#666', marginTop: 4 },
  managementRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  managementButton: { flex: 1, backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 12, alignItems: 'center' },
  managementText: { color: '#fff', fontWeight: '900' },
  specialPanel: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 18 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, marginBottom: 10 },
  specialButton: { backgroundColor: colors.secondary, borderRadius: 8, paddingVertical: 12, alignItems: 'center', marginBottom: 10 },
  specialRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, marginTop: 10 },
  specialTitle: { fontWeight: '900', color: colors.charcoal },
  tinyButton: { borderWidth: 1, borderColor: colors.primary, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
  tinyText: { color: colors.primary, fontWeight: '900' },
  deleteTinyButton: { borderColor: colors.error },
  deleteTinyText: { color: colors.error, fontWeight: '900' },
  sectionTitle: { fontSize: 18, fontWeight: '900', marginBottom: 10 },
  emptyText: { color: '#666', padding: 24, textAlign: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12 },
  name: { fontSize: 17, fontWeight: '900', color: colors.charcoal },
  meta: { color: '#666', marginTop: 6 },
  status: { color: colors.primary, fontWeight: '800', textTransform: 'capitalize', marginTop: 8 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionButton: { flex: 1, backgroundColor: '#111', borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  actionText: { color: '#fff', fontWeight: '800' },
});
