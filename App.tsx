import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './src/theme';
import type { User } from './src/types';

// All 10 connected screens
import { SplashScreen } from './src/screens/SplashScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { RecipeDetailsScreen } from './src/screens/RecipeDetailsScreen';
import { AddRecipeScreen } from './src/screens/AddRecipeScreen';
import { MealPlannerScreen } from './src/screens/MealPlannerScreen';
import { GroceryListScreen } from './src/screens/GroceryListScreen';
import { FavoritesScreen } from './src/screens/FavoritesScreen';
import { ProfileSettingsScreen } from './src/screens/ProfileSettingsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs({ user, onUserChange }: { user: User | null; onUserChange: (u: User | null) => void }) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.cream },
        headerTintColor: colors.forest,
        headerTitleStyle: { fontWeight: '700' },
        tabBarActiveTintColor: colors.forest,
        tabBarInactiveTintColor: colors.inkMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.sand,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarIcon: ({ color, size }) => {
          const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
            Home: 'home-outline',
            Explore: 'search-outline',
            Planner: 'calendar-outline',
            Groceries: 'basket-outline',
            Favorites: 'heart-outline',
            Profile: 'person-outline',
          };
          return <Ionicons name={iconMap[route.name] || 'ellipse-outline'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home">{(props) => <HomeScreen {...props} user={user} />}</Tab.Screen>
      <Tab.Screen name="Explore" component={ExploreScreen} />
      <Tab.Screen name="Planner">{(props) => <MealPlannerScreen {...props} user={user} />}</Tab.Screen>
      <Tab.Screen name="Groceries">{(props) => <GroceryListScreen {...props} user={user} />}</Tab.Screen>
      <Tab.Screen name="Favorites">{(props) => <FavoritesScreen {...props} user={user} />}</Tab.Screen>
      <Tab.Screen name="Profile">
        {(props) => <ProfileSettingsScreen {...props} user={user} onUserChange={onUserChange} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);

  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerStyle: { backgroundColor: colors.cream },
          headerTintColor: colors.forest,
          contentStyle: { backgroundColor: colors.cream },
        }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Auth" options={{ title: 'Account' }}>
          {(props) => <AuthScreen {...props} onSignedIn={setUser} />}
        </Stack.Screen>
        <Stack.Screen name="MainTabs" options={{ headerShown: false }}>
          {() => <MainTabs user={user} onUserChange={setUser} />}
        </Stack.Screen>
        <Stack.Screen name="RecipeDetails" options={{ title: 'Recipe Details' }}>
          {(props) => <RecipeDetailsScreen {...props} user={user} />}
        </Stack.Screen>
        <Stack.Screen name="AddRecipe" options={{ title: 'Add Recipe' }}>
          {(props) => <AddRecipeScreen {...props} user={user} />}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}
