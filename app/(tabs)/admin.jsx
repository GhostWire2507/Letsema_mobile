import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import AnimatedPressable from '../../components/AnimatedPressable';
import { useAuth } from '../../contexts/AuthContext';
import { useThemeColors } from '../../contexts/ThemeContext';
import { assignDriver, subscribeKitchens, subscribeOrders, subscribeUsers, updateUserStatus } from '../../firestoreService';
import { OrderStatus, UserRole } from '../../types';
import { money } from '../../constants/theme';

export default function AdminScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [kitchens, setKitchens] = useState([]);
  const [orders, setOrders] = useState([]);
  const colors = useThemeColors();
  const styles = createStyles(colors);

  useEffect(() => subscribeUsers(setUsers), []);
  useEffect(() => subscribeKitchens(setKitchens), []);
  useEffect(() => subscribeOrders(setOrders, 40), []);

  const pendingPartners = useMemo(
    () => users.filter((user) => user.role === 'kitchen_partner' && user.status === 'pending'),
    [users]
  );
  const drivers = useMemo(() => users.filter((user) => user.role === UserRole.DELIVERY_DRIVER && user.status === 'active'), [users]);
  const assignableOrders = useMemo(
    () => orders.filter((order) => !order.driverId && ![OrderStatus.DELIVERED, OrderStatus.CONFIRMED_BY_CUSTOMER, OrderStatus.COMPLETED, OrderStatus.CANCELLED].includes(order.status)).slice(0, 8),
    [orders]
  );
  const completedOrders = useMemo(
    () => orders.filter((order) => [OrderStatus.CONFIRMED_BY_CUSTOMER, OrderStatus.COMPLETED].includes(order.status)).length,
    [orders]
  );
  const activeDeliveries = useMemo(
    () => orders.filter((order) => [OrderStatus.READY_FOR_PICKUP, OrderStatus.ASSIGNED_TO_DRIVER, OrderStatus.DRIVER_ACCEPTED, OrderStatus.OUT_FOR_DELIVERY, OrderStatus.PICKED_UP, OrderStatus.IN_TRANSIT].includes(order.status)),
    [orders]
  );
  const totalRevenue = useMemo(
    () => orders.reduce((sum, order) => sum + Number(order.finalPrice || order.total || order.subtotal || 0), 0),
    [orders]
  );
  const adminSections = [
    { id: 'orders', label: 'Orders', value: orders.length, icon: 'receipt-outline' },
    { id: 'deliveries', label: 'Deliveries', value: activeDeliveries.length, icon: 'bicycle-outline' },
    { id: 'revenue', label: 'Revenue', value: money(totalRevenue, 0), icon: 'cash-outline' },
    { id: 'users', label: 'Users', value: users.length, icon: 'people-outline' },
    { id: 'customers', label: 'Customers', value: users.filter((item) => item.role === UserRole.CUSTOMER).length, icon: 'person-outline' },
    { id: 'kitchen-partners', label: 'Partners', value: users.filter((item) => item.role === UserRole.KITCHEN_PARTNER).length, icon: 'restaurant-outline' },
    { id: 'drivers', label: 'Drivers', value: drivers.length, icon: 'car-outline' },
    { id: 'billing', label: 'Billing', value: 'Plans', icon: 'card-outline' },
    { id: 'health', label: 'Health', value: pendingPartners.length, icon: 'shield-checkmark-outline' },
  ];

  const setStatus = async (userId, status) => {
    try {
      await updateUserStatus(userId, status);
    } catch (error) {
      Alert.alert('Could not update user', error.message || 'Please try again.');
    }
  };

  const assignSelectedDriver = async (orderId, driver) => {
    try {
      await assignDriver(orderId, driver, user);
    } catch (error) {
      Alert.alert('Could not assign driver', error.message || 'Please try again.');
    }
  };

  return (
    <FlashList
      data={[...pendingPartners.map((item) => ({ ...item, listType: 'partner' })), ...assignableOrders.map((item) => ({ ...item, listType: 'order' }))]}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View>
          <Text style={styles.title}>Admin overview</Text>
          <View style={styles.statsRow}>
            <View style={styles.statCard}><Text style={styles.statValue}>{users.length}</Text><Text style={styles.statLabel}>Users</Text></View>
            <View style={styles.statCard}><Text style={styles.statValue}>{kitchens.length}</Text><Text style={styles.statLabel}>Kitchens</Text></View>
            <View style={styles.statCard}><Text style={styles.statValue}>{completedOrders}</Text><Text style={styles.statLabel}>Complete</Text></View>
          </View>
          <Text style={styles.sectionTitle}>Operations</Text>
          <View style={styles.sectionGrid}>
            {adminSections.map((section) => (
              <AnimatedPressable key={section.id} style={styles.sectionCard} onPress={() => router.push(`/admin/${section.id}`)}>
                <Ionicons name={section.icon} size={22} color={colors.primary} />
                <Text style={styles.sectionValue}>{section.value}</Text>
                <Text style={styles.sectionLabel}>{section.label}</Text>
              </AnimatedPressable>
            ))}
          </View>
          <Text style={styles.sectionTitle}>Pending approvals and delivery assignment</Text>
        </View>
      }
      ListEmptyComponent={<Text style={styles.emptyText}>No pending admin actions.</Text>}
      renderItem={({ item }) => {
        if (item.listType === 'order') {
          return (
            <View style={styles.card}>
              <Text style={styles.name}>{item.vendorName || 'Order needing driver'}</Text>
              <Text style={styles.meta}>{item.items?.length || 0} items • {money(item.total || item.finalPrice)}</Text>
              <View style={styles.actions}>
                {drivers.length ? drivers.map((driver) => (
                  <Pressable key={driver.id} style={styles.driverButton} onPress={() => assignSelectedDriver(item.id, driver)}>
                    <Text style={styles.actionText}>{driver.name || driver.email || 'Driver'}</Text>
                  </Pressable>
                )) : <Text style={styles.meta}>No active drivers available.</Text>}
              </View>
            </View>
          );
        }

        return (
          <View style={styles.card}>
            <Text style={styles.name}>{item.name || item.email}</Text>
            <Text style={styles.meta}>{item.email}</Text>
            <View style={styles.actions}>
              <Pressable style={styles.actionButton} onPress={() => setStatus(item.id, 'active')}>
                <Text style={styles.actionText}>Approve</Text>
              </Pressable>
              <Pressable style={[styles.actionButton, styles.dangerButton]} onPress={() => setStatus(item.id, 'suspended')}>
                <Text style={styles.actionText}>Suspend</Text>
              </Pressable>
            </View>
          </View>
        );
      }}
    />
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, backgroundColor: colors.background, flexGrow: 1 },
  title: { fontSize: 28, fontWeight: '900', color: colors.text, marginBottom: 14 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  statCard: { flex: 1, backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 12 },
  statValue: { fontSize: 20, fontWeight: '900', color: colors.primary },
  statLabel: { color: colors.muted, marginTop: 4, fontSize: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: colors.text, marginBottom: 10 },
  sectionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  sectionCard: { width: 106, minHeight: 104, backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 10, justifyContent: 'space-between' },
  sectionValue: { fontSize: 17, fontWeight: '900', color: colors.text, marginTop: 8 },
  sectionLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  emptyText: { color: colors.muted, padding: 24, textAlign: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12 },
  name: { fontSize: 17, fontWeight: '900', color: colors.text },
  meta: { color: colors.muted, marginTop: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  actionButton: { flex: 1, backgroundColor: colors.mode === 'dark' ? colors.elevated : '#111', borderRadius: 8, paddingVertical: 10, alignItems: 'center', borderWidth: colors.mode === 'dark' ? 1 : 0, borderColor: colors.border },
  driverButton: { minWidth: 126, flexGrow: 1, backgroundColor: colors.mode === 'dark' ? colors.elevated : '#111', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 10, alignItems: 'center', borderWidth: colors.mode === 'dark' ? 1 : 0, borderColor: colors.border },
  dangerButton: { backgroundColor: colors.error, borderWidth: 0 },
  actionText: { color: '#fff', fontWeight: '800' },
});
}
