import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { apiRequest } from '../../constants/api';

const days = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const meals = ['Breakfast', 'Lunch', 'Dinner'] as const;

type MealSlot = (typeof meals)[number];

interface Recipe {
  id: number;
  title: string;
  category: string;
  totalMinutes: number;
  imageUrl: string | null;
}

interface MealPlanRecord {
  id: number;
  dayOfWeek: string;
  mealSlot: MealSlot;
  servings: number;
  recipeId: number;
  recipeTitle: string;
  recipeCategory: string;
  recipeImageUrl: string | null;
  prepMinutes: number;
  cookMinutes: number;
}

interface PlanItem {
  id: number;
  recipe: Recipe;
  day: string;
  meal: MealSlot;
}

export default function PlannerScreen() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [selectedMeal, setSelectedMeal] = useState<MealSlot>('Breakfast');
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showRecipes, setShowRecipes] = useState(false);

  useEffect(() => {
    loadPlanner();
  }, []);

  const loadPlanner = async () => {
    setLoading(true);

    const [recipeResult, planResult] = await Promise.allSettled([
      apiRequest<{ recipes: Recipe[] }>('/api/recipes'),
      apiRequest<{ mealPlans: MealPlanRecord[] }>('/api/meal-plans'),
    ]);

    if (recipeResult.status === 'fulfilled') {
      setRecipes(recipeResult.value.recipes || []);
    } else {
      console.log('Recipe loading error:', recipeResult.reason);
    }

    if (planResult.status === 'fulfilled') {
      const savedPlans = (planResult.value.mealPlans || []).map((item) => ({
        id: item.id,
        day: item.dayOfWeek,
        meal: item.mealSlot,
        recipe: {
          id: item.recipeId,
          title: item.recipeTitle,
          category: item.recipeCategory,
          totalMinutes: Number(item.prepMinutes || 0) + Number(item.cookMinutes || 0),
          imageUrl: item.recipeImageUrl,
        },
      }));
      setPlans(savedPlans);
    } else {
      console.log('Planner loading error:', planResult.reason);
      Alert.alert(
        'Planner could not load',
        'Please log in first and make sure the website server is running.'
      );
    }

    setLoading(false);
  };

  const addRecipe = async (recipe: Recipe) => {
    if (saving) return;

    setSaving(true);
    try {
      const data = await apiRequest<{ mealPlan: MealPlanRecord | null }>(
        '/api/meal-plans',
        {
          method: 'POST',
          body: {
            dayOfWeek: selectedDay,
            mealSlot: selectedMeal,
            recipeId: recipe.id,
            servings: 2,
          },
        }
      );

      if (!data.mealPlan) {
        throw new Error('The meal was not returned by the server.');
      }

      const savedPlan: PlanItem = {
        id: data.mealPlan.id,
        day: data.mealPlan.dayOfWeek,
        meal: data.mealPlan.mealSlot,
        recipe: {
          id: data.mealPlan.recipeId,
          title: data.mealPlan.recipeTitle,
          category: data.mealPlan.recipeCategory,
          totalMinutes:
            Number(data.mealPlan.prepMinutes || 0) +
            Number(data.mealPlan.cookMinutes || 0),
          imageUrl: data.mealPlan.recipeImageUrl,
        },
      };

      setPlans((previous) => [
        ...previous.filter(
          (item) =>
            !(item.day === savedPlan.day && item.meal === savedPlan.meal)
        ),
        savedPlan,
      ]);
      setShowRecipes(false);
    } catch (error) {
      Alert.alert(
        'Could not save meal',
        error instanceof Error ? error.message : 'Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const removeRecipe = async (day: string, meal: MealSlot) => {
    const planned = plans.find(
      (item) => item.day === day && item.meal === meal
    );
    if (!planned || saving) return;

    setSaving(true);
    try {
      await apiRequest<{ ok: boolean }>(`/api/meal-plans/${planned.id}`, {
        method: 'DELETE',
      });
      setPlans((previous) => previous.filter((item) => item.id !== planned.id));
    } catch (error) {
      Alert.alert(
        'Could not remove meal',
        error instanceof Error ? error.message : 'Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const getPlan = (day: string, meal: MealSlot) =>
    plans.find((item) => item.day === day && item.meal === meal);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F6EF" />

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.logo}>MealMate</Text>
          <Text style={styles.headerIcon}>📅</Text>
        </View>

        <View style={styles.headingSection}>
          <Text style={styles.heading}>Weekly Meal Planner</Text>
          <Text style={styles.description}>
            Plan your delicious week ahead!
          </Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryEmoji}>🥗</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.summaryTitle}>Your Weekly Plan</Text>
            <Text style={styles.summaryDescription}>
              {plans.length} meals planned this week
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Choose a Day</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dayList}
        >
          {days.map((day) => (
            <TouchableOpacity
              key={day}
              style={[
                styles.dayButton,
                selectedDay === day && styles.activeDay,
              ]}
              onPress={() => setSelectedDay(day)}
            >
              <Text
                style={[
                  styles.dayText,
                  selectedDay === day && styles.activeDayText,
                ]}
              >
                {day.slice(0, 3)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.selectedDay}>{selectedDay}'s Meals</Text>

        {meals.map((meal) => {
          const planned = getPlan(selectedDay, meal);

          return (
            <View key={meal} style={styles.mealCard}>
              <View style={styles.mealHeader}>
                <Text style={styles.mealTitle}>
                  {meal === 'Breakfast'
                    ? '🍳'
                    : meal === 'Lunch'
                    ? '🥗'
                    : '🍲'}{' '}
                  {meal}
                </Text>

                {planned ? (
                  <TouchableOpacity
                    disabled={saving}
                    onPress={() => removeRecipe(selectedDay, meal)}
                  >
                    <Text style={styles.removeText}>
                      {saving ? 'Please wait...' : 'Remove'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              {planned ? (
                <View style={styles.plannedRecipe}>
                  <Text style={styles.recipeName}>
                    {planned.recipe.title}
                  </Text>
                  <Text style={styles.recipeMeta}>
                    {planned.recipe.category} • {planned.recipe.totalMinutes} min
                  </Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.addButton}
                  disabled={saving}
                  onPress={() => {
                    setSelectedMeal(meal);
                    setShowRecipes(true);
                  }}
                >
                  <Text style={styles.addButtonText}>+ Add Recipe</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}

        {showRecipes && (
          <View style={styles.recipePicker}>
            <Text style={styles.sectionTitle}>Select a Recipe</Text>

            {loading ? (
              <ActivityIndicator size="large" color="#1F4132" />
            ) : recipes.length === 0 ? (
              <Text style={styles.emptyText}>
                No recipes available. Please check your internet connection.
              </Text>
            ) : (
              recipes.map((recipe) => (
                <TouchableOpacity
                  key={recipe.id}
                  style={styles.recipeOption}
                  disabled={saving}
                  onPress={() => addRecipe(recipe)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.recipeName}>{recipe.title}</Text>
                    <Text style={styles.recipeMeta}>
                      {recipe.category} • {recipe.totalMinutes} min
                    </Text>
                  </View>
                  {saving ? (
                    <ActivityIndicator color="#1F4132" />
                  ) : (
                    <Text style={styles.optionPlus}>+</Text>
                  )}
                </TouchableOpacity>
              ))
            )}

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowRecipes(false)}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.weekSummary}>
          <Text style={styles.sectionTitle}>Weekly Overview</Text>

          {days.map((day) => {
            const count = plans.filter((item) => item.day === day).length;

            return (
              <View key={day} style={styles.overviewRow}>
                <Text style={styles.overviewDay}>{day}</Text>
                <Text style={styles.overviewCount}>
                  {count}/3 meals planned
                </Text>
              </View>
            );
          })}
        </View>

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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#1F4132',
  },
  headerIcon: {
    fontSize: 30,
  },
  headingSection: {
    paddingHorizontal: 22,
    marginTop: 25,
    marginBottom: 20,
  },
  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#1F2B24',
  },
  description: {
    color: '#56635A',
    fontSize: 14,
    marginTop: 7,
  },
  summaryCard: {
    marginHorizontal: 22,
    padding: 17,
    backgroundColor: '#E8EDE4',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },
  summaryEmoji: {
    fontSize: 35,
    marginRight: 14,
  },
  summaryTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1F4132',
  },
  summaryDescription: {
    color: '#56635A',
    fontSize: 12,
    marginTop: 5,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#1F2B24',
    marginHorizontal: 22,
    marginBottom: 14,
  },
  dayList: {
    paddingHorizontal: 22,
    gap: 9,
    marginBottom: 25,
  },
  dayButton: {
    width: 49,
    height: 49,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2DACB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeDay: {
    backgroundColor: '#1F4132',
    borderColor: '#1F4132',
  },
  dayText: {
    color: '#56635A',
    fontWeight: 'bold',
  },
  activeDayText: {
    color: '#FFFFFF',
  },
  selectedDay: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F4132',
    marginHorizontal: 22,
    marginBottom: 12,
  },
  mealCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 22,
    marginBottom: 13,
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#E2DACB',
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mealTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2B24',
  },
  addButton: {
    marginTop: 13,
    padding: 12,
    backgroundColor: '#E8EDE4',
    borderRadius: 10,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#1F4132',
    fontWeight: 'bold',
  },
  plannedRecipe: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#F8F6EF',
    borderRadius: 10,
  },
  recipeName: {
    color: '#1F2B24',
    fontWeight: 'bold',
    fontSize: 14,
  },
  recipeMeta: {
    color: '#56635A',
    fontSize: 12,
    marginTop: 5,
  },
  removeText: {
    color: '#C9683A',
    fontWeight: 'bold',
  },
  recipePicker: {
    marginHorizontal: 22,
    marginTop: 15,
    paddingVertical: 18,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2DACB',
  },
  recipeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: '#EEEAE1',
  },
  optionPlus: {
    fontSize: 25,
    color: '#1F4132',
    fontWeight: 'bold',
    marginLeft: 10,
  },
  emptyText: {
    padding: 15,
    color: '#56635A',
  },
  cancelButton: {
    marginHorizontal: 15,
    marginTop: 10,
    padding: 12,
    backgroundColor: '#F8F6EF',
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelText: {
    color: '#1F4132',
    fontWeight: 'bold',
  },
  weekSummary: {
    marginTop: 25,
    marginBottom: 15,
  },
  overviewRow: {
    marginHorizontal: 22,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#E2DACB',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  overviewDay: {
    color: '#1F2B24',
    fontWeight: '600',
  },
  overviewCount: {
    color: '#56635A',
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
