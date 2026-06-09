import React, { useEffect, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useAuth } from '../../contexts/AuthContext';
import { subscribeUserOrders } from '../../firestoreService';
import { colors, money } from '../../constants/theme';

export default function OrdersScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState([]);

  useEffect(() => subscribeUserOrders(user?.id, setOrders), [user?.id]);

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

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, backgroundColor: colors.background, flexGrow: 1 },
  header: { marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '800', color: colors.charcoal },
  subtitle: { color: '#666', marginTop: 8 },
  emptyText: { color: '#666', padding: 24, textAlign: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  name: { flex: 1, fontSize: 17, fontWeight: '800', color: '#161616' },
  status: { color: colors.primary, fontWeight: '800', textTransform: 'capitalize' },
  meta: { color: '#777', marginTop: 8 },
  total: { fontSize: 18, fontWeight: '900', marginTop: 10 },
});
