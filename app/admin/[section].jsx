import { Ionicons } from '@expo/vector-icons';
import { FlashList } from '@shopify/flash-list';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AnimatedPressable from '../../components/AnimatedPressable';
import { money } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useThemeColors } from '../../contexts/ThemeContext';
import { assignDriver, subscribeMeals, subscribeOrders, subscribeUsers, updateUserStatus } from '../../firestoreService';
import { OrderStatus, TRANSACTION_FEE_RATE, UserRole, UserStatus } from '../../types';

const sectionMeta = {
  users: { title: 'All Users', description: 'Review account details, status, role, and operational action.' },
  customers: { title: 'Customers', description: 'Customer accounts, profile status, and order visibility.' },
  'kitchen-partners': { title: 'Kitchen Partners', description: 'Partner approval, billing model, menu count, and capacity.' },
  drivers: { title: 'Drivers', description: 'Driver availability, assignments, and delivery activity.' },
  revenue: { title: 'Revenue', description: 'Gross sales, platform fee, payouts, and order value.' },
  deliveries: { title: 'Delivery Queue', description: 'Assigned and moving delivery workbench.' },
  billing: { title: 'Billing Mix', description: 'Partner subscription usage and transaction-fee status.' },
  health: { title: 'Platform Health', description: 'Approvals, suspensions, reviews, and moderation risk.' },
  orders: { title: 'Recent Orders', description: 'Customer orders, handoff status, and fulfilment ownership.' },
};

function statusLabel(status) {
  return String(status || 'unknown').replaceAll('_', ' ');
}

function isActiveOrder(status) {
  return [OrderStatus.READY_FOR_PICKUP, OrderStatus.PICKED_UP, OrderStatus.IN_TRANSIT, OrderStatus.ACCEPTED].includes(status);
}

export default function AdminSectionScreen() {
  const { user } = useAuth();
  const { section = 'users' } = useLocalSearchParams();
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [meals, setMeals] = useState([]);
  const [search, setSearch] = useState('');
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const styles = createStyles(colors, insets);

  useEffect(() => subscribeUsers(setUsers), []);
  useEffect(() => subscribeOrders(setOrders, 150), []);
  useEffect(() => subscribeMeals(setMeals), []);

  const meta = sectionMeta[section] || sectionMeta.users;
  const drivers = useMemo(() => users.filter((item) => item.role === UserRole.DELIVERY_DRIVER), [users]);
  const partners = useMemo(() => users.filter((item) => item.role === UserRole.KITCHEN_PARTNER), [users]);

  const rows = useMemo(() => {
    const query = (search || '').trim().toLowerCase();
    const byQuery = (item) => [item.name, item.email, item.customerName, item.vendorName, item.driverName, item.orderId, item.id]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(query);

    if (section === 'customers') return users.filter((item) => item.role === UserRole.CUSTOMER).filter(byQuery);
    if (section === 'kitchen-partners') return partners.filter(byQuery);
    if (section === 'drivers') return drivers.filter(byQuery);
    if (section === 'orders' || section === 'revenue') return orders.filter(byQuery);
    if (section === 'deliveries') return orders.filter((item) => item.driverId || isActiveOrder(item.status)).filter(byQuery);
    if (section === 'billing') return partners.filter(byQuery);
    if (section === 'health') {
      return [
        { id: 'pending', label: 'Pending approvals', value: users.filter((item) => item.status === UserStatus.PENDING).length, detail: 'Kitchen partners and drivers waiting for review.' },
        { id: 'suspended', label: 'Suspended users', value: users.filter((item) => item.status === UserStatus.SUSPENDED).length, detail: 'Accounts blocked from protected workflows.' },
        { id: 'activeDeliveries', label: 'Active deliveries', value: orders.filter((item) => isActiveOrder(item.status)).length, detail: 'Orders moving through pickup or drop-off.' },
        { id: 'unassigned', label: 'Unassigned orders', value: orders.filter((item) => !item.driverId && !['delivered', 'completed', 'cancelled'].includes(item.status)).length, detail: 'Orders needing delivery assignment.' },
      ];
    }
    return users.filter((item) => item.role !== UserRole.ADMIN).filter(byQuery);
  }, [drivers, orders, partners, search, section, users]);

  const revenue = useMemo(() => orders.reduce((sum, order) => sum + Number(order.finalPrice || order.total || order.subtotal || 0), 0), [orders]);
  const headerMetrics = [
    { label: 'Users', value: users.filter((item) => item.role !== UserRole.ADMIN).length },
    { label: 'Orders', value: orders.length },
    { label: 'Revenue', value: money(revenue, 0) },
  ];

  const setStatus = async (userId, status) => {
    try {
      await updateUserStatus(userId, status);
    } catch (error) {
      Alert.alert('Could not update user', error.message || 'Please try again.');
    }
  };

  const assignFirstDriver = async (orderId) => {
    if (!drivers.length) {
      Alert.alert('No drivers', 'Create or approve a delivery driver first.');
      return;
    }
    try {
      await assignDriver(orderId, drivers[0], user);
    } catch (error) {
      Alert.alert('Could not assign driver', error.message || 'Please try again.');
    }
  };

  const renderUser = (item) => {
    const partnerMeals = meals.filter((meal) => meal.kitchenId === item.id || meal.kitchenPartnerId === item.id);
    return (
      <AnimatedPressable style={styles.card} onPress={() => router.push(`/admin/users/${item.id}`)}>
        <View style={styles.cardTop}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(item.name || item.email || '?').slice(0, 1).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{item.name || item.email || 'User'}</Text>
            <Text style={styles.meta}>{item.email || 'No email'} · {statusLabel(item.role)}</Text>
          </View>
          <Text style={[styles.badge, item.status === UserStatus.ACTIVE && styles.badgeSuccess]}>{statusLabel(item.status)}</Text>
        </View>
        {section === 'kitchen-partners' && (
          <View style={styles.inlineStats}>
            <Text style={styles.inlineStat}>{partnerMeals.length} dishes</Text>
            <Text style={styles.inlineStat}>{item.billingModel || 'monthly'}</Text>
            <Text style={styles.inlineStat}>{item.monthlyOrderCount || 0}/{item.monthlyOrderLimit || 0}</Text>
          </View>
        )}
        {section === 'drivers' && (
          <View style={styles.inlineStats}>
            <Text style={styles.inlineStat}>{orders.filter((order) => order.driverId === item.id).length} assigned</Text>
            <Text style={styles.inlineStat}>{item.isOnline ? 'online' : 'offline'}</Text>
            <Text style={styles.inlineStat}>{item.location || item.currentLocation?.label || 'No location'}</Text>
          </View>
        )}
        <View style={styles.actions}>
          {item.status !== UserStatus.ACTIVE && (
            <Pressable style={styles.actionButton} onPress={() => setStatus(item.id, UserStatus.ACTIVE)}>
              <Text style={styles.actionText}>Approve</Text>
            </Pressable>
          )}
          {item.status !== UserStatus.SUSPENDED && (
            <Pressable style={[styles.actionButton, styles.warningButton]} onPress={() => setStatus(item.id, UserStatus.SUSPENDED)}>
              <Text style={styles.actionText}>Suspend</Text>
            </Pressable>
          )}
        </View>
      </AnimatedPressable>
    );
  };

  const renderOrder = (item) => (
    <AnimatedPressable style={styles.card} onPress={() => router.push(`/order/${item.id}`)}>
      <View style={styles.cardTop}>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>#{String(item.orderId || item.id).slice(0, 8).toUpperCase()}</Text>
          <Text style={styles.meta}>{item.customerName || 'Customer'} · {item.vendorName || 'Kitchen partner'}</Text>
        </View>
        <Text style={styles.price}>{money(item.finalPrice || item.total || item.subtotal)}</Text>
      </View>
      <View style={styles.inlineStats}>
        <Text style={styles.inlineStat}>{statusLabel(item.status)}</Text>
        <Text style={styles.inlineStat}>{item.driverName || 'Unassigned'}</Text>
        <Text style={styles.inlineStat}>{item.items?.length || 0} items</Text>
      </View>
      {!item.driverId && section === 'deliveries' && (
        <Pressable style={styles.fullButton} onPress={() => assignFirstDriver(item.id)}>
          <Text style={styles.actionText}>Assign first available driver</Text>
        </Pressable>
      )}
    </AnimatedPressable>
  );

  const renderBilling = (item) => {
    const used = Number(item.monthlyOrderCount || 0);
    const limit = Number(item.monthlyOrderLimit || 0);
    const percent = limit ? Math.min((used / limit) * 100, 100) : 0;
    return (
      <View style={styles.card}>
        <Text style={styles.name}>{item.name || item.email}</Text>
        <Text style={styles.meta}>{item.billingModel || 'monthly'} · {item.email}</Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${percent}%` }]} />
        </View>
        <View style={styles.inlineStats}>
          <Text style={styles.inlineStat}>{used}/{limit} included orders</Text>
          <Text style={styles.inlineStat}>{money((item.transactionRevenue || 0) * TRANSACTION_FEE_RATE)}</Text>
        </View>
      </View>
    );
  };

  const renderHealth = (item) => (
    <View style={styles.card}>
      <Text style={styles.name}>{item.label}</Text>
      <Text style={styles.healthValue}>{item.value}</Text>
      <Text style={styles.meta}>{item.detail}</Text>
    </View>
  );

  const renderItem = ({ item }) => {
    if (section === 'orders' || section === 'deliveries' || section === 'revenue') return renderOrder(item);
    if (section === 'billing') return renderBilling(item);
    if (section === 'health') return renderHealth(item);
    return renderUser(item);
  };

  return (
    <>
      <Stack.Screen options={{ title: meta.title, headerShown: true }} />
      <FlashList
        data={rows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View>
            <Pressable style={styles.backButton} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={18} color={colors.primary} />
              <Text style={styles.backText}>Admin</Text>
            </Pressable>
            <Text style={styles.title}>{meta.title}</Text>
            <Text style={styles.description}>{meta.description}</Text>
            <View style={styles.metrics}>
              {headerMetrics.map((metric) => (
                <View key={metric.label} style={styles.metricCard}>
                  <Text style={styles.metricValue}>{metric.value}</Text>
                  <Text style={styles.metricLabel}>{metric.label}</Text>
                </View>
              ))}
            </View>
            {section !== 'health' && (
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search"
                placeholderTextColor={colors.subtle}
                style={styles.search}
              />
            )}
          </View>
        }
        ListEmptyComponent={<Text style={styles.emptyText}>Nothing to show here yet.</Text>}
        renderItem={renderItem}
      />
    </>
  );
}

function createStyles(colors, insets) {
  return StyleSheet.create({
  content: { padding: 16, paddingTop: 18, paddingBottom: (insets.bottom || 24) + 16, backgroundColor: colors.background, flexGrow: 1 },
  backButton: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14 },
  backText: { color: colors.primary, fontWeight: '900' },
  title: { fontSize: 28, fontWeight: '900', color: colors.text },
  description: { color: colors.muted, marginTop: 6, marginBottom: 14, lineHeight: 20 },
  metrics: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  metricCard: { flex: 1, backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 12 },
  metricValue: { fontSize: 17, fontWeight: '900', color: colors.primary },
  metricLabel: { color: colors.muted, fontSize: 12, marginTop: 4 },
  search: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, color: colors.text, borderRadius: 8, padding: 13, marginBottom: 12 },
  card: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.primaryDark, fontWeight: '900' },
  name: { fontSize: 17, fontWeight: '900', color: colors.text },
  meta: { color: colors.muted, marginTop: 5, lineHeight: 20 },
  price: { fontWeight: '900', color: colors.text },
  badge: { overflow: 'hidden', backgroundColor: colors.accentSoft, color: '#7A5B00', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, textTransform: 'capitalize', fontWeight: '800', fontSize: 12 },
  badgeSuccess: { backgroundColor: colors.primarySoft, color: colors.primaryDark },
  inlineStats: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  inlineStat: { backgroundColor: colors.background, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6, color: colors.muted, fontWeight: '700', fontSize: 12 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionButton: { flex: 1, backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  warningButton: { backgroundColor: colors.warning },
  fullButton: { marginTop: 12, backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 11, alignItems: 'center' },
  actionText: { color: '#fff', fontWeight: '900' },
  progressTrack: { height: 10, borderRadius: 8, backgroundColor: colors.background, overflow: 'hidden', marginTop: 14 },
  progressFill: { height: '100%', backgroundColor: colors.secondary },
  healthValue: { fontSize: 32, fontWeight: '900', color: colors.primary, marginTop: 8 },
  emptyText: { color: colors.muted, padding: 24, textAlign: 'center' },
});
}
