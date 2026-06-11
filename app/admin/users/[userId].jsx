import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import AnimatedPressable from '../../../components/AnimatedPressable';
import { useThemeColors } from '../../../contexts/ThemeContext';
import { getDocument, subscribeOrders, subscribeKitchenMeals, updateUserStatus, collectionNames } from '../../../firestoreService';
import { UserStatus } from '../../../types';
import { money } from '../../../constants/theme';

function statusLabel(value) {
  return String(value || 'unknown').replaceAll('_', ' ');
}

export default function AdminUserDetailScreen() {
  const { userId } = useLocalSearchParams();
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  const [meals, setMeals] = useState([]);
  const colors = useThemeColors();
  const styles = createStyles(colors);

  useEffect(() => {
    let mounted = true;
    getDocument(collectionNames.users, userId).then((value) => {
      if (mounted) setProfile(value);
    });
    return () => {
      mounted = false;
    };
  }, [userId]);
  useEffect(() => subscribeOrders(setOrders, 150), []);
  useEffect(() => subscribeKitchenMeals(userId, setMeals), [userId]);

  const relatedOrders = useMemo(() => orders.filter((order) => (
    order.userId === userId ||
    order.customerId === userId ||
    order.vendorId === userId ||
    order.kitchenId === userId ||
    order.driverId === userId
  )), [orders, userId]);

  const revenue = useMemo(
    () => relatedOrders.reduce((sum, order) => sum + Number(order.finalPrice || order.total || order.subtotal || 0), 0),
    [relatedOrders]
  );

  const setStatus = async (status) => {
    try {
      await updateUserStatus(userId, status);
      setProfile((current) => ({ ...current, status }));
    } catch (error) {
      Alert.alert('Could not update user', error.message || 'Please try again.');
    }
  };

  if (!profile) {
    return (
      <View style={styles.loading}>
        <Text style={styles.meta}>Loading user...</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: profile.name || 'User', headerShown: true }} />
      <FlashList
        data={relatedOrders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View>
            <Pressable onPress={() => router.back()} style={styles.backButton}>
              <Text style={styles.backText}>Back to admin</Text>
            </Pressable>
            <View style={styles.profileCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{(profile.name || profile.email || '?').slice(0, 1).toUpperCase()}</Text>
              </View>
              <Text style={styles.title}>{profile.name || profile.email}</Text>
              <Text style={styles.meta}>{profile.email || 'No email'}</Text>
              <Text style={styles.badge}>{statusLabel(profile.role)} · {statusLabel(profile.status)}</Text>
              <View style={styles.metrics}>
                <View style={styles.metric}><Text style={styles.metricValue}>{relatedOrders.length}</Text><Text style={styles.metricLabel}>Orders</Text></View>
                <View style={styles.metric}><Text style={styles.metricValue}>{meals.length}</Text><Text style={styles.metricLabel}>Dishes</Text></View>
                <View style={styles.metric}><Text style={styles.metricValue}>{money(revenue, 0)}</Text><Text style={styles.metricLabel}>Revenue</Text></View>
              </View>
              <View style={styles.actions}>
                <Pressable style={styles.actionButton} onPress={() => setStatus(UserStatus.ACTIVE)}>
                  <Text style={styles.actionText}>Activate</Text>
                </Pressable>
                <Pressable style={[styles.actionButton, styles.dangerButton]} onPress={() => setStatus(UserStatus.SUSPENDED)}>
                  <Text style={styles.actionText}>Suspend</Text>
                </Pressable>
              </View>
            </View>
            <Text style={styles.sectionTitle}>Related orders</Text>
          </View>
        }
        ListEmptyComponent={<Text style={styles.emptyText}>No related orders yet.</Text>}
        renderItem={({ item }) => (
          <AnimatedPressable style={styles.orderCard} onPress={() => router.push(`/order/${item.id}`)}>
            <Text style={styles.orderTitle}>#{String(item.orderId || item.id).slice(0, 8).toUpperCase()}</Text>
            <Text style={styles.meta}>{item.customerName || 'Customer'} · {statusLabel(item.status)}</Text>
            <Text style={styles.price}>{money(item.finalPrice || item.total || item.subtotal)}</Text>
          </AnimatedPressable>
        )}
      />
    </>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 32, backgroundColor: colors.background, flexGrow: 1 },
  backButton: { marginBottom: 14 },
  backText: { color: colors.primary, fontWeight: '900' },
  profileCard: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 18 },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText: { color: colors.primaryDark, fontWeight: '900', fontSize: 22 },
  title: { fontSize: 26, fontWeight: '900', color: colors.text },
  meta: { color: colors.muted, marginTop: 5 },
  badge: { alignSelf: 'flex-start', overflow: 'hidden', backgroundColor: colors.accentSoft, color: '#7A5B00', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6, marginTop: 10, fontWeight: '800', textTransform: 'capitalize' },
  metrics: { flexDirection: 'row', gap: 8, marginTop: 14 },
  metric: { flex: 1, backgroundColor: colors.background, borderRadius: 8, padding: 10 },
  metricValue: { fontWeight: '900', color: colors.primary, fontSize: 17 },
  metricLabel: { color: colors.muted, fontSize: 12, marginTop: 3 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14 },
  actionButton: { flex: 1, backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 11, alignItems: 'center' },
  dangerButton: { backgroundColor: colors.error },
  actionText: { color: '#fff', fontWeight: '900' },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: colors.text, marginBottom: 10 },
  orderCard: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 10 },
  orderTitle: { fontWeight: '900', color: colors.text },
  price: { color: colors.primary, fontWeight: '900', marginTop: 8 },
  emptyText: { color: colors.muted, padding: 24, textAlign: 'center' },
});
}
