
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { API_BASE_URL, apiRequest } from '../../constants/api';
import { useFavorites } from '@/context/FavoritesContext';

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
  imageUrl: string | null;
  isFavorite: boolean;
}

function getImageUrl(imageUrl: string | null) {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('http')) return imageUrl;

  return `${API_BASE_URL}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
}

export default function HomeScreen() {
  const router = useRouter();
  const { favorites, toggleFavorite } = useFavorites();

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
              : 'Unable to connect to MealMate.'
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
        recipe.subtitle.toLowerCase().includes(searchText) ||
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

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F6EF" />

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>MealMate</Text>
            <Text style={styles.subtitle}>Your kitchen companion</Text>
          </View>

          <TouchableOpacity
            style={styles.profileButton}
            onPress={() => router.push('/(tabs)/profile')}
          >
            <Text style={styles.profileEmoji}>👩🏻</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.greeting}>
          <Text style={styles.welcome}>Hello, Food Lover! 👋</Text>
          <Text style={styles.heading}>
            What would you like{'\n'}to cook today?
          </Text>
          <Text style={styles.description}>
            Discover delicious recipes and plan your meals.
          </Text>
        </View>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            style={styles.searchInput}
            placeholder="Search recipes..."
            placeholderTextColor="#92978F"
            value={search}
            onChangeText={setSearch}
          />

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearButton}>✕</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={() => router.push('/explore')}>
            <Text style={styles.filterIcon}>⚙</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Categories</Text>
          <TouchableOpacity onPress={() => router.push('/explore')}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          {categories.map((category) => (
            <TouchableOpacity
              key={category}
              onPress={() => setSelectedCategory(category)}
              style={[
                styles.categoryButton,
                selectedCategory === category && styles.activeCategory,
              ]}
            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === category && styles.activeCategoryText,
                ]}
              >
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.banner}>
          <View style={styles.bannerText}>
            <Text style={styles.bannerSmall}>WEEKLY MEAL PLANNER</Text>
            <Text style={styles.bannerTitle}>
              Plan your meals,{'\n'}eat better!
            </Text>

            <TouchableOpacity
              style={styles.bannerButton}
              onPress={() => router.push('/(tabs)/planner')}
            >
              <Text style={styles.bannerButtonText}>
                Open Meal Planner →
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.bannerEmoji}>🥑</Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Popular Recipes</Text>
          <TouchableOpacity onPress={() => router.push('/explore')}>
            <Text style={styles.seeAll}>View all →</Text>
          </TouchableOpacity>
        </View>

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#1F4132" />
            <Text style={styles.loadingText}>Loading recipes...</Text>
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
            {filteredRecipes.slice(0, 6).map((recipe) => {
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
                          <Text style={styles.placeholderText}>MealMate</Text>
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

                      <Text style={styles.recipeDetails}>
                        ⏱ {recipe.totalMinutes} min
                        {'    '}⭐ {Number(recipe.avgRating).toFixed(1)}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.favoriteButton}
                    onPress={() => toggleFavorite(recipe.id)}
                  >
                    <Text style={styles.heart}>
                      {favorites.includes(recipe.id) ? '❤️' : '♡'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}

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

        <View style={styles.quickSection}>
          <Text style={styles.sectionTitle}>Quick Access</Text>

          <View style={styles.quickGrid}>
            <TouchableOpacity
              style={styles.quickCard}
              onPress={() => router.push('/(tabs)/planner')}
            >
              <Text style={styles.quickEmoji}>📅</Text>
              <Text style={styles.quickText}>Meal Planner</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickCard}
              onPress={() => router.push('/(tabs)/grocery')}
            >
              <Text style={styles.quickEmoji}>🛒</Text>
              <Text style={styles.quickText}>Grocery List</Text>
            </TouchableOpacity>
          </View>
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
  header: {
    paddingHorizontal: 22,
    paddingTop: 55,
    paddingBottom: 18,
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
    fontSize: 12,
    color: '#56635A',
    marginTop: 3,
  },
  profileButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#E2E9DF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileEmoji: {
    fontSize: 25,
  },
  greeting: {
    paddingHorizontal: 22,
    marginTop: 12,
  },
  welcome: {
    fontSize: 15,
    color: '#C9683A',
    fontWeight: '600',
  },
  heading: {
    fontSize: 29,
    fontWeight: 'bold',
    color: '#1F2B24',
    marginTop: 10,
    lineHeight: 36,
  },
  description: {
    color: '#56635A',
    fontSize: 13,
    marginTop: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 22,
    marginTop: 23,
    paddingHorizontal: 15,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2DACB',
  },
  searchIcon: {
    fontSize: 22,
    color: '#56635A',
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: '#1F2B24',
  },
  clearButton: {
    fontSize: 17,
    color: '#56635A',
    padding: 5,
  },
  filterIcon: {
    fontSize: 20,
    color: '#1F4132',
    paddingLeft: 8,
  },
  sectionHeader: {
    marginHorizontal: 22,
    marginTop: 27,
    marginBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#1F2B24',
  },
  seeAll: {
    color: '#C9683A',
    fontSize: 13,
    fontWeight: '600',
  },
  categoryList: {
    paddingHorizontal: 22,
    gap: 10,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2DACB',
  },
  activeCategory: {
    backgroundColor: '#1F4132',
    borderColor: '#1F4132',
  },
  categoryText: {
    color: '#56635A',
    fontSize: 12,
  },
  activeCategoryText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  banner: {
    marginHorizontal: 22,
    marginTop: 26,
    borderRadius: 20,
    backgroundColor: '#F1E8D9',
    padding: 19,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bannerText: {
    flex: 1,
  },
  bannerSmall: {
    fontSize: 10,
    color: '#C9683A',
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  bannerTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#1F4132',
    marginTop: 9,
    lineHeight: 27,
  },
  bannerButton: {
    backgroundColor: '#1F4132',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 9,
    alignSelf: 'flex-start',
    marginTop: 13,
  },
  bannerButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  bannerEmoji: {
    fontSize: 65,
    marginLeft: 5,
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
  imagePlaceholder: {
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
  recipeCategory: {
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
  recipeDetails: {
    color: '#56635A',
    fontSize: 11,
    marginTop: 8,
  },
  favoriteButton: {
    paddingHorizontal: 5,
    paddingVertical: 8,
  },
  heart: {
    fontSize: 23,
    color: '#C9683A',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    color: '#56635A',
    marginTop: 10,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingVertical: 35,
  },
  emptyEmoji: {
    fontSize: 40,
  },
  emptyTitle: {
    fontSize: 19,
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
  quickSection: {
    marginHorizontal: 22,
    marginTop: 15,
  },
  quickGrid: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },
  quickCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2DACB',
    padding: 18,
    borderRadius: 15,
    alignItems: 'center',
  },
  quickEmoji: {
    fontSize: 30,
  },
  quickText: {
    fontSize: 13,
    color: '#1F4132',
    fontWeight: '600',
    marginTop: 8,
  },
  footer: {
    textAlign: 'center',
    color: '#56635A',
    fontSize: 12,
    marginTop: 30,
    marginBottom: 35,
  },
});
