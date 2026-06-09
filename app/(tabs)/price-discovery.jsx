import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { subscribeKitchens, subscribeMeals } from '../../firestoreService';
import { colors, money } from '../../constants/theme';

export default function PriceDiscoveryScreen() {
  const router = useRouter();
  const [kitchens, setKitchens] = useState([]);
  const [meals, setMeals] = useState([]);

  useEffect(() => subscribeKitchens(setKitchens), []);
  useEffect(() => subscribeMeals(setMeals, kitchens), [kitchens]);

  const grouped = useMemo(() => {
    const groups = new Map();
    meals.forEach((meal) => {
      const key = String(meal.category || meal.cuisine || 'Traditional').toLowerCase();
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(meal);
    });
    return [...groups.entries()].map(([category, items]) => ({
      category,
      items: items.sort((a, b) => a.price - b.price).slice(0, 4),
      average: items.reduce((sum, item) => sum + item.price, 0) / Math.max(items.length, 1),
    }));
  }, [meals]);

  return (
    <FlashList
      data={grouped}
      keyExtractor={(item) => item.category}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Price discovery</Text>
          <Text style={styles.subtitle}>Compare similar meals across kitchens and spot value.</Text>
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>No meals available to compare yet.</Text>}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.category}>{item.category}</Text>
            <Text style={styles.average}>Avg {money(item.average)}</Text>
          </View>
          {item.items.map((meal) => (
            <Pressable key={meal.id} style={styles.mealRow} onPress={() => router.push(`/meal/${meal.id}`)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.mealName}>{meal.name}</Text>
                <Text style={styles.meta}>{meal.kitchenName || 'Kitchen'}</Text>
              </View>
              <Text style={styles.price}>{money(meal.price)}</Text>
            </Pressable>
          ))}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, backgroundColor: colors.background, flexGrow: 1 },
  header: { marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '900', color: colors.charcoal },
  subtitle: { color: colors.muted, marginTop: 8 },
  empty: { color: colors.muted, padding: 24, textAlign: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 8 },
  category: { textTransform: 'capitalize', fontSize: 18, fontWeight: '900', color: colors.charcoal },
  average: { color: colors.secondary, fontWeight: '900' },
  mealRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border },
  mealName: { fontWeight: '800', color: colors.charcoal },
  meta: { color: colors.muted, marginTop: 3 },
  price: { fontWeight: '900', color: colors.primary },
});
