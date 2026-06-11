import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { useAuth } from '../../contexts/AuthContext';
import { useThemeColors } from '../../contexts/ThemeContext';
import PasswordInput from '../../components/PasswordInput';
import { UserRole } from '../../types';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState(UserRole.CUSTOMER);
  const [error, setError] = useState(null);
  const { register, isLoading } = useAuth();
  const colors = useThemeColors();
  const styles = createStyles(colors);
  const router = useRouter();

  const handleRegister = async () => {
    if (!name || !email || !password) {
      setError('Please fill in all fields');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setError(null);
    const result = await register({ name, email, password, role });
    if (!result.success) {
      setError(result.message || 'Registration failed');
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Create account</Text>
          <Text style={styles.subtitle}>Join Letsema to continue</Text>
        </View>

        <View style={styles.form}>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <TextInput style={styles.input} placeholder="Name" placeholderTextColor={colors.subtle} value={name} onChangeText={setName} />
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor={colors.subtle}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <PasswordInput
            style={styles.passwordInput}
            placeholder="Password"
            placeholderTextColor={colors.subtle}
            value={password}
            onChangeText={setPassword}
          />
          <PasswordInput
            style={styles.passwordInput}
            placeholder="Confirm password"
            placeholderTextColor={colors.subtle}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />
          <View style={styles.roleGroup}>
            {[
              { label: 'Customer', value: UserRole.CUSTOMER },
              { label: 'Kitchen Partner', value: UserRole.KITCHEN_PARTNER },
              { label: 'Driver', value: UserRole.DELIVERY_DRIVER },
            ].map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[styles.roleButton, role === option.value && styles.roleButtonActive]}
                onPress={() => setRole(option.value)}
              >
                <Text style={[styles.roleText, role === option.value && styles.roleTextActive]}>{option.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={isLoading}>
            {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign Up</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkButton} onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.linkText}>Already have an account? Login</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.linkButton} onPress={() => router.replace('/(tabs)')}>
            <Text style={styles.secondaryLinkText}>Browse meals first</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { flexGrow: 1, padding: 20, justifyContent: 'center' },
  header: { marginBottom: 40, alignItems: 'center' },
  title: { fontSize: 28, fontWeight: 'bold', color: colors.text },
  subtitle: { fontSize: 16, color: colors.muted, marginTop: 8 },
  form: { width: '100%' },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, color: colors.text, padding: 15, borderRadius: 10, marginBottom: 15, fontSize: 16 },
  passwordInput: { marginBottom: 15 },
  roleGroup: { gap: 8, marginBottom: 15 },
  roleButton: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 13, backgroundColor: colors.surface },
  roleButtonActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  roleText: { color: colors.muted, fontWeight: '700', textAlign: 'center' },
  roleTextActive: { color: colors.primaryDark },
  button: { backgroundColor: colors.primary, padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  errorText: { color: colors.error, marginBottom: 15, textAlign: 'center' },
  linkButton: { marginTop: 20, alignItems: 'center' },
  linkText: { color: colors.primaryDark, fontSize: 14 },
  secondaryLinkText: { color: colors.subtle, fontSize: 14, fontWeight: '600' },
});
}
