import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../contexts/AuthContext';
import { useThemeColors } from '../contexts/ThemeContext';
import { subscribeDriverOrders, subscribeKitchenMeals, subscribeOwnedKitchen, subscribeSellerOrders } from '../firestoreService';
import { OrderStatus } from '../types';

export default function KitchenDashboard({ asDriver = false }) {
  const { user } = useAuth();
  const router = useRouter();
  const colors = useThemeColors();
  const styles = createStyles(colors);
  const [kitchen, setKitchen] = useState(null);
  const [orders, setOrders] = useState([]);
  const [meals, setMeals] = useState([]);

  useEffect(() => {
    if (asDriver) {
      setKitchen(null);
      return undefined;
    }
    return subscribeOwnedKitchen(user, setKitchen);
  }, [asDriver, user]);

  const kitchenOwnerId = kitchen?.ownerId || user?.id;

  useEffect(() => {
    if (asDriver) return subscribeDriverOrders(user?.id, setOrders);
    return subscribeSellerOrders(kitchenOwnerId, setOrders);
  }, [asDriver, kitchenOwnerId, user?.id]);

  useEffect(() => {
    if (asDriver) {
      setMeals([]);
      return undefined;
    }
    return subscribeKitchenMeals(kitchenOwnerId, setMeals, kitchen ? [kitchen] : []);
  }, [asDriver, kitchenOwnerId, kitchen]);

  const activeOrders = useMemo(
    () => orders.filter((order) => ![OrderStatus.DELIVERED, OrderStatus.COMPLETED, OrderStatus.CANCELLED].includes(order.status)),
    [orders]
  );
  const revenue = useMemo(() => orders.reduce((sum, order) => sum + Number(order.total || order.finalPrice || 0), 0), [orders]);

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{asDriver ? 'Driver overview' : 'Kitchen overview'}</Text>
        <Text style={styles.subtitle}>
          {asDriver
            ? `${activeOrders.length} active deliveries assigned to your account.`
            : `${kitchen?.name || 'Your kitchen'}: ${meals.length} meals, ${activeOrders.length} active orders, M ${revenue.toFixed(0)} revenue.`}
        </Text>
      </View>

      <View style={styles.grid}>
        <Pressable style={styles.tile} onPress={() => router.push('/(tabs)/orders')}>
          <Text style={styles.tileTitle}>Orders</Text>
          <Text style={styles.tileCopy}>Track workflow</Text>
        </Pressable>
        <Pressable style={styles.tile} onPress={() => router.push('/(tabs)/specials')}>
          <Text style={styles.tileTitle}>Daily specials</Text>
          <Text style={styles.tileCopy}>Manage deals</Text>
        </Pressable>
        <Pressable style={styles.tile} onPress={() => router.push('/(tabs)/menu')}>
          <Text style={styles.tileTitle}>Menu</Text>
          <Text style={styles.tileCopy}>Edit & publish</Text>
        </Pressable>
        <Pressable style={styles.tile} onPress={() => router.push('/(tabs)/profile')}>
          <Text style={styles.tileTitle}>Profile</Text>
          <Text style={styles.tileCopy}>Account</Text>
        </Pressable>
      </View>

      {!asDriver ? (
        <View style={styles.quickActions}>
          <Text style={styles.quickTitle}>Quick actions</Text>
          <View style={styles.quickRow}>
            <Pressable style={styles.primaryTile} onPress={() => router.push('/(tabs)/add-meal')}>
              <Text style={styles.primaryTileText}>Add meal</Text>
            </Pressable>
            <Pressable style={styles.primaryTile} onPress={() => router.push('/(tabs)/favourites')}>
              <Text style={styles.primaryTileText}>Customer favourites</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, paddingHorizontal: 16, paddingBottom: 24 },
    card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 14 },
    title: { fontSize: 20, fontWeight: '900', color: colors.text },
    subtitle: { marginTop: 6, color: colors.muted, lineHeight: 20 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    tile: { width: '48%', backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 14 },
    tileTitle: { fontWeight: '900', color: colors.text },
    tileCopy: { marginTop: 6, color: colors.muted, fontSize: 12 },
    quickActions: { marginTop: 16 },
    quickTitle: { color: colors.text, fontWeight: '900', fontSize: 16, marginBottom: 10 },
    quickRow: { flexDirection: 'row', gap: 10 },
    primaryTile: { flex: 1, backgroundColor: colors.primarySoft, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 14, alignItems: 'center' },
    primaryTileText: { color: colors.primary, fontWeight: '900' },
  });
}

