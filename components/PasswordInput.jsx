import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useState } from 'react';

import { useThemeColors } from '../contexts/ThemeContext';

export default function PasswordInput({ style, inputStyle, ...props }) {
  const [isVisible, setIsVisible] = useState(false);
  const colors = useThemeColors();

  return (
    <View style={[styles.wrap, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>
      <TextInput
        {...props}
        secureTextEntry={!isVisible}
        style={[styles.input, { color: colors.text }, inputStyle]}
        placeholderTextColor={props.placeholderTextColor || colors.subtle}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isVisible ? 'Hide password' : 'Show password'}
        hitSlop={10}
        style={styles.iconButton}
        onPress={() => setIsVisible((value) => !value)}
      >
        <Ionicons name={isVisible ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.muted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 10,
    marginBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    paddingLeft: 15,
    paddingRight: 8,
    fontSize: 16,
  },
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
