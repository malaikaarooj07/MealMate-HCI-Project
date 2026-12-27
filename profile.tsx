
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { apiRequest, setAuthToken } from '../../constants/api';

interface User {
  id: number;
  name: string;
  email: string;
  bio?: string;
  location?: string;
  cookingLevel?: string;
  dietaryPreferences?: string[];
}

export default function ProfileScreen() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [cookingLevel, setCookingLevel] = useState('Home Cook');
  const [vegetarian, setVegetarian] = useState(false);
  const [healthy, setHealthy] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadProfile() {
        try {
          setLoading(true);

          const response = await apiRequest<{ user: User }>('/api/auth/me');

          if (active && response.user) {
            const user = response.user;

            setName(user.name || '');
            setEmail(user.email || '');
            setBio(user.bio || '');
            setLocation(user.location || '');
            setCookingLevel(user.cookingLevel || 'Home Cook');

            const preferences = user.dietaryPreferences || [];

            setVegetarian(
              preferences.some((item) =>
                item.toLowerCase().includes('vegetarian')
              )
            );

            setHealthy(
              preferences.some((item) =>
                item.toLowerCase().includes('healthy')
              )
            );
          }
        } catch (error) {
          if (active) {
            Alert.alert(
              'Profile Error',
              error instanceof Error
                ? error.message
                : 'Could not load your profile. Please log in again.',
              [
                {
                  text: 'OK',
                  onPress: () => router.push('/login'),
                },
              ]
            );
          }
        } finally {
          if (active) setLoading(false);
        }
      }

      loadProfile();

      return () => {
        active = false;
      };
    }, [])
  );

  const saveProfile = async () => {
    if (name.trim().length < 2) {
      Alert.alert('Invalid Name', 'Please enter at least 2 characters.');
      return;
    }

    try {
      setSaving(true);

      const dietaryPreferences = [];

      if (vegetarian) dietaryPreferences.push('Vegetarian');
      if (healthy) dietaryPreferences.push('Healthy Eating');

      const response = await apiRequest<{ user: User }>('/api/auth/me', {
        method: 'PUT',
        body: {
          name: name.trim(),
          bio: bio.trim(),
          location: location.trim(),
          cookingLevel,
          dietaryPreferences,
        },
      });

      if (response.user) {
        setName(response.user.name || name);
        setBio(response.user.bio || bio);
      }

      Alert.alert('Success', 'Your profile has been saved!');
    } catch (error) {
      Alert.alert(
        'Save Failed',
        error instanceof Error
          ? error.message
          : 'Could not save your profile.'
      );
    } finally {
      setSaving(false);
    }
  };

  const logout = () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest('/api/auth/logout', {
              method: 'POST',
            });
          } catch (error) {
            console.log('Logout request:', error);
          } finally {
            setAuthToken(null);
            router.replace('/login');
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#244D3B" />
        <Text style={styles.loadingText}>Loading your profile...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.heading}>My Profile 👤</Text>
        <Text style={styles.subtitle}>
          Manage your account and preferences.
        </Text>

        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {name.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
          <Text style={styles.profileName}>{name}</Text>
          <Text style={styles.profileEmail}>{email}</Text>
        </View>

        <Text style={styles.sectionTitle}>Account Access 🔐</Text>

        <TouchableOpacity
          style={styles.loginButton}
          onPress={() => router.push('/login')}
        >
          <View style={styles.settingInfo}>
            <Text style={styles.communityTitle}>Login / Sign Up</Text>
            <Text style={styles.communityDescription}>
              Access your MealMate account.
            </Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Personal Information</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Enter your name"
          />

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={[styles.input, styles.disabledInput]}
            value={email}
            editable={false}
            placeholder="Your account email"
          />

          <Text style={styles.label}>About Me</Text>
          <TextInput
            style={[styles.input, styles.bioInput]}
            value={bio}
            onChangeText={setBio}
            placeholder="Tell us about yourself"
            multiline
          />

          <Text style={styles.label}>Location</Text>
          <TextInput
            style={styles.input}
            value={location}
            onChangeText={setLocation}
            placeholder="Enter your location"
          />

          <TouchableOpacity
            style={styles.saveButton}
            onPress={saveProfile}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>Save Profile</Text>
            )}
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Dietary Preferences 🥗</Text>

        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Vegetarian</Text>
              <Text style={styles.settingDescription}>
                Prefer vegetarian recipes
              </Text>
            </View>
            <Switch
              value={vegetarian}
              onValueChange={setVegetarian}
              trackColor={{ true: '#83A98A' }}
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Healthy Eating</Text>
              <Text style={styles.settingDescription}>
                Show healthier food choices
              </Text>
            </View>
            <Switch
              value={healthy}
              onValueChange={setHealthy}
              trackColor={{ true: '#83A98A' }}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>App Settings ⚙️</Text>

        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Notifications</Text>
              <Text style={styles.settingDescription}>
                Receive app notifications
              </Text>
            </View>
            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{ true: '#83A98A' }}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>Community ❤️</Text>

        <TouchableOpacity
          style={styles.communityButton}
          onPress={() => router.push('/community')}
        >
          <View style={styles.settingInfo}>
            <Text style={styles.communityTitle}>Community & Reviews</Text>
            <Text style={styles.communityDescription}>
              Share your cooking experience and read reviews.
            </Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={logout}
        >
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>MealMate © 2026</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9F0',
    paddingTop: 55,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#FFF9F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#244D3B',
    marginTop: 12,
  },
  heading: {
    fontSize: 29,
    fontWeight: 'bold',
    color: '#244D3B',
  },
  subtitle: {
    color: '#777',
    marginTop: 6,
    marginBottom: 22,
  },
  profileHeader: {
    alignItems: 'center',
    backgroundColor: '#E9F0E5',
    padding: 22,
    borderRadius: 18,
    marginBottom: 25,
  },
  avatar: {
    width: 85,
    height: 85,
    borderRadius: 45,
    backgroundColor: '#315C42',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 35,
    fontWeight: 'bold',
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#244D3B',
  },
  profileEmail: {
    color: '#777',
    marginTop: 5,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#244D3B',
    marginBottom: 13,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 17,
    marginBottom: 23,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#315C42',
    marginBottom: 7,
  },
  input: {
    backgroundColor: '#FFF9F0',
    borderRadius: 10,
    padding: 13,
    marginBottom: 15,
    color: '#333',
    borderWidth: 1,
    borderColor: '#EEE5D9',
  },
  disabledInput: {
    color: '#777',
    opacity: 0.8,
  },
  bioInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: '#E98B50',
    padding: 15,
    borderRadius: 11,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1EEE8',
  },
  settingInfo: {
    flex: 1,
    paddingRight: 10,
  },
  settingTitle: {
    color: '#315C42',
    fontSize: 15,
    fontWeight: '600',
  },
  settingDescription: {
    color: '#888',
    fontSize: 12,
    marginTop: 4,
  },
  loginButton: {
    backgroundColor: '#E9F0E5',
    borderRadius: 14,
    padding: 18,
    marginBottom: 25,
    flexDirection: 'row',
    alignItems: 'center',
  },
  communityButton: {
    backgroundColor: '#E9F0E5',
    borderRadius: 14,
    padding: 18,
    marginBottom: 23,
    flexDirection: 'row',
    alignItems: 'center',
  },
  communityTitle: {
    color: '#244D3B',
    fontSize: 16,
    fontWeight: 'bold',
  },
  communityDescription: {
    color: '#777',
    fontSize: 12,
    marginTop: 6,
  },
  arrow: {
    fontSize: 30,
    color: '#315C42',
    marginLeft: 10,
  },
  logoutButton: {
    backgroundColor: '#FCE8E3',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15,
  },
  logoutText: {
    color: '#C65345',
    fontWeight: 'bold',
    fontSize: 16,
  },
  footer: {
    textAlign: 'center',
    color: '#999',
    marginBottom: 25,
  },
});
