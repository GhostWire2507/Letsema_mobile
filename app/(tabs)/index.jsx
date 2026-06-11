import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { rankWhatsGoodToday, subscribeKitchens, subscribeMeals, subscribeSpecials } from '../../firestoreService';
import { useCartStore } from '../../cartStore';
import { radii } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useThemeColors } from '../../contexts/ThemeContext';
import FoodCard from '../../components/FoodCard';
import SkeletonCard from '../../components/SkeletonCard';
import EmptyState from '../../components/EmptyState';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [kitchens, setKitchens] = useState([]);
  const [meals, setMeals] = useState([]);
  const [specials, setSpecials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const addItem = useCartStore((state) => state.addItem);

  useEffect(() => {
    const unsubscribeKitchens = subscribeKitchens((items) => {
      setKitchens(items);
      setIsLoading(false);
    });
    return unsubscribeKitchens;
  }, []);

  useEffect(() => subscribeMeals(setMeals, kitchens), [kitchens]);
  useEffect(() => subscribeSpecials(setSpecials, meals, kitchens), [meals, kitchens]);

  const rankedMeals = useMemo(() => rankWhatsGoodToday(meals, specials).slice(0, 12), [meals, specials]);
  const listData = isLoading ? Array.from({ length: 6 }, (_, index) => ({ id: `home-skeleton-${index}`, skeleton: true })) : rankedMeals;
  const featuredKitchens = useMemo(() => kitchens.filter((kitchen) => kitchen.status === 'active').slice(0, 4), [kitchens]);

  return (
    <FlashList
      data={listData}
      numColumns={2}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View>
          {user ? (
            <View style={styles.welcome}>
              <Text style={styles.welcomeText}>Welcome back, {user.name || 'Letsema user'}</Text>
              <Text style={styles.welcomeMeta}>{String(user.role || 'customer').replaceAll('_', ' ')}</Text>
            </View>
          ) : null}
          <View style={styles.hero}>
            <Text style={styles.brand}>Letsema</Text>
            <Text style={styles.heroTitle}>Authentic home cooking delivered to you</Text>
            <Text style={styles.heroCopy}>
              Connect with local home cooks and enjoy traditional meals made with care, heritage, and community.
            </Text>
            <View style={styles.heroActions}>
              <Pressable style={styles.heroPrimary} onPress={() => router.push('/(tabs)/explore')}>
                <Text style={styles.heroPrimaryText}>Order now</Text>
              </Pressable>
              <Pressable style={styles.heroSecondary} onPress={() => router.push('/(auth)/register')}>
                <Text style={styles.heroSecondaryText}>Become a kitchen partner</Text>
              </Pressable>
            </View>
          </View>
          <View style={styles.featureRow}>
            {[
              ['Authentic', 'Family recipes and local cooks'],
            ].map(([title, copy]) => (
              <View key={title} style={styles.featureCard}>
                <Text style={styles.featureTitle}>{title}</Text>
                <Text style={styles.featureCopy}>{copy}</Text>
              </View>
            ))}
          </View>
          {featuredKitchens.length ? (
            <View style={styles.kitchenStrip}>
              <View style={styles.sectionRow}>
                <Text style={styles.sectionTitle}>Meet our kitchen partners</Text>
                <Pressable onPress={() => router.push('/(tabs)/kitchens')}>
                  <Text style={styles.sectionLink}>View all</Text>
                </Pressable>
              </View>
              {featuredKitchens.map((kitchen) => (
                <Pressable key={kitchen.id} style={styles.kitchenCard} onPress={() => router.push(`/kitchen/${kitchen.id}`)}>
                  <Image source={{ uri: kitchen.avatar || kitchen.logo || kitchen.bannerImage }} style={styles.kitchenAvatar} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.kitchenName}>{kitchen.name}</Text>
                    <Text style={styles.kitchenMeta}>{kitchen.city || kitchen.address || 'Lesotho'} • ★ {Number(kitchen.rating || 0).toFixed(1)}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : null}
          <View style={styles.header}>
            <Text style={styles.eyebrow}>What&apos;s good today</Text>
            <Text style={styles.title}>Fresh meals near you</Text>
            <Text style={styles.subtitle}>Ranked by specials, ratings, orders, and price.</Text>
          </View>
        </View>
      }
      ListEmptyComponent={
        <EmptyState title="No meals yet" message="Fresh local meals will appear here as kitchens publish their menus." />
      }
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
  content: { padding: 10, paddingBottom: 32, backgroundColor: colors.background },
  welcome: { marginHorizontal: 6, marginTop: 48, marginBottom: 10, backgroundColor: colors.primarySoft, borderRadius: radii.lg, padding: 12 },
  welcomeText: { color: colors.primaryDark, fontWeight: '900' },
  welcomeMeta: { color: colors.primary, marginTop: 3, textTransform: 'capitalize' },
  hero: { marginHorizontal: 6, marginTop: 48, backgroundColor: colors.primarySoft, borderRadius: radii.xl, padding: 18, borderWidth: 1, borderColor: colors.border },
  brand: { color: colors.primary, fontWeight: '900', marginBottom: 8 },
  heroTitle: { fontSize: 32, lineHeight: 38, fontWeight: '900', color: colors.text },
  heroCopy: { color: colors.muted, lineHeight: 22, marginTop: 10 },
  heroActions: { gap: 10, marginTop: 16 },
  heroPrimary: { backgroundColor: colors.primary, borderRadius: radii.md, paddingVertical: 13, alignItems: 'center' },
  heroPrimaryText: { color: '#fff', fontWeight: '900' },
  heroSecondary: { borderWidth: 1, borderColor: colors.secondary, borderRadius: radii.md, paddingVertical: 13, alignItems: 'center', backgroundColor: colors.surface },
  heroSecondaryText: { color: colors.secondary, fontWeight: '900' },
  featureRow: { gap: 10, marginTop: 14, marginHorizontal: 6 },
  featureCard: { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: 14 },
  featureTitle: { color: colors.text, fontSize: 16, fontWeight: '900' },
  featureCopy: { color: colors.muted, marginTop: 5, lineHeight: 20 },
  kitchenStrip: { marginTop: 22, marginHorizontal: 6 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle: { fontSize: 20, fontWeight: '900', color: colors.text },
  sectionLink: { color: colors.secondary, fontWeight: '900' },
  kitchenCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: 12, marginBottom: 10 },
  kitchenAvatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.border },
  kitchenName: { color: colors.text, fontWeight: '900' },
  kitchenMeta: { color: colors.muted, marginTop: 4 },
  header: { paddingTop: 56, paddingBottom: 18, paddingHorizontal: 6 },
  eyebrow: { color: colors.primary, fontSize: 13, fontWeight: '700', marginBottom: 6 },
  title: { fontSize: 30, fontWeight: '900', color: colors.text },
  subtitle: { fontSize: 15, color: colors.muted, marginTop: 8 },
  });
}
