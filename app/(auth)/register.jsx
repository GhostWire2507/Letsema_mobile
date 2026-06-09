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
import { UserRole } from '../../types';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(UserRole.CUSTOMER);
  const [error, setError] = useState(null);
  const { register, isLoading } = useAuth();
  const router = useRouter();

  const handleRegister = async () => {
    if (!name || !email || !password) {
      setError('Please fill in all fields');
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

          <TextInput style={styles.input} placeholder="Name" value={name} onChangeText={setName} />
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollContent: { flexGrow: 1, padding: 20, justifyContent: 'center' },
  header: { marginBottom: 40, alignItems: 'center' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#1A1A1A' },
  subtitle: { fontSize: 16, color: '#666', marginTop: 8 },
  form: { width: '100%' },
  input: { backgroundColor: '#F5F5F5', padding: 15, borderRadius: 10, marginBottom: 15, fontSize: 16 },
  roleGroup: { gap: 8, marginBottom: 15 },
  roleButton: { borderWidth: 1, borderColor: '#E5E5E5', borderRadius: 10, padding: 13, backgroundColor: '#fff' },
  roleButtonActive: { borderColor: '#3A7D44', backgroundColor: '#DCF2E0' },
  roleText: { color: '#525252', fontWeight: '700', textAlign: 'center' },
  roleTextActive: { color: '#2D6536' },
  button: { backgroundColor: '#3A7D44', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  errorText: { color: '#EF4444', marginBottom: 15, textAlign: 'center' },
  linkButton: { marginTop: 20, alignItems: 'center' },
  linkText: { color: '#3A7D44', fontSize: 14 },
  secondaryLinkText: { color: '#737373', fontSize: 14, fontWeight: '600' },
});
