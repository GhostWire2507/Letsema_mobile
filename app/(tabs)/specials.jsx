import React, { useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useCartStore } from '../../cartStore';
import { subscribeKitchens, subscribeMeals, subscribeSpecials } from '../../firestoreService';
import { colors, money } from '../../constants/theme';

export default function SpecialsScreen() {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const [kitchens, setKitchens] = useState([]);
  const [meals, setMeals] = useState([]);
  const [specials, setSpecials] = useState([]);

  useEffect(() => subscribeKitchens(setKitchens), []);
  useEffect(() => subscribeMeals(setMeals, kitchens), [kitchens]);
  useEffect(() => subscribeSpecials(setSpecials, meals, kitchens), [meals, kitchens]);

  const activeSpecials = useMemo(() => specials.filter((special) => special.isActive), [specials]);

  return (
    <FlashList
      data={activeSpecials}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>{"Today's specials"}</Text>
          <Text style={styles.subtitle}>Discounts from local kitchens, tied to real menu items.</Text>
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>No active specials right now.</Text>}
      renderItem={({ item }) => {
        const meal = item.meal;
        const discounted = meal ? meal.price * (1 - item.discount / 100) : 0;
        return (
          <Pressable style={styles.card} onPress={() => meal && router.push(`/meal/${meal.id}`)}>
            <Image source={{ uri: item.image }} style={styles.image} />
            <View style={styles.body}>
              <Text style={styles.discount}>{item.discount}% off</Text>
              <Text style={styles.name}>{item.title}</Text>
              <Text style={styles.meta}>{item.kitchenName || 'Kitchen'} • {item.dayOfWeek}</Text>
              <View style={styles.row}>
                <Text style={styles.price}>{meal ? money(discounted) : 'Special'}</Text>
                {meal ? (
                  <Pressable style={styles.button} onPress={() => addItem({ ...meal, price: discounted })}>
                    <Text style={styles.buttonText}>Add</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </Pressable>
        );
      }}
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
  image: { width: 112, minHeight: 132, backgroundColor: colors.border },
  body: { flex: 1, padding: 12 },
  discount: { alignSelf: 'flex-start', backgroundColor: colors.accentSoft, color: '#80511E', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, fontWeight: '900', marginBottom: 8 },
  name: { fontSize: 17, fontWeight: '900', color: colors.charcoal },
  meta: { color: colors.muted, marginTop: 5 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  price: { fontWeight: '900', color: colors.primary },
  button: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  buttonText: { color: '#fff', fontWeight: '900' },
});
