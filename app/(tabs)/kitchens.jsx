import React, { useEffect, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { subscribeKitchens } from '../../firestoreService';
import { useThemeColors } from '../../contexts/ThemeContext';

export default function KitchensScreen() {
  const router = useRouter();
  const [kitchens, setKitchens] = useState([]);
  const colors = useThemeColors();
  const styles = createStyles(colors);

  useEffect(() => subscribeKitchens(setKitchens), []);

  return (
    <FlashList
      data={kitchens}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Kitchens</Text>
          <Text style={styles.subtitle}>Discover active home kitchens connected to Letsema.</Text>
        </View>
      }
      ListEmptyComponent={<Text style={styles.emptyText}>No kitchens found yet.</Text>}
      renderItem={({ item }) => (
        <Pressable style={styles.card} onPress={() => router.push(`/kitchen/${item.id}`)}>
          <Image source={{ uri: item.bannerImage }} style={styles.banner} />
          <View style={styles.body}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.meta}>{item.city || item.district || 'Lesotho'} • {item.openingHours}</Text>
            <Text style={styles.description} numberOfLines={2}>{item.description || 'Local kitchen preparing fresh meals.'}</Text>
            <View style={styles.stats}>
              <Text style={styles.stat}>Rating {item.rating.toFixed(1)}</Text>
              <Text style={styles.stat}>{item.mealCount} meals</Text>
              <Text style={styles.stat}>{item.isOpen ? 'Open' : 'Closed'}</Text>
            </View>
          </View>
        </Pressable>
      )}
    />
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, backgroundColor: colors.background },
  header: { marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  subtitle: { color: colors.muted, marginTop: 8, lineHeight: 20 },
  emptyText: { color: colors.muted, padding: 24, textAlign: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, marginBottom: 14 },
  banner: { width: '100%', height: 140, backgroundColor: colors.surfaceAlt },
  body: { padding: 14 },
  name: { fontSize: 19, fontWeight: '800', color: colors.text },
  meta: { color: colors.muted, marginTop: 4 },
  description: { color: colors.subtle, marginTop: 8, lineHeight: 20 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  stat: { backgroundColor: colors.surfaceAlt, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, color: colors.text, fontWeight: '700' },
});
}
