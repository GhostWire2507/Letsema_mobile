import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { filterMeals, subscribeKitchens, subscribeMeals } from '../../firestoreService';
import { useCartStore } from '../../cartStore';
import { radii } from '../../constants/theme';
import { useThemeColors } from '../../contexts/ThemeContext';
import FoodCard from '../../components/FoodCard';
import SkeletonCard from '../../components/SkeletonCard';
import EmptyState from '../../components/EmptyState';

export default function ExploreScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [kitchens, setKitchens] = useState([]);
  const [meals, setMeals] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('rating');
  const [isLoading, setIsLoading] = useState(true);
  const addItem = useCartStore((state) => state.addItem);

  useEffect(() => subscribeKitchens(setKitchens), []);
  useEffect(() => subscribeMeals((items) => {
    setMeals(items);
    setIsLoading(false);
  }, kitchens), [kitchens]);

  const filteredMeals = useMemo(() => filterMeals(meals, { search, sort }), [meals, search, sort]);
  const listData = isLoading ? Array.from({ length: 6 }, (_, index) => ({ id: `skeleton-${index}`, skeleton: true })) : filteredMeals;

  return (
    <FlashList
      data={listData}
      numColumns={2}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Browse meals</Text>
          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={20} color={colors.muted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search meals, kitchens, ingredients"
              placeholderTextColor={colors.muted}
              style={styles.search}
            />
            {search ? (
              <Pressable onPress={() => setSearch('')} style={styles.clearButton}>
                <Ionicons name="close" size={16} color={colors.compareText} />
              </Pressable>
            ) : null}
          </View>
          <View style={styles.filters}>
            {['rating', 'price', 'newest'].map((value) => (
              <Pressable
                key={value}
                style={[styles.filter, sort === value && styles.filterActive]}
                onPress={() => setSort(value)}
              >
                <Text style={[styles.filterText, sort === value && styles.filterTextActive]}>{value}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      }
      ListEmptyComponent={<EmptyState title="No meals found" message="Try another search or check back when more kitchens are open." />}
      renderItem={({ item }) => item.skeleton ? (
        <SkeletonCard />
      ) : (
        <FoodCard meal={item} onOpen={() => router.push(`/meal/${item.id}`)} onAdd={() => addItem(item)} />
      )}
    />
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    content: { padding: 10, paddingTop: 56, paddingBottom: 32, backgroundColor: colors.background },
    header: { marginBottom: 12, paddingHorizontal: 6 },
    title: { fontSize: 30, fontWeight: '900', color: colors.text, marginBottom: 14 },
    searchWrap: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radii.xl, paddingHorizontal: 14 },
    search: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 14 },
    clearButton: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.compareBackground },
    filters: { flexDirection: 'row', gap: 8, marginTop: 12 },
    filter: { borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: colors.surfaceAlt },
    filterActive: { backgroundColor: colors.compareBackground, borderColor: colors.compareBackground },
    filterText: { textTransform: 'capitalize', color: colors.muted, fontWeight: '800' },
    filterTextActive: { color: colors.compareText },
  });
}
