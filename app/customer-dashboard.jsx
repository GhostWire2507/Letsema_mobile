import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../contexts/AuthContext';
import { useThemeColors } from '../contexts/ThemeContext';
import { subscribeFavourites, subscribeUserOrders } from '../firestoreService';
import { OrderStatus } from '../types';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const colors = useThemeColors();
  const styles = createStyles(colors);
  const [orders, setOrders] = useState([]);
  const [favourites, setFavourites] = useState([]);

  useEffect(() => subscribeUserOrders(user?.id, setOrders), [user?.id]);
  useEffect(() => subscribeFavourites(user?.id, setFavourites), [user?.id]);

  const activeOrders = useMemo(
    () => orders.filter((order) => ![OrderStatus.DELIVERED, OrderStatus.COMPLETED, OrderStatus.CANCELLED].includes(order.status)),
    [orders]
  );

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Customer overview</Text>
        <Text style={styles.subtitle}>{activeOrders.length} active orders, {favourites.length} saved meals.</Text>
      </View>

      <View style={styles.grid}>
        <Pressable style={styles.tile} onPress={() => router.push('/(tabs)/orders')}>
          <Text style={styles.tileTitle}>Active orders</Text>
          <Text style={styles.tileCopy}>Track & updates</Text>
        </Pressable>
        <Pressable style={styles.tile} onPress={() => router.push('/(tabs)/explore')}>
          <Text style={styles.tileTitle}>Browse</Text>
          <Text style={styles.tileCopy}>Meals & kitchens</Text>
        </Pressable>
        <Pressable style={styles.tile} onPress={() => router.push('/(tabs)/kitchens')}>
          <Text style={styles.tileTitle}>Kitchens</Text>
          <Text style={styles.tileCopy}>Partner list</Text>
        </Pressable>
        <Pressable style={styles.tile} onPress={() => router.push('/(tabs)/specials')}>
          <Text style={styles.tileTitle}>Specials</Text>
          <Text style={styles.tileCopy}>Daily deals</Text>
        </Pressable>
        <Pressable style={styles.tile} onPress={() => router.push('/(tabs)/cart')}>
          <Text style={styles.tileTitle}>Cart</Text>
          <Text style={styles.tileCopy}>Checkout</Text>
        </Pressable>
        <Pressable style={styles.tile} onPress={() => router.push('/(tabs)/profile')}>
          <Text style={styles.tileTitle}>Profile</Text>
          <Text style={styles.tileCopy}>Account & settings</Text>
        </Pressable>
      </View>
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
  });
}

