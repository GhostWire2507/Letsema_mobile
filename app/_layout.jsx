import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { ThemeProvider, useThemeColors } from '../contexts/ThemeContext';
import { useCartStore } from '../cartStore';
import LaunchAnimation from '../components/LaunchAnimation';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootLayoutNav() {
  const { user, isLoading } = useAuth();
  const colors = useThemeColors();
  const segments = useSegments();
  const router = useRouter();
  const setActiveCartOwner = useCartStore((state) => state.setActiveOwner);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  useEffect(() => {
    setActiveCartOwner(user?.id || user?.uid || 'guest');
  }, [setActiveCartOwner, user?.id, user?.uid]);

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
      router.replace('/(tabs)/dashboard');
    } else if (user && roleRoutes[route] && user.role !== roleRoutes[route]) {
      router.replace('/(tabs)');
    }
  }, [user, isLoading, segments, router]);

  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      </Stack>
      <LaunchAnimation />
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RootLayoutNav />
      </AuthProvider>
    </ThemeProvider>
  );
}
