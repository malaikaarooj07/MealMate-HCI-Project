
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { API_BASE_URL, apiRequest } from '../../constants/api';
import { useFavorites } from '../../context/FavoritesContext';

const categories = [
  'All',
  'Breakfast',
  'Lunch',
  'Dinner',
  'Pasta & Grains',
  'Salads & Bowls',
  'Soups & Stews',
  'Baking & Sweet',
];

interface Recipe {
  id: number;
  title: string;
  subtitle: string;
  category: string;
  totalMinutes: number;
  avgRating: number;
  reviewCount: number;
  imageUrl: string | null;
  isFavorite: boolean;
}

function getImageUrl(imageUrl: string | null) {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('http')) return imageUrl;

  return `${API_BASE_URL}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
}

export default function ExploreScreen() {
  const router = useRouter();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [failedImages, setFailedImages] = useState<number[]>([]);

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
              : 'Unable to connect to MealMate server.'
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
  }, [retry]);

  const filteredRecipes = useMemo(() => {
    return recipes.filter((recipe) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        recipe.title.toLowerCase().includes(searchText) ||
        (recipe.subtitle || '').toLowerCase().includes(searchText) ||
        recipe.category.toLowerCase().includes(searchText);

      const matchesCategory =
        selectedCategory === 'All' ||
        recipe.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [recipes, search, selectedCategory]);

  const openRecipe = (id: number) => {
    router.push({
      pathname: '/recipe/[id]',
      params: { id: String(id) },
    });
  };

  const openAddRecipe = () => {
    router.push('/add-recipe');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F6EF" />

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>MealMate</Text>
            <Text style={styles.subtitle}>
              Discover something delicious
            </Text>
          </View>
          <Text style={styles.headerIcon}>🍽️</Text>
        </View>

        <View style={styles.headingSection}>
          <Text style={styles.heading}>Explore Recipes</Text>
          <Text style={styles.description}>
            Find your next favorite meal!
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addRecipeButton}
          activeOpacity={0.85}
          onPress={openAddRecipe}
        >
          <Text style={styles.addRecipeButtonText}>
            + Add Your Own Recipe
          </Text>
        </TouchableOpacity>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            style={styles.searchInput}
            placeholder="Search delicious recipes..."
            placeholderTextColor="#92978F"
            value={search}
            onChangeText={setSearch}
          />

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearButton}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.categoryHeading}>
          <Text style={styles.sectionTitle}>Categories</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categories}
        >
          {categories.map((category) => (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryButton,
                selectedCategory === category && styles.activeCategory,
              ]}
              onPress={() => setSelectedCategory(category)}
            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === category &&
                    styles.activeCategoryText,
                ]}
              >
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.resultsHeader}>
          <Text style={styles.sectionTitle}>All Recipes</Text>
          <Text style={styles.resultsCount}>
            {loading ? 'Loading...' : `${filteredRecipes.length} recipes`}
          </Text>
        </View>

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#1F4132" />
            <Text style={styles.loadingText}>Loading your recipes...</Text>
          </View>
        )}

        {!loading && error !== '' && (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>⚠️</Text>
            <Text style={styles.emptyTitle}>Connection Problem</Text>
            <Text style={styles.emptyDescription}>{error}</Text>

            <TouchableOpacity
              style={styles.resetButton}
              onPress={() => setRetry((value) => value + 1)}
            >
              <Text style={styles.resetText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        )}

        {!loading && error === '' && (
          <>
            <View style={styles.recipeGrid}>
              {filteredRecipes.map((recipe) => {
                const imageUri = getImageUrl(recipe.imageUrl);
                const imageFailed = failedImages.includes(recipe.id);

                return (
                  <View key={recipe.id} style={styles.recipeCard}>
                    <TouchableOpacity
                      style={styles.recipeMain}
                      activeOpacity={0.85}
                      onPress={() => openRecipe(recipe.id)}
                    >
                      <View style={styles.recipeImage}>
                        {imageUri && !imageFailed ? (
                          <Image
                            source={{ uri: imageUri }}
                            style={styles.actualImage}
                            resizeMode="cover"
                            onError={() =>
                              setFailedImages((previous) =>
                                previous.includes(recipe.id)
                                  ? previous
                                  : [...previous, recipe.id]
                              )
                            }
                          />
                        ) : (
                          <View style={styles.imagePlaceholder}>
                            <Text style={styles.placeholderText}>
                              MealMate
                            </Text>
                          </View>
                        )}
                      </View>

                      <View style={styles.recipeInfo}>
                        <Text style={styles.recipeCategory}>
                          {recipe.category}
                        </Text>

                        <Text style={styles.recipeName} numberOfLines={2}>
                          {recipe.title}
                        </Text>

                        <View style={styles.recipeDetails}>
                          <Text style={styles.time}>
                            ⏱ {recipe.totalMinutes} min
                          </Text>

                          <Text style={styles.rating}>
                            ⭐ {Number(recipe.avgRating).toFixed(1)}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.favoriteButton}
                      onPress={() => toggleFavorite(recipe.id)}
                    >
                      <Text style={styles.heart}>
                        {isFavorite(recipe.id) ? '❤️' : '♡'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>

            {filteredRecipes.length === 0 && (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyEmoji}>🔎</Text>
                <Text style={styles.emptyTitle}>No Recipes Found</Text>
                <Text style={styles.emptyDescription}>
                  Try another recipe name or category.
                </Text>

                <TouchableOpacity
                  style={styles.resetButton}
                  onPress={() => {
                    setSearch('');
                    setSelectedCategory('All');
                  }}
                >
                  <Text style={styles.resetText}>Show All Recipes</Text>
                </TouchableOpacity>
              </View>
            )}
          </>
        )}

        <Text style={styles.footer}>Made with ❤️ by MealMate</Text>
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
    paddingTop: 55,
    paddingHorizontal: 22,
    paddingBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#1F4132',
  },
  subtitle: {
    color: '#56635A',
    fontSize: 12,
    marginTop: 4,
  },
  headerIcon: {
    fontSize: 34,
  },
  headingSection: {
    paddingHorizontal: 22,
    marginTop: 12,
  },
  heading: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2B24',
  },
  description: {
    color: '#56635A',
    fontSize: 14,
    marginTop: 7,
  },
  addRecipeButton: {
    backgroundColor: '#E98B50',
    marginHorizontal: 22,
    marginTop: 18,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  addRecipeButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  searchBox: {
    marginHorizontal: 22,
    marginTop: 22,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2DACB',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
  },
  searchIcon: {
    fontSize: 22,
    color: '#56635A',
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    color: '#1F2B24',
    fontSize: 13,
  },
  clearButton: {
    fontSize: 18,
    color: '#56635A',
    padding: 5,
  },
  categoryHeading: {
    marginHorizontal: 22,
    marginTop: 27,
    marginBottom: 13,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#1F2B24',
  },
  categories: {
    paddingHorizontal: 22,
    gap: 10,
  },
  categoryButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2DACB',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 22,
  },
  activeCategory: {
    backgroundColor: '#1F4132',
    borderColor: '#1F4132',
  },
  categoryText: {
    fontSize: 12,
    color: '#56635A',
  },
  activeCategoryText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  resultsHeader: {
    marginHorizontal: 22,
    marginTop: 28,
    marginBottom: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultsCount: {
    color: '#56635A',
    fontSize: 12,
  },
  recipeGrid: {
    paddingHorizontal: 22,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  recipeCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2DACB',
    elevation: 2,
  },
  recipeMain: {
    flex: 1,
  },
  recipeImage: {
    height: 135,
    backgroundColor: '#E9E6DA',
  },
  actualImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8EDE4',
  },
  placeholderText: {
    color: '#1F4132',
    fontSize: 18,
    fontWeight: 'bold',
  },
  favoriteButton: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },
  heart: {
    color: '#C9683A',
    fontSize: 22,
  },
  recipeInfo: {
    padding: 11,
  },
  recipeCategory: {
    color: '#C9683A',
    fontSize: 10,
    fontWeight: 'bold',
  },
  recipeName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1F2B24',
    marginTop: 5,
    minHeight: 36,
  },
  recipeDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 9,
  },
  time: {
    color: '#56635A',
    fontSize: 10,
  },
  rating: {
    color: '#56635A',
    fontSize: 10,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 55,
  },
  loadingText: {
    color: '#56635A',
    marginTop: 12,
    fontSize: 13,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingVertical: 45,
  },
  emptyEmoji: {
    fontSize: 45,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 12,
    color: '#1F2B24',
  },
  emptyDescription: {
    fontSize: 13,
    color: '#56635A',
    textAlign: 'center',
    marginTop: 7,
  },
  resetButton: {
    backgroundColor: '#1F4132',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 18,
  },
  resetText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  footer: {
    textAlign: 'center',
    color: '#56635A',
    fontSize: 12,
    marginTop: 20,
    marginBottom: 35,
  },
});
