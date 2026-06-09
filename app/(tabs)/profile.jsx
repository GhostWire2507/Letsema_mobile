import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useAuth } from '../../contexts/AuthContext';
import { colors } from '../../constants/theme';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      Alert.alert('Logout failed', error.message || 'Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile</Text>
      <View style={styles.card}>
        <Text style={styles.name}>{user?.name || 'Letsema user'}</Text>
        <Text style={styles.meta}>{user?.email || 'No email available'}</Text>
        <Text style={styles.badge}>{String(user?.role || 'member').replaceAll('_', ' ')}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Migration status</Text>
        <Text style={styles.copy}>Authentication, shared Firebase data, browse, cart, checkout, orders, and profile are now native Expo surfaces.</Text>
      </View>
      <View style={styles.grid}>
        <Pressable style={styles.shortcut} onPress={() => router.push('/(tabs)/favourites')}>
          <Text style={styles.shortcutTitle}>Favourites</Text>
          <Text style={styles.shortcutCopy}>Saved meals</Text>
        </Pressable>
        <Pressable style={styles.shortcut} onPress={() => router.push('/(tabs)/addresses')}>
          <Text style={styles.shortcutTitle}>Addresses</Text>
          <Text style={styles.shortcutCopy}>Delivery details</Text>
        </Pressable>
        <Pressable style={styles.shortcut} onPress={() => router.push('/(tabs)/price-discovery')}>
          <Text style={styles.shortcutTitle}>Prices</Text>
          <Text style={styles.shortcutCopy}>Compare meals</Text>
        </Pressable>
        <Pressable style={styles.shortcut} onPress={() => router.push('/(tabs)/specials')}>
          <Text style={styles.shortcutTitle}>Specials</Text>
          <Text style={styles.shortcutCopy}>Daily deals</Text>
        </Pressable>
      </View>
      <Pressable style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 56, backgroundColor: colors.background },
  title: { fontSize: 28, fontWeight: '800', color: colors.charcoal, marginBottom: 14 },
  card: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 12 },
  name: { fontSize: 20, fontWeight: '900', color: colors.charcoal },
  meta: { color: '#666', marginTop: 6 },
  badge: { alignSelf: 'flex-start', backgroundColor: colors.primary, color: '#fff', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, marginTop: 12, overflow: 'hidden', textTransform: 'capitalize', fontWeight: '800' },
  sectionTitle: { fontSize: 17, fontWeight: '900', marginBottom: 8 },
  copy: { color: '#555', lineHeight: 21 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  shortcut: { width: '48%', backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14 },
  shortcutTitle: { color: colors.charcoal, fontWeight: '900' },
  shortcutCopy: { color: colors.muted, marginTop: 4, fontSize: 12 },
  logoutButton: { backgroundColor: colors.error, borderRadius: 8, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  logoutText: { color: '#fff', fontWeight: '900', fontSize: 16 },
});
