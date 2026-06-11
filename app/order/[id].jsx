import { FlashList } from '@shopify/flash-list';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { money } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useThemeColors } from '../../contexts/ThemeContext';
import { getAuthorizedOrder, subscribeOrderTracking } from '../../firestoreService';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [tracking, setTracking] = useState(null);
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = createStyles(colors, insets);

  useEffect(() => {
    let mounted = true;
    getAuthorizedOrder(id, user)
      .then((value) => {
        if (mounted) setOrder(value);
      })
      .catch((error) => {
        if (mounted) {
          setOrder(null);
          Alert.alert('Order unavailable', error.message || 'You cannot view this order.');
        }
      });
    return () => {
      mounted = false;
    };
  }, [id, user]);

  useEffect(() => subscribeOrderTracking(id, setTracking), [id]);

  const steps = useMemo(
    () =>
      tracking?.steps || [
        { 
          label: 'Pending', 
          completed: true 
        },
        { 
          label: 'Accepted', 
          completed: ['accepted', 'preparing', 'ready_for_pickup', 'picked_up', 'in_transit', 'delivered', 'completed'].includes(order?.status?.toLowerCase()) 
        },
        { 
          label: 'Preparing', 
          completed: ['preparing', 'ready_for_pickup', 'picked_up', 'in_transit', 'delivered', 'completed'].includes(order?.status?.toLowerCase()) 
        },
        { 
          label: 'Ready for Pickup', 
          completed: ['ready_for_pickup', 'picked_up', 'in_transit', 'delivered', 'completed'].includes(order?.status?.toLowerCase()) 
        },
        { 
          label: 'Out for Delivery', 
          completed: ['picked_up', 'in_transit', 'out for delivery', 'delivered', 'completed'].includes(order?.status?.toLowerCase()) 
        },
        { 
          label: 'Delivered', 
          completed: ['delivered', 'completed'].includes(order?.status?.toLowerCase()) 
        },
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

function createStyles(colors, insets) {
  return StyleSheet.create({
  content: { padding: 16, paddingTop: 24, paddingBottom: (insets.bottom || 24) + 16, backgroundColor: colors.background, flexGrow: 1 },
  title: { fontSize: 28, fontWeight: '900', color: colors.text },
  meta: { color: colors.muted, marginTop: 5, textTransform: 'capitalize', fontWeight: '600' },
  card: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginTop: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: colors.text, marginBottom: 10 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.border },
  dotDone: { backgroundColor: colors.primary },
  line: { position: 'absolute', left: 6, top: 18, bottom: -8, width: 2, backgroundColor: colors.border },
  stepText: { color: colors.muted, fontWeight: '800' },
  stepTextDone: { color: colors.text },
  timestamp: { color: colors.muted, fontSize: 12, marginTop: 2 },
  empty: { color: colors.muted, textAlign: 'center', padding: 20 },
  itemRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 10 },
  itemName: { color: colors.text, fontWeight: '900' },
  itemPrice: { color: colors.primary, fontWeight: '900' },
  totalCard: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginTop: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  totalValue: { fontWeight: '800', color: colors.text },
  grand: { fontSize: 18, fontWeight: '900', color: colors.text },
});
}
