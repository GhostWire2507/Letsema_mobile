import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useAuth } from '../../contexts/AuthContext';
import { useCartStore } from '../../cartStore';
import { subscribeFavourites, subscribeKitchens, subscribeMeals } from '../../firestoreService';
import { useThemeColors } from '../../contexts/ThemeContext';
import FoodCard from '../../components/FoodCard';
import EmptyState from '../../components/EmptyState';

export default function FavouritesScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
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
      numColumns={2}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Favourites</Text>
          <Text style={styles.subtitle}>Meals you have saved for fast reordering.</Text>
        </View>
      }
      ListEmptyComponent={<EmptyState title="No favourites yet" message="Tap the heart on a meal to keep it close for fast reordering." icon="heart-outline" />}
      renderItem={({ item }) => (
        <FoodCard meal={item} onOpen={() => router.push(`/meal/${item.id}`)} onAdd={() => addItem(item)} />
      )}
    />
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  content: { padding: 10, paddingTop: 56, paddingBottom: 32, backgroundColor: colors.background, flexGrow: 1 },
  header: { marginBottom: 14, paddingHorizontal: 6 },
  title: { fontSize: 28, fontWeight: '900', color: colors.text },
  subtitle: { color: colors.muted, marginTop: 8 },
  });
}
