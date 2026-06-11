import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { useCartStore } from '../../cartStore';
import { collectionNames, getDocument, subscribeKitchenMeals } from '../../firestoreService';
import { money } from '../../constants/theme';
import { useThemeColors } from '../../contexts/ThemeContext';

export default function KitchenProfileScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const [kitchen, setKitchen] = useState(null);
  const [meals, setMeals] = useState([]);
  const colors = useThemeColors();
  const styles = createStyles(colors);

  useEffect(() => {
    let mounted = true;
    getDocument(collectionNames.kitchens, id).then((value) => {
      if (mounted) setKitchen(value);
    });
    return () => {
      mounted = false;
    };
  }, [id]);

  useEffect(() => subscribeKitchenMeals(id, setMeals), [id]);

  const rating = useMemo(() => Number(kitchen?.rating || 0).toFixed(1), [kitchen?.rating]);

  return (
    <>
      <Stack.Screen options={{ title: kitchen?.name || 'Kitchen' }} />
      <FlashList
        data={meals}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View>
            <Image source={{ uri: kitchen?.bannerImage || kitchen?.avatar }} style={styles.banner} />
            <View style={styles.header}>
              <Text style={styles.title}>{kitchen?.name || 'Kitchen'}</Text>
              <Text style={styles.meta}>{kitchen?.city || kitchen?.district || 'Lesotho'} • ★ {rating}</Text>
              <Text style={styles.description}>{kitchen?.description || kitchen?.bio || 'Local kitchen partner sharing authentic meals.'}</Text>
              <View style={styles.stats}>
                <Text style={styles.stat}>{meals.length} dishes</Text>
                <Text style={styles.stat}>{kitchen?.isOpen !== false ? 'Open today' : 'Closed'}</Text>
                <Text style={styles.stat}>{kitchen?.openingHours || '30-45 min'}</Text>
              </View>
            </View>
            <Text style={styles.sectionTitle}>Menu</Text>
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>No meals listed yet.</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => router.push(`/meal/${item.id}`)}>
            <Image source={{ uri: item.image }} style={styles.image} />
            <View style={styles.body}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>{item.category} • {item.preparationTime} min</Text>
              <View style={styles.row}>
                <Text style={styles.price}>{money(item.price)}</Text>
                <Pressable style={styles.addButton} onPress={() => addItem(item)}>
                  <Text style={styles.addText}>Add</Text>
                </Pressable>
              </View>
            </View>
          </Pressable>
        )}
      />
    </>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  content: { backgroundColor: colors.background, paddingBottom: 32 },
  banner: { width: '100%', height: 220, backgroundColor: colors.surfaceAlt },
  header: { padding: 16 },
  title: { fontSize: 28, fontWeight: '900', color: colors.text },
  meta: { color: colors.muted, marginTop: 6 },
  description: { color: colors.subtle, lineHeight: 21, marginTop: 10 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  stat: { backgroundColor: colors.secondarySoft, color: colors.secondary, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, fontWeight: '800' },
  sectionTitle: { color: colors.text, fontSize: 20, fontWeight: '900', marginHorizontal: 16, marginBottom: 10 },
  empty: { color: colors.muted, padding: 24, textAlign: 'center' },
  card: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 12, backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  image: { width: 108, minHeight: 126, backgroundColor: colors.surfaceAlt },
  body: { flex: 1, padding: 12 },
  name: { fontSize: 17, fontWeight: '900', color: colors.text },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  price: { fontWeight: '900', color: colors.text },
  addButton: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  addText: { color: '#fff', fontWeight: '900' },
});
}
