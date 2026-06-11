import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';

import { useAuth } from '../../contexts/AuthContext';
import { useThemeColors } from '../../contexts/ThemeContext';

export default function AddressesScreen() {
  const { user, updateUser } = useAuth();
  const colors = useThemeColors();
  const styles = createStyles(colors);
  const [address, setAddress] = useState(user?.address || '');
  const [isLocating, setIsLocating] = useState(false);

  const saveAddress = async () => {
    try {
      await updateUser({ address });
      Alert.alert('Address saved', 'Your delivery address has been updated.');
    } catch (error) {
      Alert.alert('Could not save address', error.message || 'Please try again.');
    }
  };

  const useCurrentLocation = async () => {
    setIsLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Location denied', 'Enable location permissions to use current location.');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      await updateUser({
        currentLocation: {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        },
      });
      Alert.alert('Location saved', 'Your current coordinates were saved for delivery estimates.');
    } catch (error) {
      Alert.alert('Could not get location', error.message || 'Please try again.');
    } finally {
      setIsLocating(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Addresses</Text>
      <Text style={styles.subtitle}>Keep delivery details mobile-safe and tied to your existing Firebase user profile.</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Delivery address</Text>
        <TextInput
          value={address}
          onChangeText={setAddress}
          placeholder="Street, area, city"
          placeholderTextColor={colors.subtle}
          style={styles.input}
          multiline
        />
        <Pressable style={styles.primaryButton} onPress={saveAddress}>
          <Text style={styles.primaryText}>Save address</Text>
        </Pressable>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Current location</Text>
        <Text style={styles.copy}>Use GPS for distance-based kitchen discovery and delivery estimates.</Text>
        <Pressable style={styles.secondaryButton} onPress={useCurrentLocation} disabled={isLocating}>
          <Text style={styles.secondaryText}>{isLocating ? 'Locating...' : 'Use current location'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 56, backgroundColor: colors.background },
  title: { fontSize: 28, fontWeight: '900', color: colors.text },
  subtitle: { color: colors.muted, marginTop: 8, marginBottom: 16, lineHeight: 21 },
  card: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12 },
  label: { fontWeight: '900', color: colors.text, marginBottom: 8 },
  input: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt, color: colors.text, borderRadius: 8, padding: 12, minHeight: 90, textAlignVertical: 'top', marginBottom: 12 },
  primaryButton: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 13, alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '900' },
  copy: { color: colors.muted, lineHeight: 20, marginBottom: 12 },
  secondaryButton: { borderWidth: 1, borderColor: colors.secondary, borderRadius: 8, paddingVertical: 13, alignItems: 'center' },
  secondaryText: { color: colors.secondary, fontWeight: '900' },
});
}
