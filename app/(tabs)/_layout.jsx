import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/theme';

function tabIcon(name) {
  function TabBarIcon({ color, size }) {
    return <Ionicons name={name} size={size} color={color} />;
  }

  TabBarIcon.displayName = `TabBarIcon(${name})`;
  return TabBarIcon;
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: tabIcon('sparkles-outline') }} />
      <Tabs.Screen name="explore" options={{ title: 'Browse', tabBarIcon: tabIcon('search-outline') }} />
      <Tabs.Screen name="kitchens" options={{ title: 'Kitchens', tabBarIcon: tabIcon('storefront-outline') }} />
      <Tabs.Screen name="specials" options={{ title: 'Specials', tabBarIcon: tabIcon('pricetag-outline') }} />
      <Tabs.Screen name="cart" options={{ title: 'Cart', tabBarIcon: tabIcon('basket-outline') }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarIcon: tabIcon('receipt-outline') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('person-outline') }} />
      <Tabs.Screen name="seller" options={{ href: null }} />
      <Tabs.Screen name="driver" options={{ href: null }} />
      <Tabs.Screen name="admin" options={{ href: null }} />
      <Tabs.Screen name="menu" options={{ href: null }} />
      <Tabs.Screen name="add-meal" options={{ href: null }} />
      <Tabs.Screen name="favourites" options={{ href: null }} />
      <Tabs.Screen name="addresses" options={{ href: null }} />
      <Tabs.Screen name="price-discovery" options={{ href: null }} />
    </Tabs>
  );
}
