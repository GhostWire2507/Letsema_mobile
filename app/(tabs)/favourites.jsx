import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useAuth } from '../../contexts/AuthContext';
import { useCartStore } from '../../cartStore';
import { subscribeFavourites, subscribeKitchens, subscribeMeals } from '../../firestoreService';
import { colors, money } from '../../constants/theme';

export default function FavouritesScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const [favourites, setFavourites] = useState([]);
  const [kitchens, setKitchens] = useState([]);
  const [meals, setMeals] = useState([]);

  useEffect(() => subscribeFavourites(user?.id, setFavourites), [user?.id]);
  useEffect(() => subscribeKitchens(setKitchens), []);
  useEffect(() => subscribeMeals(setMeals, kitchens), [kitchens]);

  const favouriteMeals = useMemo(() => meals.filter((meal) => favourites.includes(meal.id)), [meals, favourites]);

  return (
    <FlashList
      data={favouriteMeals}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Favourites</Text>
          <Text style={styles.subtitle}>Meals you have saved for fast reordering.</Text>
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>No favourites yet. Tap the heart on a meal to save it.</Text>}
      renderItem={({ item }) => (
        <Pressable style={styles.card} onPress={() => router.push(`/meal/${item.id}`)}>
          <Image source={{ uri: item.image }} style={styles.image} />
          <View style={styles.body}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.meta}>{item.kitchenName || 'Kitchen'} • ★ {item.rating.toFixed(1)}</Text>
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
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, backgroundColor: colors.background, flexGrow: 1 },
  header: { marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '900', color: colors.charcoal },
  subtitle: { color: colors.muted, marginTop: 8 },
  empty: { color: colors.muted, padding: 24, textAlign: 'center' },
  card: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, marginBottom: 12, overflow: 'hidden' },
  image: { width: 106, minHeight: 124, backgroundColor: colors.border },
  body: { flex: 1, padding: 12 },
  name: { fontSize: 17, fontWeight: '900', color: colors.charcoal },
  meta: { color: colors.muted, marginTop: 5 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  price: { fontWeight: '900', color: colors.charcoal },
  button: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  buttonText: { color: '#fff', fontWeight: '900' },
});
