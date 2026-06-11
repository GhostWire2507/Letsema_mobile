import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { radii } from '../constants/theme';
import { useThemeColors } from '../contexts/ThemeContext';

export default function EmptyState({ title, message, icon = 'restaurant-outline' }) {
  const colors = useThemeColors();
  const styles = createStyles(colors);
  return (
    <View style={styles.wrap}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={28} color={colors.secondary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    wrap: { alignItems: 'center', justifyContent: 'center', padding: 28, margin: 12, borderRadius: radii.xl, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    iconWrap: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.secondarySoft, marginBottom: 12 },
    title: { color: colors.text, fontSize: 18, fontWeight: '900', textAlign: 'center' },
    message: { color: colors.muted, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  });
}
