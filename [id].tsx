
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { API_BASE_URL, apiRequest } from '@/constants/api';

interface Recipe {
  id: number;
  title: string;
  subtitle?: string;
  description?: string;
  category: string;
  totalMinutes?: number;
  prepMinutes?: number;
  cookMinutes?: number;
  difficulty?: string;
  avgRating?: number;
  reviewCount?: number;
  imageUrl?: string | null;
  ingredients?: any;
  instructions?: any;
  servings?: number;
  authorId?: number;
}

interface User {
  id: number;
  name: string;
  email: string;
}

function parseList(value: any): any[] {
  if (Array.isArray(value)) return value;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];

    try {
      const parsed = JSON.parse(trimmed);

      if (Array.isArray(parsed)) return parsed;

      if (parsed && typeof parsed === 'object') {
        return Object.values(parsed);
      }
    } catch {
      return trimmed
        .split('\n')
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }

  if (value && typeof value === 'object') {
    if (Array.isArray(value.items)) return value.items;
    if (Array.isArray(value.ingredients)) return value.ingredients;
    return Object.values(value);
  }

  return [];
}

function getIngredientText(item: any): string {
  if (typeof item === 'string') return item;

  if (!item || typeof item !== 'object') {
    return String(item ?? '');
  }

  const name =
    item.item ??
    item.name ??
    item.ingredient ??
    item.ingredientName ??
    item.title ??
    '';

  const amount =
    item.amount ??
    item.quantity ??
    item.qty ??
    '';

  const unit = item.unit ?? item.measurement ?? '';

  return [amount, unit, name].filter(Boolean).join(' ');
}

function getInstructionText(step: any): string {
  if (typeof step === 'string') return step;

  if (!step || typeof step !== 'object') {
    return String(step ?? '');
  }

  return (
    step.instruction ??
    step.description ??
    step.text ??
    step.step ??
    ''
  );
}

export default function RecipeDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        setLoading(true);
        setError('');

        const [recipeResult, userResult] = await Promise.allSettled([
          apiRequest<any>(`/api/recipes/${id}`),
          apiRequest<{ user: User }>('/api/auth/me'),
        ]);

        if (!active) return;

        if (recipeResult.status === 'rejected') {
          throw recipeResult.reason;
        }

        const recipeData =
          recipeResult.value.recipe ?? recipeResult.value;

        setRecipe(recipeData);

        if (userResult.status === 'fulfilled') {
          setCurrentUserId(Number(userResult.value.user.id));
        } else {
          setCurrentUserId(null);
        }
      } catch {
        if (active) {
          setError('Recipe load nahi ho saki. Please try again.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, [id]);

  const handleDelete = () => {
    Alert.alert(
      'Delete Recipe?',
      'Are you sure you want to permanently delete this recipe? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: confirmDelete,
        },
      ]
    );
  };

  const confirmDelete = async () => {
    if (!recipe || deleting) return;

    try {
      setDeleting(true);

      await apiRequest(`/api/recipes/${recipe.id}`, {
        method: 'DELETE',
      });

      Alert.alert(
        'Recipe Deleted',
        'Your recipe has been deleted successfully.',
        [
          {
            text: 'OK',
            onPress: () => router.replace('/(tabs)/explore'),
          },
        ]
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to delete recipe.';

      Alert.alert('Delete Failed', message);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1F4132" />
        <Text style={styles.message}>Loading recipe...</Text>
      </View>
    );
  }

  if (error || !recipe) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>
          {error || 'Recipe not found.'}
        </Text>

        <TouchableOpacity
          style={styles.button}
          onPress={() => router.back()}
        >
          <Text style={styles.buttonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isOwner =
    currentUserId !== null &&
    Number(recipe.authorId) === currentUserId;

  const imageUri = recipe.imageUrl
    ? recipe.imageUrl.startsWith('http')
      ? recipe.imageUrl
      : `${API_BASE_URL}${recipe.imageUrl.startsWith('/') ? '' : '/'}${recipe.imageUrl}`
    : null;

  const ingredients = parseList(recipe.ingredients);
  const instructions = parseList(recipe.instructions);

  const totalTime =
    recipe.totalMinutes ??
    ((recipe.prepMinutes ?? 0) + (recipe.cookMinutes ?? 0));

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <Text style={styles.backText}>‹  Back</Text>
      </TouchableOpacity>

      {imageUri && (
        <Image
          source={{ uri: imageUri }}
          style={styles.image}
          resizeMode="cover"
        />
      )}

      <View style={styles.content}>
        <Text style={styles.category}>
          {recipe.category}
        </Text>

        <Text style={styles.title}>
          {recipe.title}
        </Text>

        <Text style={styles.subtitle}>
          {recipe.subtitle ||
            recipe.description ||
            'A delicious MealMate recipe.'}
        </Text>

        <View style={styles.infoRow}>
          <View style={styles.infoBox}>
            <Text style={styles.infoValue}>
              {totalTime || '—'}
            </Text>
            <Text style={styles.infoLabel}>Minutes</Text>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoValue}>
              {recipe.difficulty || 'Easy'}
            </Text>
            <Text style={styles.infoLabel}>Difficulty</Text>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoValue}>
              {recipe.avgRating ?? 'New'} ★
            </Text>
            <Text style={styles.infoLabel}>
              {recipe.reviewCount ?? 0} Reviews
            </Text>
          </View>
        </View>

        {isOwner && (
          <TouchableOpacity
            style={[
              styles.deleteButton,
              deleting && styles.disabledButton,
            ]}
            onPress={handleDelete}
            disabled={deleting}
          >
            {deleting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.deleteButtonText}>
                🗑 Delete My Recipe
              </Text>
            )}
          </TouchableOpacity>
        )}

        <Text style={styles.sectionTitle}>
          Ingredients
        </Text>

        {ingredients.length > 0 ? (
          ingredients.map((item, index) => (
            <View key={index} style={styles.listItem}>
              <Text style={styles.bullet}>•</Text>
              <Text style={styles.listText}>
                {getIngredientText(item)}
              </Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>
            Ingredients are not available.
          </Text>
        )}

        <Text style={styles.sectionTitle}>
          Cooking Instructions
        </Text>

        {instructions.length > 0 ? (
          instructions.map((step, index) => (
            <View key={index} style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>
                  {index + 1}
                </Text>
              </View>

              <Text style={styles.stepText}>
                {getInstructionText(step)}
              </Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>
            Instructions are not available.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F6EF',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
    backgroundColor: '#F8F6EF',
  },
  message: {
    color: '#1F4132',
    fontSize: 16,
    marginTop: 12,
    textAlign: 'center',
  },
  backButton: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backText: {
    color: '#1F4132',
    fontSize: 17,
    fontWeight: '600',
    marginTop: 12,
  },
  image: {
    width: '100%',
    height: 260,
  },
  content: {
    padding: 20,
  },
  category: {
    color: '#C9683A',
    fontWeight: '700',
    fontSize: 13,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  title: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#1F4132',
  },
  subtitle: {
    fontSize: 15,
    color: '#777',
    lineHeight: 23,
    marginTop: 9,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 22,
  },
  infoBox: {
    backgroundColor: '#EFEBDD',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F4132',
  },
  infoLabel: {
    fontSize: 11,
    color: '#777',
    marginTop: 5,
  },
  deleteButton: {
    backgroundColor: '#B83D36',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 5,
    marginBottom: 10,
  },
  disabledButton: {
    opacity: 0.6,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#1F4132',
    marginTop: 20,
    marginBottom: 14,
  },
  listItem: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  bullet: {
    color: '#C9683A',
    fontSize: 20,
    marginRight: 10,
  },
  listText: {
    color: '#444',
    fontSize: 15,
    flex: 1,
    lineHeight: 23,
  },
  stepRow: {
    flexDirection: 'row',
    marginBottom: 18,
  },
  stepNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#1F4132',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    color: 'white',
    fontWeight: 'bold',
  },
  stepText: {
    flex: 1,
    color: '#444',
    fontSize: 15,
    lineHeight: 23,
  },
  emptyText: {
    color: '#888',
    fontSize: 14,
  },
  button: {
    backgroundColor: '#1F4132',
    padding: 13,
    borderRadius: 10,
    marginTop: 15,
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});
