import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../../contexts/AuthContext';
import { useThemeColors } from '../../contexts/ThemeContext';
import { UserRole } from '../../types';

import AdminDashboard from '../admin-dashboard';
import CustomerDashboard from '../customer-dashboard';
import KitchenDashboard from '../kitchen-dashboard';

export default function DashboardTab() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const role = user?.role;

  const renderForRole = () => {
    if (!user) {
      return (
        <View style={styles.center}>
          <Text style={styles.title}>Sign in required</Text>
          <Pressable style={styles.primaryBtn} onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.primaryBtnText}>Go to login</Text>
          </Pressable>
        </View>
      );
    }

    if (!role) {
      return (
        <View style={styles.center}>
          <Text style={styles.title}>Role not detected</Text>
          <Text style={styles.subtitle}>Please log out and log back in.</Text>
        </View>
      );
    }

    if (role === UserRole.CUSTOMER || role === 'customer') return <CustomerDashboard />;
    if (role === UserRole.KITCHEN_PARTNER || role === 'kitchen_partner') return <KitchenDashboard />;
    if (role === UserRole.DELIVERY_DRIVER || role === 'delivery_driver') return <KitchenDashboard asDriver />;
    if (role === UserRole.ADMIN || role === 'admin') return <AdminDashboard />;

    return (
      <View style={styles.center}>
        <Text style={styles.title}>Unknown role</Text>
        <Text style={styles.subtitle}>{String(role)}</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Dashboard</Text>
        <Text style={styles.headerSubtitle}>Your role-based overview</Text>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.subtitle}>Loading dashboard…</Text>
        </View>
      ) : (
        renderForRole()
      )}
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { paddingTop: 56, paddingHorizontal: 16, paddingBottom: 10 },
    headerTitle: { fontSize: 28, fontWeight: '900', color: colors.text },
    headerSubtitle: { color: colors.muted, marginTop: 6 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
    title: { fontSize: 20, fontWeight: '900', color: colors.text, textAlign: 'center' },
    subtitle: { color: colors.muted, marginTop: 8, textAlign: 'center' },
    primaryBtn: { marginTop: 16, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 18, minWidth: 180, alignItems: 'center' },
    primaryBtnText: { color: '#fff', fontWeight: '900' },
  });
}

