import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useEffect, useMemo, useRef } from 'react';
import { Animated, View } from 'react-native';

import { useCartStore } from '../../cartStore';
import { useAuth } from '../../contexts/AuthContext';
import { useThemeColors } from '../../contexts/ThemeContext';

function tabIcon(name) {
  function TabBarIcon({ color, size }) {
    return <Ionicons name={name} size={size} color={color} />;
  }

  TabBarIcon.displayName = `TabBarIcon(${name})`;
  return TabBarIcon;
}

function sumQuantities(items) {
  return items.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
}

function CartTabIcon({ color, size, badgeColor, badgeTextColor, navBgColor }) {
  const items = useCartStore((s) => s.items);
  const lastAddedId = useCartStore((s) => s.lastAddedId);
  const qty = useMemo(() => sumQuantities(items), [items]);

  const iconScale = useRef(new Animated.Value(1)).current;
  const bubbleOpacity = useRef(new Animated.Value(0)).current;
  const bubbleTranslateY = useRef(new Animated.Value(2)).current;
  const pulseTimeout = useRef(null);

  useEffect(() => {
    if (!lastAddedId) return;

    Animated.sequence([
      Animated.spring(iconScale, { toValue: 1.18, friction: 6, tension: 180, useNativeDriver: true }),
      Animated.spring(iconScale, { toValue: 1, friction: 5, tension: 160, useNativeDriver: true }),
    ]).start();

    bubbleOpacity.setValue(0);
    bubbleTranslateY.setValue(2);
    Animated.parallel([
      Animated.timing(bubbleOpacity, { toValue: 1, duration: 140, useNativeDriver: true }),
      Animated.spring(bubbleTranslateY, { toValue: 0, friction: 7, tension: 180, useNativeDriver: true }),
    ]).start();

    if (pulseTimeout.current) clearTimeout(pulseTimeout.current);
    pulseTimeout.current = setTimeout(() => {
      Animated.timing(bubbleOpacity, { toValue: 0, duration: 220, useNativeDriver: true }).start();
    }, 520);

    return () => {
      if (pulseTimeout.current) clearTimeout(pulseTimeout.current);
    };
  }, [lastAddedId, iconScale, bubbleOpacity, bubbleTranslateY]);


  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ transform: [{ scale: iconScale }] }}>
        <Ionicons name="basket-outline" size={size} color={color} />
      </Animated.View>

      {qty > 0 ? (
        <View
          style={{
            position: 'absolute',
            right: -6,
            top: -5,
            minWidth: 18,
            height: 18,
            paddingHorizontal: 5,
            borderRadius: 9,
            backgroundColor: badgeColor,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              backgroundColor: badgeColor,
              opacity: 0.98,
              position: 'absolute',
              left: 0,
              top: 0,
              right: 0,
              bottom: 0,
              borderRadius: 9,
            }}
          />
          <Animated.Text style={{ color: badgeTextColor, fontWeight: '900', fontSize: 11, zIndex: 1 }}>
            {qty > 99 ? '99+' : String(qty)}
          </Animated.Text>
        </View>
      ) : null}

      <Animated.View
        style={{
          position: 'absolute',
          top: -16,
          right: -10,
          opacity: bubbleOpacity,
          transform: [{ translateY: bubbleTranslateY }],
          backgroundColor: navBgColor,
          borderWidth: 1,
          borderColor: badgeColor,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 10,
        }}
      >
        <Animated.Text style={{ color: badgeColor, fontWeight: '900', fontSize: 10 }}>+1</Animated.Text>
      </Animated.View>
    </View>
  );
}

export default function TabLayout() {
  const { user } = useAuth();
  const colors = useThemeColors();
  const badgeColor = colors.success;
  const badgeTextColor = '#fff';
  const isSignedIn = Boolean(user);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.navActive,
        tabBarInactiveTintColor: colors.navInactive,
        tabBarStyle: {
          backgroundColor: colors.nav,
          borderTopColor: colors.border,
          minHeight: 66,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontWeight: '700' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: tabIcon('sparkles-outline') }} />
      <Tabs.Screen name="explore" options={{ title: 'Browse', tabBarIcon: tabIcon('search-outline') }} />
      <Tabs.Screen name="kitchens" options={{ href: null }} />
      <Tabs.Screen name="specials" options={{ href: null }} />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Cart',
          tabBarIcon: (props) => (
            <CartTabIcon
              {...props}
              badgeColor={badgeColor}
              badgeTextColor={badgeTextColor}
              navBgColor={colors.nav}
            />
          ),
        }}
      />
      <Tabs.Screen name="orders" options={{ href: null }} />
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: tabIcon('grid-outline'),
          href: isSignedIn ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: isSignedIn ? 'Profile' : 'Login',
          tabBarIcon: tabIcon(isSignedIn ? 'person-outline' : 'log-in-outline'),
        }}
      />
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
