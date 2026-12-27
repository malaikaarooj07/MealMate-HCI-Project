
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { apiRequest, setAuthToken } from '../constants/api';

interface AuthResponse {
  token: string;
  expiresAt: string;
  user: {
    id: number;
    name: string;
    email: string;
  };
}

export default function LoginScreen() {
  const router = useRouter();

  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (isSignup && name.trim().length < 2) {
      Alert.alert('Required', 'Please enter your full name.');
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email.');
      return;
    }

    if (password.length < 6) {
      Alert.alert(
        'Invalid Password',
        'Password must contain at least 6 characters.'
      );
      return;
    }

    try {
      setLoading(true);

      const endpoint = isSignup
        ? '/api/auth/register'
        : '/api/auth/login';

      const body = isSignup
        ? {
            name: name.trim(),
            email: cleanEmail,
            password,
            dietaryPreferences: [],
          }
        : {
            email: cleanEmail,
            password,
          };

      const result = await apiRequest<AuthResponse>(endpoint, {
        method: 'POST',
        body,
      });

      if (!result.token) {
        throw new Error('Authentication token was not received.');
      }

      setAuthToken(result.token);

      Alert.alert(
        isSignup ? 'Account Created!' : 'Login Successful!',
        `Welcome ${result.user?.name || 'to MealMate'}!`,
        [
          {
            text: 'Continue',
            onPress: () => router.replace('/'),
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        'Authentication Failed',
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F6EF" />

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>

        <View style={styles.logoCircle}>
          <Text style={styles.logoIcon}>🍲</Text>
        </View>

        <Text style={styles.logo}>MealMate</Text>
        <Text style={styles.tagline}>Good food. Happy moments.</Text>

        <View style={styles.card}>
          <View style={styles.switchRow}>
            <TouchableOpacity
              style={[styles.switchButton, !isSignup && styles.activeSwitch]}
              onPress={() => setIsSignup(false)}
              disabled={loading}
            >
              <Text style={[styles.switchText, !isSignup && styles.activeText]}>
                Login
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.switchButton, isSignup && styles.activeSwitch]}
              onPress={() => setIsSignup(true)}
              disabled={loading}
            >
              <Text style={[styles.switchText, isSignup && styles.activeText]}>
                Sign Up
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.heading}>
            {isSignup ? 'Create Account' : 'Welcome Back!'}
          </Text>

          <Text style={styles.description}>
            {isSignup
              ? 'Join our cooking community today.'
              : 'Login to continue your food journey.'}
          </Text>

          {isSignup && (
            <>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your name"
                value={name}
                onChangeText={setName}
                editable={!loading}
              />
            </>
          )}

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            placeholder="example@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
            editable={!loading}
          />

          <Text style={styles.label}>Password</Text>

          <View style={styles.passwordBox}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Enter password"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              editable={!loading}
            />

            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
            >
              <Text style={styles.showText}>
                {showPassword ? 'Hide' : 'Show'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.mainButton, loading && styles.disabledButton]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.mainButtonText}>
                {isSignup ? 'Create Account' : 'Login'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setIsSignup(!isSignup)}
            style={styles.bottomLink}
            disabled={loading}
          >
            <Text style={styles.bottomText}>
              {isSignup
                ? 'Already have an account? Login'
                : "Don't have an account? Sign Up"}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>
          Made with ❤️ for food lovers
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F6EF',
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingBottom: 30,
  },
  backButton: {
    marginTop: 55,
  },
  backText: {
    color: '#1F4132',
    fontSize: 16,
    fontWeight: 'bold',
  },
  logoCircle: {
    width: 75,
    height: 75,
    borderRadius: 38,
    backgroundColor: '#E8EDE4',
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 25,
  },
  logoIcon: {
    fontSize: 38,
  },
  logo: {
    fontSize: 29,
    fontWeight: 'bold',
    color: '#1F4132',
    textAlign: 'center',
    marginTop: 12,
  },
  tagline: {
    color: '#657067',
    textAlign: 'center',
    fontSize: 13,
    marginTop: 5,
    marginBottom: 25,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2DACB',
  },
  switchRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F0E9',
    borderRadius: 12,
    padding: 4,
  },
  switchButton: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
    borderRadius: 10,
  },
  activeSwitch: {
    backgroundColor: '#1F4132',
  },
  switchText: {
    color: '#56635A',
    fontWeight: 'bold',
  },
  activeText: {
    color: '#FFFFFF',
  },
  heading: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F4132',
    marginTop: 25,
  },
  description: {
    color: '#657067',
    fontSize: 13,
    marginTop: 7,
    marginBottom: 15,
  },
  label: {
    fontSize: 13,
    color: '#1F4132',
    fontWeight: 'bold',
    marginTop: 17,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2DACB',
    backgroundColor: '#FAFAF7',
    borderRadius: 11,
    padding: 14,
    fontSize: 14,
    color: '#26352B',
  },
  passwordBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2DACB',
    backgroundColor: '#FAFAF7',
    borderRadius: 11,
    paddingHorizontal: 14,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 14,
    color: '#26352B',
  },
  showText: {
    color: '#C9683A',
    fontWeight: 'bold',
    padding: 5,
  },
  mainButton: {
    backgroundColor: '#E98B50',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 27,
  },
  disabledButton: {
    opacity: 0.6,
  },
  mainButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  bottomLink: {
    alignItems: 'center',
    marginTop: 20,
  },
  bottomText: {
    color: '#1F4132',
    fontSize: 13,
    fontWeight: 'bold',
  },
  footer: {
    textAlign: 'center',
    color: '#657067',
    marginTop: 25,
    fontSize: 12,
  },
});
