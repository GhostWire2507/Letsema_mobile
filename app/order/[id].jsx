import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { collectionNames, getDocument, subscribeOrderTracking } from '../../firestoreService';
import { colors, money } from '../../constants/theme';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams();
  const [order, setOrder] = useState(null);
  const [tracking, setTracking] = useState(null);

  useEffect(() => {
    let mounted = true;
    getDocument(collectionNames.orders, id).then((value) => {
      if (mounted) setOrder(value);
    });
    return () => {
      mounted = false;
    };
  }, [id]);

  useEffect(() => subscribeOrderTracking(id, setTracking), [id]);

  const steps = useMemo(
    () =>
      tracking?.steps || [
        { label: 'Order Received', completed: true },
        { label: 'Preparing', completed: ['preparing', 'ready_for_pickup', 'picked_up', 'in_transit', 'delivered', 'completed'].includes(order?.status) },
        { label: 'Ready For Pickup', completed: ['ready_for_pickup', 'picked_up', 'in_transit', 'delivered', 'completed'].includes(order?.status) },
        { label: 'On The Way', completed: ['in_transit', 'delivered', 'completed'].includes(order?.status) },
        { label: 'Delivered', completed: ['delivered', 'completed'].includes(order?.status) },
      ],
    [tracking?.steps, order?.status]
  );

  return (
    <>
      <Stack.Screen options={{ title: 'Order details' }} />
      <FlashList
        data={order?.items || []}
        keyExtractor={(item, index) => `${item.mealId || item.name}-${index}`}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View>
            <Text style={styles.title}>{order?.vendorName || 'Kitchen order'}</Text>
            <Text style={styles.meta}>Status: {String(order?.status || 'pending').replaceAll('_', ' ')}</Text>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Tracking</Text>
              {steps.map((step, index) => (
                <View key={step.label} style={styles.stepRow}>
                  <View style={[styles.dot, step.completed && styles.dotDone]} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.stepText, step.completed && styles.stepTextDone]}>{step.label}</Text>
                    {step.timestamp ? <Text style={styles.timestamp}>{new Date(step.timestamp).toLocaleString()}</Text> : null}
                  </View>
                  {index < steps.length - 1 ? <View style={styles.line} /> : null}
                </View>
              ))}
            </View>
            <Text style={styles.sectionTitle}>Items</Text>
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>Loading order items...</Text>}
        renderItem={({ item }) => (
          <View style={styles.itemRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.meta}>Qty {item.quantity}</Text>
            </View>
            <Text style={styles.itemPrice}>{money(Number(item.price || 0) * Number(item.quantity || 1))}</Text>
          </View>
        )}
        ListFooterComponent={
          <View style={styles.totalCard}>
            <View style={styles.totalRow}><Text style={styles.meta}>Subtotal</Text><Text style={styles.totalValue}>{money(order?.subtotal)}</Text></View>
            <View style={styles.totalRow}><Text style={styles.meta}>Delivery</Text><Text style={styles.totalValue}>{money(order?.deliveryFee)}</Text></View>
            <View style={styles.totalRow}><Text style={styles.grand}>Total</Text><Text style={styles.grand}>{money(order?.total || order?.finalPrice)}</Text></View>
          </View>
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, backgroundColor: colors.background, flexGrow: 1 },
  title: { fontSize: 28, fontWeight: '900', color: colors.charcoal },
  meta: { color: colors.muted, marginTop: 5, textTransform: 'capitalize' },
  card: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginTop: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: colors.charcoal, marginBottom: 10 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.border },
  dotDone: { backgroundColor: colors.primary },
  line: { position: 'absolute', left: 6, top: 18, bottom: -8, width: 2, backgroundColor: colors.border },
  stepText: { color: colors.muted, fontWeight: '800' },
  stepTextDone: { color: colors.charcoal },
  timestamp: { color: colors.muted, fontSize: 12, marginTop: 2 },
  empty: { color: colors.muted, textAlign: 'center', padding: 20 },
  itemRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 10 },
  itemName: { color: colors.charcoal, fontWeight: '900' },
  itemPrice: { color: colors.primary, fontWeight: '900' },
  totalCard: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginTop: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  totalValue: { fontWeight: '800', color: colors.charcoal },
  grand: { fontSize: 18, fontWeight: '900', color: colors.charcoal },
});
