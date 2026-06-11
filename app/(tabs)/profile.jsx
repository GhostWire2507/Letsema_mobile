import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { radii } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { theme, preference, toggleTheme, colors } = useTheme();
  const router = useRouter();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      Alert.alert('Logout failed', error.message || 'Please try again.');
    }
  };

  const goToLogin = () => router.push('/(auth)/login');
  const goToRegister = () => router.push('/(auth)/register');

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{user ? 'Profile' : 'Login'}</Text>
      {user ? (
        <View style={styles.card}>
          <Text style={styles.name}>{user.name || 'Letsema user'}</Text>
          <Text style={styles.meta}>{user.email || 'No email available'}</Text>
          <Text style={styles.badge}>{String(user.role || 'member').replace(/_/g, ' ')}</Text>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.name}>Welcome to Letsema</Text>
          <Text style={styles.meta}>Log in to checkout, review meals, save favourites, and open your dashboard.</Text>
          <View style={styles.authRow}>
            <Pressable style={styles.primaryButton} onPress={goToLogin}>
              <Text style={styles.primaryButtonText}>Log in</Text>
            </Pressable>
            <Pressable style={styles.secondaryButton} onPress={goToRegister}>
              <Text style={styles.secondaryButtonText}>Register</Text>
            </Pressable>
          </View>
        </View>
      )}
      <Pressable style={styles.themeCard} onPress={toggleTheme} accessibilityRole="button" accessibilityLabel="Toggle theme">
        <View>
          <Text style={styles.sectionTitle}>Theme</Text>
          <Text style={styles.copy}>{preference === 'system' ? `System (${theme})` : theme} mode</Text>
        </View>
        <View style={styles.themeIcon}>
          <Ionicons name={theme === 'dark' ? 'moon' : 'sunny'} size={22} color={colors.compareText} />
        </View>
      </Pressable>
      <View style={styles.grid}>
        {user ? (
          <Pressable style={styles.shortcut} onPress={() => router.push('/(tabs)/dashboard')}>
            <Text style={styles.shortcutTitle}>Dashboard</Text>
            <Text style={styles.shortcutCopy}>Your overview</Text>
          </Pressable>
        ) : null}
        <Pressable style={styles.shortcut} onPress={() => router.push('/(tabs)/kitchens')}>
          <Text style={styles.shortcutTitle}>Kitchens</Text>
          <Text style={styles.shortcutCopy}>Local partners</Text>
        </Pressable>
        <Pressable style={styles.shortcut} onPress={() => router.push('/(tabs)/specials')}>
          <Text style={styles.shortcutTitle}>Specials</Text>
          <Text style={styles.shortcutCopy}>Daily deals</Text>
        </Pressable>
        <Pressable style={styles.shortcut} onPress={() => router.push('/(tabs)/price-discovery')}>
          <Text style={styles.shortcutTitle}>Prices</Text>
          <Text style={styles.shortcutCopy}>Compare meals</Text>
        </Pressable>
        {user ? (
          <>
            <Pressable style={styles.shortcut} onPress={() => router.push('/(tabs)/orders')}>
              <Text style={styles.shortcutTitle}>Orders</Text>
              <Text style={styles.shortcutCopy}>Track delivery</Text>
            </Pressable>
            <Pressable style={styles.shortcut} onPress={() => router.push('/(tabs)/favourites')}>
              <Text style={styles.shortcutTitle}>Favourites</Text>
              <Text style={styles.shortcutCopy}>Saved meals</Text>
            </Pressable>
            <Pressable style={styles.shortcut} onPress={() => router.push('/(tabs)/addresses')}>
              <Text style={styles.shortcutTitle}>Addresses</Text>
              <Text style={styles.shortcutCopy}>Delivery details</Text>
            </Pressable>
          </>
        ) : null}
      </View>
      {user ? (
        <Pressable style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 56, backgroundColor: colors.background },
  title: { fontSize: 28, fontWeight: '900', color: colors.text, marginBottom: 14 },
  card: { backgroundColor: colors.surface, borderRadius: radii.xl, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 12 },
  name: { fontSize: 20, fontWeight: '900', color: colors.text },
  meta: { color: colors.muted, marginTop: 6 },
  badge: { alignSelf: 'flex-start', backgroundColor: colors.primary, color: '#fff', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 999, marginTop: 12, overflow: 'hidden', textTransform: 'capitalize', fontWeight: '800' },
  authRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  primaryButton: { flex: 1, backgroundColor: colors.primary, borderRadius: radii.lg, paddingVertical: 13, alignItems: 'center' },
  primaryButtonText: { color: '#fff', fontWeight: '900' },
  secondaryButton: { flex: 1, backgroundColor: colors.surfaceAlt, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, paddingVertical: 13, alignItems: 'center' },
  secondaryButtonText: { color: colors.text, fontWeight: '900' },
  sectionTitle: { fontSize: 17, fontWeight: '900', marginBottom: 8, color: colors.text },
  copy: { color: colors.muted, lineHeight: 21 },
  themeCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: radii.xl, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 12 },
  themeIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.compareBackground, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  shortcut: { width: '48%', backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: 14 },
  shortcutTitle: { color: colors.text, fontWeight: '900' },
  shortcutCopy: { color: colors.muted, marginTop: 4, fontSize: 12 },
  logoutButton: { backgroundColor: colors.error, borderRadius: radii.lg, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  logoutText: { color: '#fff', fontWeight: '900', fontSize: 16 },
  });
}
