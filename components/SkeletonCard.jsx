import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { radii } from '../constants/theme';
import { useThemeColors } from '../contexts/ThemeContext';

export default function SkeletonCard() {
  const colors = useThemeColors();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 600, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 600, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  const styles = createStyles(colors);

  return (
    <Animated.View style={[styles.card, { opacity }]}>
      <View style={styles.image} />
      <View style={styles.lineWide} />
      <View style={styles.line} />
      <View style={styles.footer} />
    </Animated.View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    card: { flex: 1, minHeight: 244, margin: 6, borderRadius: radii.xl, backgroundColor: colors.surface, padding: 12, borderWidth: 1, borderColor: colors.border },
    image: { height: 136, borderRadius: radii.lg, backgroundColor: colors.surfaceAlt, marginBottom: 14 },
    lineWide: { height: 14, width: '88%', borderRadius: 8, backgroundColor: colors.surfaceAlt, marginBottom: 8 },
    line: { height: 12, width: '62%', borderRadius: 8, backgroundColor: colors.surfaceAlt },
    footer: { height: 28, width: '44%', borderRadius: 14, backgroundColor: colors.surfaceAlt, marginTop: 'auto' },
  });
}
