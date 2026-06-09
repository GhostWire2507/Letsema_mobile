import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { rankWhatsGoodToday, subscribeKitchens, subscribeMeals, subscribeSpecials } from '../../firestoreService';
import { useCartStore } from '../../cartStore';
import { colors, money } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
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
  const featuredKitchens = useMemo(() => kitchens.filter((kitchen) => kitchen.status === 'active').slice(0, 4), [kitchens]);

  return (
    <FlashList
      data={rankedMeals}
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
              ['Made with love', 'Fresh food prepared with care'],
              ['Support local', 'Grow community food businesses'],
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
            <Text style={styles.eyebrow}>What is good today</Text>
            <Text style={styles.title}>Fresh meals near you</Text>
            <Text style={styles.subtitle}>Ranked by specials, ratings, orders, and price.</Text>
          </View>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          {isLoading ? <ActivityIndicator color="#3A7D44" /> : <Text style={styles.emptyText}>No meals found yet.</Text>}
        </View>
      }
      renderItem={({ item }) => (
        <Pressable style={styles.card} onPress={() => router.push(`/meal/${item.id}`)}>
          <Image source={{ uri: item.image }} style={styles.image} />
          <View style={styles.cardBody}>
            <Text style={styles.mealName}>{item.name}</Text>
            <Text style={styles.meta}>{item.kitchenName || 'Kitchen'} • {item.category}</Text>
            <Text style={styles.description} numberOfLines={2}>{item.description || 'Homemade meal from a Letsema kitchen.'}</Text>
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
  content: { padding: 16, paddingBottom: 32, backgroundColor: colors.background },
  welcome: { marginTop: 48, marginBottom: 10, backgroundColor: colors.primarySoft, borderRadius: 8, padding: 12 },
  welcomeText: { color: colors.primaryDark, fontWeight: '900' },
  welcomeMeta: { color: colors.primary, marginTop: 3, textTransform: 'capitalize' },
  hero: { marginTop: 48, backgroundColor: colors.primarySoft, borderRadius: 8, padding: 18, borderWidth: 1, borderColor: '#BCE5C6' },
  brand: { color: colors.primary, fontWeight: '900', marginBottom: 8 },
  heroTitle: { fontSize: 32, lineHeight: 38, fontWeight: '900', color: colors.charcoal },
  heroCopy: { color: '#404040', lineHeight: 22, marginTop: 10 },
  heroActions: { gap: 10, marginTop: 16 },
  heroPrimary: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 13, alignItems: 'center' },
  heroPrimaryText: { color: '#fff', fontWeight: '900' },
  heroSecondary: { borderWidth: 1, borderColor: colors.secondary, borderRadius: 8, paddingVertical: 13, alignItems: 'center', backgroundColor: colors.surface },
  heroSecondaryText: { color: colors.secondary, fontWeight: '900' },
  featureRow: { gap: 10, marginTop: 14 },
  featureCard: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14 },
  featureTitle: { color: colors.charcoal, fontSize: 16, fontWeight: '900' },
  featureCopy: { color: colors.muted, marginTop: 5, lineHeight: 20 },
  kitchenStrip: { marginTop: 22 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle: { fontSize: 20, fontWeight: '900', color: colors.charcoal },
  sectionLink: { color: colors.secondary, fontWeight: '900' },
  kitchenCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 12, marginBottom: 10 },
  kitchenAvatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.border },
  kitchenName: { color: colors.charcoal, fontWeight: '900' },
  kitchenMeta: { color: colors.muted, marginTop: 4 },
  header: { paddingTop: 56, paddingBottom: 18 },
  eyebrow: { color: colors.primary, fontSize: 13, fontWeight: '700', marginBottom: 6 },
  title: { fontSize: 30, fontWeight: '800', color: colors.charcoal },
  subtitle: { fontSize: 15, color: '#666', marginTop: 8 },
  empty: { padding: 24, alignItems: 'center' },
  emptyText: { color: '#666' },
  card: { backgroundColor: colors.surface, borderRadius: 8, marginBottom: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  image: { width: '100%', height: 170, backgroundColor: '#eee' },
  cardBody: { padding: 14 },
  mealName: { fontSize: 18, fontWeight: '800', color: colors.charcoal },
  meta: { color: '#777', marginTop: 4 },
  description: { color: '#444', marginTop: 8, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  price: { fontSize: 18, fontWeight: '800', color: '#111' },
  button: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 18, paddingVertical: 10 },
  buttonText: { color: '#fff', fontWeight: '800' },
});
