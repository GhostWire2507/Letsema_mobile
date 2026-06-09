import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { filterMeals, subscribeKitchens, subscribeMeals } from '../../firestoreService';
import { useCartStore } from '../../cartStore';
import { colors, money } from '../../constants/theme';

export default function ExploreScreen() {
  const router = useRouter();
  const [kitchens, setKitchens] = useState([]);
  const [meals, setMeals] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('rating');
  const addItem = useCartStore((state) => state.addItem);

  useEffect(() => subscribeKitchens(setKitchens), []);
  useEffect(() => subscribeMeals(setMeals, kitchens), [kitchens]);

  const filteredMeals = useMemo(() => filterMeals(meals, { search, sort }), [meals, search, sort]);

  return (
    <FlashList
      data={filteredMeals}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Browse meals</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search meals, kitchens, ingredients"
            style={styles.search}
          />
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
      ListEmptyComponent={<Text style={styles.emptyText}>No matching meals yet.</Text>}
      renderItem={({ item }) => (
        <Pressable style={styles.card} onPress={() => router.push(`/meal/${item.id}`)}>
          <Image source={{ uri: item.image }} style={styles.image} />
          <View style={styles.body}>
            <Text style={styles.mealName}>{item.name}</Text>
            <Text style={styles.meta}>{item.kitchenName || 'Kitchen'} • {item.preparationTime} min</Text>
            <View style={styles.row}>
              <Text style={styles.price}>{money(item.price)}</Text>
              <Pressable style={styles.button} onPress={() => addItem(item)}>
                <Text style={styles.buttonText}>Add</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, backgroundColor: colors.background },
  header: { marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '800', color: colors.charcoal, marginBottom: 14 },
  search: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 14, fontSize: 16 },
  filters: { flexDirection: 'row', gap: 8, marginTop: 12 },
  filter: { borderWidth: 1, borderColor: '#E7E7E7', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#fff' },
  filterActive: { backgroundColor: '#111', borderColor: '#111' },
  filterText: { textTransform: 'capitalize', color: '#555', fontWeight: '700' },
  filterTextActive: { color: '#fff' },
  emptyText: { color: '#666', padding: 24, textAlign: 'center' },
  card: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  image: { width: 104, minHeight: 124, backgroundColor: '#eee' },
  body: { flex: 1, padding: 12 },
  mealName: { fontSize: 17, fontWeight: '800', color: '#1A1A1A' },
  meta: { color: '#777', marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  price: { fontSize: 16, fontWeight: '800', color: '#111' },
  button: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 9 },
  buttonText: { color: '#fff', fontWeight: '800' },
});
