import React, { useState } from 'react';
import {
  Alert,
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView
} from 'react-native';
import { useRouter } from 'expo-router';

import { useAuth } from '../../contexts/AuthContext';
import { useThemeColors } from '../../contexts/ThemeContext';
import PasswordInput from '../../components/PasswordInput';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const { login, loginWithGoogle, resetPassword, isLoading } = useAuth();
  const colors = useThemeColors();
  const styles = createStyles(colors);
  const router = useRouter();

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    setError(null);
    const result = await login(email, password);
    if (!result.success) {
      setError(result.message || 'Login failed');
    }
    // Layout handles navigation on success via AuthContext state changes
  };

  const handleResetPassword = async () => {
    if (!email) {
      setError('Enter your email first');
      return;
    }

    try {
      await resetPassword(email);
      Alert.alert('Password reset sent', 'Check your email for reset instructions.');
    } catch (resetError) {
      setError(resetError.message || 'Could not send password reset email');
    }
  };

  const handleGoogleLogin = async () => {
    const result = await loginWithGoogle();
    if (!result.success) {
      Alert.alert('Google sign-in', result.message || 'Google sign-in is not available yet.');
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Welcome to Letsema</Text>
          <Text style={styles.subtitle}>Sign in to continue</Text>
        </View>

        <View style={styles.form}>
          {error && <Text style={styles.errorText}>{error}</Text>}
          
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

          <TouchableOpacity 
            style={styles.button} 
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Login</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.googleButton} onPress={handleGoogleLogin}>
            <Text style={styles.googleButtonText}>Continue with Google</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.linkButton} onPress={handleResetPassword}>
            <Text style={styles.secondaryLinkText}>Forgot password?</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkButton} onPress={() => router.push('/(auth)/register')}>
            <Text style={styles.linkText}>Create an account</Text>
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
  button: { backgroundColor: colors.primary, padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  googleButton: { borderWidth: 1, borderColor: colors.secondary, padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 12 },
  googleButtonText: { color: colors.secondary, fontSize: 16, fontWeight: 'bold' },
  errorText: { color: colors.error, marginBottom: 15, textAlign: 'center' },
  linkButton: { marginTop: 20, alignItems: 'center' },
  linkText: { color: colors.primaryDark, fontSize: 14 },
  secondaryLinkText: { color: colors.subtle, fontSize: 14, fontWeight: '600' }
});
}
