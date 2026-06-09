import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { colors } from '../constants/theme';

function RootLayoutNav() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const group = segments[0];
    const route = group === '(tabs)' ? segments[1] || 'index' : segments[0] || 'index';
    const publicRoutes = new Set(['index', 'explore', 'kitchens', 'cooks', 'cook', 'specials', 'price-discovery', 'meal', 'kitchen']);
    const roleRoutes = {
      seller: 'kitchen_partner',
      menu: 'kitchen_partner',
      'add-meal': 'kitchen_partner',
      driver: 'delivery_driver',
      admin: 'admin',
    };
    const requiresAuth = !inAuthGroup && !publicRoutes.has(route);

    if (!user && requiresAuth) {
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      if (user.role === 'kitchen_partner') {
        router.replace('/(tabs)/seller');
      } else if (user.role === 'delivery_driver') {
        router.replace('/(tabs)/driver');
      } else if (user.role === 'admin') {
        router.replace('/(tabs)/admin');
      } else {
        router.replace('/(tabs)');
      }
    } else if (user && roleRoutes[route] && user.role !== roleRoutes[route]) {
      router.replace('/(tabs)');
    }
  }, [user, isLoading, segments, router]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}
