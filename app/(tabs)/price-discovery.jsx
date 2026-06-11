import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { subscribeKitchens, subscribeMeals } from '../../firestoreService';
import { money, radii } from '../../constants/theme';
import { useThemeColors } from '../../contexts/ThemeContext';
import EmptyState from '../../components/EmptyState';

export default function PriceDiscoveryScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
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
          <View style={styles.comparePill}>
            <Text style={styles.compareText}>Compare prices</Text>
          </View>
        </View>
      }
      ListEmptyComponent={<EmptyState title="No prices yet" message="Meals will be grouped here once kitchens publish menus." icon="pricetags-outline" />}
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

function createStyles(colors) {
  return StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, backgroundColor: colors.background, flexGrow: 1 },
  header: { marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '900', color: colors.text },
  subtitle: { color: colors.muted, marginTop: 8 },
  comparePill: { alignSelf: 'flex-start', backgroundColor: colors.compareBackground, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, marginTop: 14 },
  compareText: { color: colors.compareText, fontWeight: '900' },
  card: { backgroundColor: colors.surface, borderRadius: radii.xl, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 8 },
  category: { textTransform: 'capitalize', fontSize: 18, fontWeight: '900', color: colors.text },
  average: { color: colors.secondary, fontWeight: '900' },
  mealRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border },
  mealName: { fontWeight: '800', color: colors.text },
  meta: { color: colors.muted, marginTop: 3 },
  price: { fontWeight: '900', color: colors.primary },
  });
}
