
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
import { apiRequest } from '../constants/api';

const categories = [
  'Breakfast',
  'Lunch',
  'Dinner',
  'Pasta & Grains',
  'Salads & Bowls',
  'Soups & Stews',
  'Baking & Sweet',
];

export default function AddRecipeScreen() {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Breakfast');
  const [description, setDescription] = useState('');
  const [time, setTime] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [instructions, setInstructions] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (
      !title.trim() ||
      !description.trim() ||
      !time.trim() ||
      !ingredients.trim() ||
      !instructions.trim()
    ) {
      Alert.alert('Missing Information', 'Please fill in all fields.');
      return;
    }

    const totalTime = Number(time);

    if (
      !Number.isInteger(totalTime) ||
      totalTime < 1 ||
      totalTime > 600
    ) {
      Alert.alert(
        'Invalid Cooking Time',
        'Enter a whole number between 1 and 600 minutes.'
      );
      return;
    }

    if (title.trim().length < 3) {
      Alert.alert('Invalid Name', 'Recipe name must have at least 3 characters.');
      return;
    }

    if (description.trim().length < 10) {
      Alert.alert('Description Too Short', 'Please write at least 10 characters.');
      return;
    }

    const ingredientList = ingredients
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const match = line.match(
          /^((?:\d+(?:\/\d+)?(?:\.\d+)?|[½¼¾⅓⅔⅛⅜⅝⅞])(?:\s*(?:cups?|tbsp|tbsps|tablespoons?|tsp|tsps|teaspoons?|g|kg|ml|liters?|litres?|oz|lbs?|pieces?|pcs))?)\s+(.+)$/i
        );

        if (match) {
          return {
            amount: match[1].trim(),
            item: match[2].trim(),
            category: 'Other',
          };
        }

        return {
          amount: 'to taste',
          item: line,
          category: 'Other',
        };
      });

    const instructionList = instructions
      .split('\n')
      .map((step) => step.trim())
      .filter(Boolean);

    if (ingredientList.length === 0 || instructionList.length === 0) {
      Alert.alert(
        'Missing Details',
        'Please add ingredients and at least one cooking step.'
      );
      return;
    }

    if (ingredientList.length > 40 || instructionList.length > 25) {
      Alert.alert(
        'Too Many Entries',
        'Please use no more than 40 ingredients and 25 instructions.'
      );
      return;
    }

    setSaving(true);

    try {
      const result = await apiRequest<{ recipe: { id: number } | null }>(
        '/api/recipes',
        {
          method: 'POST',
          body: {
            title: title.trim(),
            subtitle: '',
            description: description.trim(),
            category,
            cuisine: 'Home Style',
            difficulty: 'Easy',
            prepMinutes: 1,
            cookMinutes: Math.max(0, totalTime - 1),
            servings: 4,
            calories: 420,
            imageUrl: null,
            visualTheme: 'sage',
            dietaryTags: [],
            ingredients: ingredientList,
            instructions: instructionList,
          },
        }
      );

      if (!result.recipe) {
        throw new Error('Recipe could not be saved. Please try again.');
      }

      Alert.alert(
        'Recipe Published! 🎉',
        'Your recipe has been saved successfully. It is now available in the MealMate database.',
        [
          {
            text: 'OK',
            onPress: () => router.replace('/(tabs)/explore'),
          },
        ]
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Something went wrong.';

      Alert.alert(
        'Unable to Save Recipe',
        message.includes('401')
          ? 'Please log in first, then try adding your recipe again.'
          : message
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F6EF" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>‹ Back</Text>
          </TouchableOpacity>
          <Text style={styles.logo}>MealMate</Text>
        </View>

        <View style={styles.content}>
          <Text style={styles.heading}>Add Your Recipe 🍲</Text>
          <Text style={styles.subtitle}>
            Share your delicious creation with the community!
          </Text>

          <Text style={styles.label}>Recipe Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter recipe name"
            value={title}
            onChangeText={setTitle}
          />

          <Text style={styles.label}>Category *</Text>
          <View style={styles.categoryContainer}>
            {categories.map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.category,
                  category === item && styles.selectedCategory,
                ]}
                onPress={() => setCategory(item)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    category === item && styles.selectedCategoryText,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Description *</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Describe your recipe..."
            value={description}
            onChangeText={setDescription}
            multiline
          />

          <Text style={styles.label}>Cooking Time (minutes) *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 30"
            value={time}
            onChangeText={setTime}
            keyboardType="numeric"
          />

          <Text style={styles.label}>Ingredients *</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder={'Enter ingredients, one per line\nExample:\n2 cups flour\n1 cup milk'}
            value={ingredients}
            onChangeText={setIngredients}
            multiline
          />

          <Text style={styles.label}>Cooking Instructions *</Text>
          <TextInput
            style={[styles.input, styles.instructions]}
            placeholder="Write each cooking step on a new line..."
            value={instructions}
            onChangeText={setInstructions}
            multiline
          />

          <TouchableOpacity
            style={[
              styles.submitButton,
              saving && styles.disabledButton,
            ]}
            onPress={handleSubmit}
            activeOpacity={0.85}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>Publish Recipe</Text>
            )}
          </TouchableOpacity>
        </View>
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
  back: {
    color: '#1F4132',
    fontSize: 16,
    fontWeight: 'bold',
  },
  logo: {
    color: '#1F4132',
    fontSize: 22,
    fontWeight: 'bold',
  },
  content: {
    paddingHorizontal: 22,
    paddingBottom: 40,
  },
  heading: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#1F4132',
    marginTop: 10,
  },
  subtitle: {
    color: '#657067',
    fontSize: 13,
    marginTop: 8,
    marginBottom: 25,
  },
  label: {
    color: '#1F4132',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 9,
    marginTop: 17,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2DACB',
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    color: '#26352B',
  },
  multiline: {
    minHeight: 95,
    textAlignVertical: 'top',
  },
  instructions: {
    minHeight: 150,
    textAlignVertical: 'top',
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  category: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2DACB',
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  selectedCategory: {
    backgroundColor: '#1F4132',
    borderColor: '#1F4132',
  },
  categoryText: {
    color: '#56635A',
    fontSize: 12,
  },
  selectedCategoryText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  submitButton: {
    backgroundColor: '#E98B50',
    padding: 17,
    borderRadius: 13,
    alignItems: 'center',
    marginTop: 30,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
