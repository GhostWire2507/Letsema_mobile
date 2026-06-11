import React, { memo, useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { money, radii } from '../constants/theme';
import { useThemeColors } from '../contexts/ThemeContext';
import AnimatedPressable from './AnimatedPressable';

function FoodCard({ meal, onOpen, onAdd, compact = false }) {
  const colors = useThemeColors();
  const styles = createStyles(colors);
  const [added, setAdded] = useState(false);
  const addScale = useRef(new Animated.Value(1)).current;
  const resetTimer = useRef(null);

  useEffect(() => () => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
  }, []);

  const handleAdd = () => {
    onAdd?.();
    setAdded(true);
    Animated.sequence([
      Animated.spring(addScale, {
        toValue: 1.2,
        friction: 5,
        tension: 180,
        useNativeDriver: true,
      }),
      Animated.spring(addScale, {
        toValue: 1,
        friction: 6,
        tension: 160,
        useNativeDriver: true,
      }),
    ]).start();
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setAdded(false), 900);
  };

  return (
    <AnimatedPressable style={styles.card} onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Open ${meal.name}`}>
      <View style={styles.imageWrap}>
        <Image
          source={{ uri: meal.image }}
          style={styles.image}
          contentFit="cover"
          transition={180}
          cachePolicy="memory-disk"
        />
        <View style={styles.ratingPill}>
          <Ionicons name="star" size={12} color={colors.accent} />
          <Text style={styles.ratingText}>{Number(meal.rating || meal.averageRating || 0).toFixed(1)}</Text>
        </View>
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>{meal.name}</Text>
        <Text style={styles.kitchen} numberOfLines={1}>{meal.kitchenName || 'Local kitchen'}</Text>
        {!compact && (
          <Text style={styles.meta} numberOfLines={1}>
            {meal.distanceLabel || `${meal.preparationTime || 30} min`} · {meal.isOpen === false ? 'Closed' : 'Available'}
          </Text>
        )}
        <View style={styles.footer}>
          <Text style={styles.price}>{money(meal.price)}</Text>
          <Pressable onPress={handleAdd} accessibilityRole="button" accessibilityLabel={`Add ${meal.name} to cart`}>
            <Animated.View style={[styles.addButton, added && styles.addButtonAdded, { transform: [{ scale: addScale }] }]}>
              <Ionicons name={added ? 'checkmark' : 'add'} size={18} color="#FFFFFF" />
            </Animated.View>
          </Pressable>
        </View>
      </View>
    </AnimatedPressable>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    card: {
      flex: 1,
      minHeight: 244,
      backgroundColor: colors.surface,
      borderRadius: radii.xl,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
      margin: 6,
      shadowColor: colors.shadow,
      shadowOpacity: colors.mode === 'light' ? 1 : 0,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
      elevation: colors.mode === 'light' ? 2 : 0,
    },
    imageWrap: { height: 146, backgroundColor: colors.surfaceAlt },
    image: { width: '100%', height: '100%' },
    ratingPill: {
      position: 'absolute',
      left: 10,
      bottom: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.mode === 'dark' ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)',
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 5,
    },
    ratingText: { color: colors.text, fontSize: 12, fontWeight: '900' },
    body: { flex: 1, padding: 12 },
    name: { minHeight: 40, color: colors.text, fontSize: 15, fontWeight: '800', lineHeight: 20 },
    kitchen: { color: colors.muted, marginTop: 5, fontSize: 12, fontWeight: '700' },
    meta: { color: colors.subtle, marginTop: 5, fontSize: 11 },
    footer: { marginTop: 'auto', paddingTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    price: { color: colors.text, fontSize: 15, fontWeight: '900' },
    addButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
    addButtonAdded: { backgroundColor: colors.success },
  });
}

export default memo(FoodCard);
