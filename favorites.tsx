
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { API_BASE_URL, apiRequest } from '../../constants/api';
import { useFavorites } from '@/context/FavoritesContext';

interface Recipe {
  id: number;
  title: string;
  subtitle: string;
  category: string;
  totalMinutes: number;
  avgRating: number;
  imageUrl: string | null;
}

function getImageUrl(imageUrl: string | null) {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('http')) return imageUrl;

  return `${API_BASE_URL}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
}

export default function FavoritesScreen() {
  const router = useRouter();
  const { favorites, toggleFavorite } = useFavorites();

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadRecipes() {
      try {
        setLoading(true);
        setError('');

        const data = await apiRequest<{ recipes: Recipe[] }>('/api/recipes');

        if (active) {
          setRecipes(data.recipes || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load favorite recipes.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadRecipes();

    return () => {
      active = false;
    };
  }, []);

  const favoriteRecipes = recipes.filter((recipe) =>
    favorites.includes(recipe.id)
  );

  const openRecipe = (id: number) => {
    router.push({
      pathname: '/recipe/[id]',
      params: { id: String(id) },
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F6EF" />

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.logo}>MealMate</Text>
          <Text style={styles.subtitle}>Your favorite recipes</Text>
        </View>

        <View style={styles.headingSection}>
          <Text style={styles.heading}>My Favorites ❤️</Text>
          <Text style={styles.description}>
            All the delicious recipes you have saved in one place.
          </Text>
          <Text style={styles.count}>
            {favorites.length} saved {favorites.length === 1 ? 'recipe' : 'recipes'}
          </Text>
        </View>

        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#1F4132" />
            <Text style={styles.message}>Loading favorites...</Text>
          </View>
        )}

        {!loading && error !== '' && (
          <View style={styles.center}>
            <Text style={styles.emptyEmoji}>⚠️</Text>
            <Text style={styles.emptyTitle}>Connection Problem</Text>
            <Text style={styles.message}>{error}</Text>
          </View>
        )}

        {!loading && error === '' && favoriteRecipes.length === 0 && (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>🤍</Text>
            <Text style={styles.emptyTitle}>No Favorites Yet!</Text>
            <Text style={styles.message}>
              Explore recipes and tap the heart button to save your favorites.
            </Text>

            <TouchableOpacity
              style={styles.exploreButton}
              onPress={() => router.push('/explore')}
            >
              <Text style={styles.exploreButtonText}>Explore Recipes →</Text>
            </TouchableOpacity>
          </View>
        )}

        {!loading && error === '' && favoriteRecipes.map((recipe) => {
          const imageUri = getImageUrl(recipe.imageUrl);

          return (
            <View key={recipe.id} style={styles.recipeCard}>
              <TouchableOpacity
                style={styles.recipeMain}
                activeOpacity={0.85}
                onPress={() => openRecipe(recipe.id)}
              >
                <View style={styles.recipeImage}>
                  {imageUri ? (
                    <Image
                      source={{ uri: imageUri }}
                      style={styles.actualImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.placeholder}>
                      <Text style={styles.placeholderText}>MealMate</Text>
                    </View>
                  )}
                </View>

                <View style={styles.recipeInfo}>
                  <Text style={styles.category}>{recipe.category}</Text>

                  <Text style={styles.recipeName} numberOfLines={2}>
                    {recipe.title}
                  </Text>

                  <Text style={styles.details}>
                    ⏱ {recipe.totalMinutes} min
                    {'    '}⭐ {Number(recipe.avgRating).toFixed(1)}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.heartButton}
                onPress={() => toggleFavorite(recipe.id)}
              >
                <Text style={styles.heart}>❤️</Text>
              </TouchableOpacity>
            </View>
          );
        })}

        <View style={{ height: 35 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F6EF',
  },
  header: {
    paddingHorizontal: 22,
    paddingTop: 55,
    paddingBottom: 12,
  },
  logo: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#1F4132',
  },
  subtitle: {
    fontSize: 12,
    color: '#56635A',
    marginTop: 3,
  },
  headingSection: {
    paddingHorizontal: 22,
    marginTop: 22,
    marginBottom: 22,
  },
  heading: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#1F2B24',
  },
  description: {
    fontSize: 13,
    color: '#56635A',
    marginTop: 8,
    lineHeight: 20,
  },
  count: {
    fontSize: 13,
    color: '#C9683A',
    fontWeight: 'bold',
    marginTop: 12,
  },
  recipeCard: {
    marginHorizontal: 22,
    marginBottom: 13,
    padding: 11,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2DACB',
    elevation: 2,
  },
  recipeMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  recipeImage: {
    width: 83,
    height: 83,
    borderRadius: 13,
    overflow: 'hidden',
    backgroundColor: '#E8EDE4',
  },
  actualImage: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: '#1F4132',
    fontWeight: 'bold',
  },
  recipeInfo: {
    flex: 1,
    marginLeft: 13,
  },
  category: {
    fontSize: 11,
    color: '#C9683A',
    fontWeight: '600',
  },
  recipeName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1F2B24',
    marginTop: 5,
  },
  details: {
    color: '#56635A',
    fontSize: 11,
    marginTop: 8,
  },
  heartButton: {
    paddingHorizontal: 7,
    paddingVertical: 8,
  },
  heart: {
    fontSize: 23,
  },
  center: {
    alignItems: 'center',
    padding: 35,
  },
  message: {
    color: '#56635A',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: 35,
    paddingVertical: 55,
  },
  emptyEmoji: {
    fontSize: 55,
  },
  emptyTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#1F4132',
    marginTop: 15,
  },
  exploreButton: {
    backgroundColor: '#1F4132',
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 10,
    marginTop: 22,
  },
  exploreButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
