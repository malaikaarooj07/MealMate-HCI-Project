import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  Alert,
} from 'react-native';

import { apiRequest } from '../constants/api';

interface Review {
  id: number;
  recipeId: number;
  recipeTitle: string;
  userId: number;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface Recipe {
  id: number;
  title: string;
}

interface User {
  id: number;
  name: string;
}

export default function CommunityScreen() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  const [recipeSearch, setRecipeSearch] = useState('');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');

  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);

      const [reviewResult, recipeResult, userResult] =
        await Promise.all([
          apiRequest<{ reviews: Review[] }>('/api/reviews'),
          apiRequest<{ recipes: Recipe[] }>('/api/recipes'),
          apiRequest<{ user: User }>('/api/auth/me'),
        ]);

      setReviews(reviewResult.reviews || []);
      setRecipes(recipeResult.recipes || []);
      setCurrentUserId(Number(userResult.user.id));

    } catch (error: any) {
      Alert.alert(
        'Error',
        error.message || 'Could not load community data.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredRecipes = recipes.filter(recipe =>
    recipe.title.toLowerCase().includes(recipeSearch.toLowerCase())
  );

  const addReview = async () => {
    if (!selectedRecipe) {
      setMessage('Please select a recipe.');
      return;
    }

    if (comment.trim().length < 5) {
      setMessage('Please write at least 5 characters.');
      return;
    }

    try {
      setPosting(true);
      setMessage('');

      await apiRequest('/api/reviews', {
        method: 'POST',
        body: {
          recipeId: selectedRecipe.id,
          rating: rating,
          comment: comment.trim(),
        },
      });

      setComment('');
      setRecipeSearch('');
      setSelectedRecipe(null);
      setRating(5);

      await loadData();

      setMessage('Your review has been posted successfully!');

    } catch (error: any) {
      Alert.alert(
        'Error',
        error.message || 'Could not post your review.'
      );
    } finally {
      setPosting(false);
    }
  };

  const deleteReview = (reviewId: number) => {
    Alert.alert(
      'Delete Review',
      'Are you sure you want to delete your review?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiRequest(`/api/reviews/${reviewId}`, {
                method: 'DELETE',
              });

              setReviews(previous =>
                previous.filter(item => item.id !== reviewId)
              );

              Alert.alert('Success', 'Review deleted successfully!');

            } catch (error: any) {
              Alert.alert(
                'Error',
                error.message || 'Could not delete review.'
              );
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#FFF9F0"
      />

      <ScrollView showsVerticalScrollIndicator={false}>

        <Text style={styles.heading}>Community 💚</Text>

        <Text style={styles.subtitle}>
          Share your cooking experience with everyone!
        </Text>

        <View style={styles.banner}>
          <Text style={styles.bannerEmoji}>👩‍🍳</Text>

          <Text style={styles.bannerTitle}>
            Cook. Share. Inspire.
          </Text>

          <Text style={styles.bannerText}>
            Discover what other food lovers are cooking.
          </Text>
        </View>

        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>
            Write a Review
          </Text>

          <TouchableOpacity onPress={loadData}>
            <Text style={styles.refreshText}>↻ Refresh</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.form}>

          <Text style={styles.fieldLabel}>
            Select Recipe
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Search recipe name..."
            placeholderTextColor="#999"
            value={recipeSearch}
            onChangeText={text => {
              setRecipeSearch(text);
              setSelectedRecipe(null);
            }}
          />

          {recipeSearch.length > 0 && !selectedRecipe && (
            <View style={styles.recipeDropdown}>
              {filteredRecipes.slice(0, 6).map(recipe => (
                <TouchableOpacity
                  key={recipe.id}
                  style={styles.recipeOption}
                  onPress={() => {
                    setSelectedRecipe(recipe);
                    setRecipeSearch(recipe.title);
                  }}
                >
                  <Text style={styles.recipeOptionText}>
                    {recipe.title}
                  </Text>
                </TouchableOpacity>
              ))}

              {filteredRecipes.length === 0 && (
                <Text style={styles.noRecipe}>
                  No recipe found.
                </Text>
              )}
            </View>
          )}

          {selectedRecipe && (
            <Text style={styles.selectedText}>
              ✓ Selected: {selectedRecipe.title}
            </Text>
          )}

          <Text style={styles.fieldLabel}>
            Your Rating
          </Text>

          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map(star => (
              <TouchableOpacity
                key={star}
                onPress={() => setRating(star)}
              >
                <Text style={styles.star}>
                  {star <= rating ? '★' : '☆'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            style={[styles.input, styles.commentInput]}
            placeholder="Write your cooking experience..."
            placeholderTextColor="#999"
            value={comment}
            onChangeText={setComment}
            multiline
          />

          <TouchableOpacity
            style={styles.postButton}
            onPress={addReview}
            disabled={posting}
          >
            {posting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.postButtonText}>
                Post Review
              </Text>
            )}
          </TouchableOpacity>

          {message !== '' && (
            <Text style={styles.message}>
              {message}
            </Text>
          )}

        </View>

        <Text style={styles.sectionTitle}>
          Community Reviews
        </Text>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#E98B50"
            style={{ marginTop: 25 }}
          />
        ) : reviews.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>💬</Text>

            <Text style={styles.emptyText}>
              No reviews yet. Be the first to share your experience!
            </Text>
          </View>
        ) : (
          reviews.map(item => (
            <View key={item.id} style={styles.reviewCard}>

              <View style={styles.reviewHeader}>

                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {item.userName.charAt(0).toUpperCase()}
                  </Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.userName}>
                    {item.userName}
                  </Text>

                  <Text style={styles.recipeName}>
                    {item.recipeTitle}
                  </Text>
                </View>

                {currentUserId === item.userId && (
                  <TouchableOpacity
                    onPress={() => deleteReview(item.id)}
                    style={styles.deleteButton}
                  >
                    <Text style={styles.deleteText}>
                      ✕
                    </Text>
                  </TouchableOpacity>
                )}

              </View>

              <Text style={styles.reviewStars}>
                {'★'.repeat(item.rating)}
                <Text style={styles.emptyStars}>
                  {'☆'.repeat(5 - item.rating)}
                </Text>
              </Text>

              <Text style={styles.reviewComment}>
                {item.comment}
              </Text>

            </View>
          ))
        )}

        <View style={{ height: 35 }} />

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

  heading: {
    fontSize: 29,
    fontWeight: 'bold',
    color: '#244D3B',
  },

  subtitle: {
    color: '#777',
    marginTop: 6,
    marginBottom: 20,
  },

  banner: {
    backgroundColor: '#E9F0E5',
    padding: 22,
    borderRadius: 18,
    alignItems: 'center',
    marginBottom: 25,
  },

  bannerEmoji: {
    fontSize: 42,
  },

  bannerTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#315C42',
    marginTop: 8,
  },

  bannerText: {
    color: '#666',
    marginTop: 6,
    textAlign: 'center',
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#244D3B',
    marginBottom: 14,
  },

  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  refreshText: {
    color: '#D87935',
    fontWeight: '600',
    marginBottom: 14,
  },

  form: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    marginBottom: 27,
  },

  fieldLabel: {
    color: '#315C42',
    fontWeight: '600',
    marginBottom: 7,
    marginTop: 5,
  },

  input: {
    backgroundColor: '#FFF9F0',
    borderRadius: 10,
    padding: 13,
    marginBottom: 12,
    color: '#333',
    borderWidth: 1,
    borderColor: '#EEE5D9',
  },

  recipeDropdown: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EEE5D9',
    borderRadius: 10,
    marginBottom: 12,
  },

  recipeOption: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0EAE2',
  },

  recipeOptionText: {
    color: '#315C42',
    fontSize: 14,
  },

  noRecipe: {
    padding: 12,
    color: '#888',
  },

  selectedText: {
    color: '#668C6D',
    fontSize: 13,
    marginBottom: 12,
  },

  stars: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 7,
  },

  star: {
    color: '#E99A38',
    fontSize: 32,
  },

  commentInput: {
    minHeight: 90,
    textAlignVertical: 'top',
  },

  postButton: {
    backgroundColor: '#E98B50',
    padding: 15,
    borderRadius: 11,
    alignItems: 'center',
  },

  postButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  message: {
    color: '#315C42',
    marginTop: 10,
    textAlign: 'center',
  },

  reviewCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 15,
    marginBottom: 13,
  },

  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 22,
    backgroundColor: '#E9F0E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 11,
  },

  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#315C42',
  },

  userName: {
    fontWeight: 'bold',
    fontSize: 15,
    color: '#244D3B',
  },

  recipeName: {
    color: '#888',
    fontSize: 12,
    marginTop: 3,
  },

  reviewStars: {
    color: '#E99A38',
    fontSize: 19,
    marginBottom: 7,
  },

  emptyStars: {
    color: '#D8D8D8',
  },

  reviewComment: {
    color: '#555',
    fontSize: 14,
    lineHeight: 21,
  },

  deleteButton: {
    padding: 8,
  },

  deleteText: {
    color: '#D66A54',
    fontSize: 18,
    fontWeight: 'bold',
  },

  emptyContainer: {
    alignItems: 'center',
    padding: 25,
  },

  emptyEmoji: {
    fontSize: 40,
    marginBottom: 10,
  },

  emptyText: {
    color: '#888',
    textAlign: 'center',
    lineHeight: 21,
  },
});