import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../contexts/AuthContext';
import { useCartStore } from '../../cartStore';
import {
  addMealReview,
  collectionNames,
  getDocument,
  setFavourite,
  subscribeFavourites,
  subscribeMealReviews,
} from '../../firestoreService';
import { colors, money } from '../../constants/theme';

export default function MealDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const addItem = useCartStore((state) => state.addItem);
  const [meal, setMeal] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  useEffect(() => {
    let mounted = true;
    getDocument(collectionNames.meals, id).then((value) => {
      if (mounted) setMeal(value);
    });
    return () => {
      mounted = false;
    };
  }, [id]);

  useEffect(() => subscribeMealReviews(id, setReviews), [id]);
  useEffect(() => subscribeFavourites(user?.id, setFavourites), [user?.id]);

  const isFavourite = favourites.includes(id);
  const reviewAverage = useMemo(() => {
    if (!reviews.length) return meal?.rating || 0;
    return reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0) / reviews.length;
  }, [reviews, meal?.rating]);

  const submitReview = async () => {
    try {
      await addMealReview(id, user, rating, comment);
      setComment('');
      setRating(5);
    } catch (error) {
      Alert.alert('Review not saved', error.message || 'Please try again.');
    }
  };

  if (!meal) {
    return (
      <View style={styles.loading}>
        <Text style={styles.muted}>Loading meal...</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: meal.name }} />
      <FlashList
        data={reviews}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View>
            <Image source={{ uri: meal.image }} style={styles.hero} />
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{meal.name}</Text>
                <Text style={styles.meta}>{meal.kitchenName || 'Kitchen'} • {meal.category || 'Traditional'}</Text>
              </View>
              <Pressable
                style={[styles.iconButton, isFavourite && styles.iconButtonActive]}
                onPress={() => setFavourite(user?.id, id, !isFavourite)}
              >
                <Ionicons name={isFavourite ? 'heart' : 'heart-outline'} size={22} color={isFavourite ? '#fff' : colors.primary} />
              </Pressable>
            </View>
            <Text style={styles.description}>{meal.description || 'Fresh homemade meal prepared by a Letsema kitchen partner.'}</Text>
            <View style={styles.stats}>
              <Text style={styles.stat}>★ {reviewAverage.toFixed(1)} ({reviews.length || meal.reviewCount || 0})</Text>
              <Text style={styles.stat}>{meal.preparationTime || 30} min</Text>
              <Text style={styles.stat}>{money(meal.price)}</Text>
            </View>
            <View style={styles.actions}>
              <Pressable style={styles.secondaryButton} onPress={() => router.push(`/kitchen/${meal.kitchenId || meal.kitchenPartnerId}`)}>
                <Text style={styles.secondaryButtonText}>View kitchen</Text>
              </Pressable>
              <Pressable style={styles.primaryButton} onPress={() => addItem(meal)}>
                <Text style={styles.primaryButtonText}>Add to cart</Text>
              </Pressable>
            </View>
            <View style={styles.reviewForm}>
              <Text style={styles.sectionTitle}>Write a review</Text>
              <View style={styles.ratingRow}>
                {[1, 2, 3, 4, 5].map((value) => (
                  <Pressable key={value} onPress={() => setRating(value)}>
                    <Ionicons name={value <= rating ? 'star' : 'star-outline'} size={24} color={colors.accent} />
                  </Pressable>
                ))}
              </View>
              <TextInput
                value={comment}
                onChangeText={setComment}
                placeholder="Share what stood out"
                style={styles.input}
                multiline
              />
              <Pressable style={styles.primaryButton} onPress={submitReview}>
                <Text style={styles.primaryButtonText}>Submit review</Text>
              </Pressable>
            </View>
            <Text style={styles.sectionTitle}>Reviews</Text>
          </View>
        }
        ListEmptyComponent={<Text style={styles.muted}>No reviews yet.</Text>}
        renderItem={({ item }) => (
          <View style={styles.reviewCard}>
            <Text style={styles.reviewName}>{item.userName || 'Customer'} • ★ {Number(item.rating || 0).toFixed(1)}</Text>
            <Text style={styles.reviewText}>{item.comment || 'No comment added.'}</Text>
          </View>
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  content: { backgroundColor: colors.background, paddingBottom: 32 },
  hero: { width: '100%', height: 280, backgroundColor: colors.border },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 16, paddingBottom: 8 },
  title: { fontSize: 28, fontWeight: '900', color: colors.charcoal },
  meta: { color: colors.muted, marginTop: 6 },
  iconButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  iconButtonActive: { backgroundColor: colors.primary },
  description: { paddingHorizontal: 16, color: '#404040', lineHeight: 22 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 16 },
  stat: { backgroundColor: colors.primarySoft, color: colors.primaryDark, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 16 },
  primaryButton: { flex: 1, backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 13, alignItems: 'center' },
  primaryButtonText: { color: '#fff', fontWeight: '900' },
  secondaryButton: { flex: 1, borderWidth: 1, borderColor: colors.secondary, borderRadius: 8, paddingVertical: 13, alignItems: 'center' },
  secondaryButtonText: { color: colors.secondary, fontWeight: '900' },
  reviewForm: { backgroundColor: colors.surface, margin: 16, padding: 14, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: colors.charcoal, marginHorizontal: 16, marginBottom: 10 },
  ratingRow: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  input: { minHeight: 86, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, textAlignVertical: 'top', marginBottom: 12 },
  muted: { color: colors.muted, textAlign: 'center', padding: 18 },
  reviewCard: { marginHorizontal: 16, marginBottom: 10, backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14 },
  reviewName: { fontWeight: '900', color: colors.charcoal },
  reviewText: { color: '#404040', marginTop: 6, lineHeight: 20 },
});
