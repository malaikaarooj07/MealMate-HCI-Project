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

import { apiRequest } from '../../constants/api';

interface GroceryItem {
  id: number;
  name: string;
  amount?: string;
  category?: string;
  checked: boolean;
  sourceRecipeTitle?: string;
}

export default function GroceryScreen() {
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [newItem, setNewItem] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const loadGroceries = async () => {
    try {
      setLoading(true);

      const data = await apiRequest<{ items: GroceryItem[] }>(
        '/api/groceries'
      );

      setItems(data.items || []);
    } catch (error: any) {
      Alert.alert(
        'Error',
        error.message || 'Could not load grocery items.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroceries();
  }, []);

  const addItem = async () => {
    if (!newItem.trim()) {
      Alert.alert('Missing Item', 'Please enter a grocery item.');
      return;
    }

    try {
      setAdding(true);

      await apiRequest('/api/groceries', {
        method: 'POST',
        body: {
          name: newItem.trim(),
          amount: amount.trim(),
          category: 'Other',
        },
      });

      setNewItem('');
      setAmount('');

      await loadGroceries();

      Alert.alert('Success', 'Grocery item added successfully!');
    } catch (error: any) {
      Alert.alert(
        'Error',
        error.message || 'Could not add grocery item.'
      );
    } finally {
      setAdding(false);
    }
  };

  const toggleItem = async (item: GroceryItem) => {
    try {
      await apiRequest(`/api/groceries/${item.id}`, {
        method: 'PATCH',
        body: {
          checked: !item.checked,
        },
      });

      await loadGroceries();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Could not update item.');
    }
  };

  const deleteItem = (id: number) => {
    Alert.alert(
      'Delete Item',
      'Are you sure you want to delete this item?',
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
              await apiRequest(`/api/groceries/${id}`, {
                method: 'DELETE',
              });

              await loadGroceries();
            } catch (error: any) {
              Alert.alert(
                'Error',
                error.message || 'Could not delete item.'
              );
            }
          },
        },
      ]
    );
  };

  const clearChecked = async () => {
    try {
      await apiRequest('/api/groceries/clear-checked', {
        method: 'POST',
      });

      await loadGroceries();

      Alert.alert('Success', 'Purchased items cleared!');
    } catch (error: any) {
      Alert.alert(
        'Error',
        error.message || 'Could not clear purchased items.'
      );
    }
  };

  const purchasedCount = items.filter(item => item.checked).length;
  const remainingCount = items.length - purchasedCount;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF9F2" />

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.heading}>Grocery List</Text>
          <Text style={styles.subtitle}>
            Everything you need for your kitchen
          </Text>
        </View>

        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>
              {remainingCount}
            </Text>
            <Text style={styles.summaryLabel}>To Buy</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>
              {purchasedCount}
            </Text>
            <Text style={styles.summaryLabel}>Purchased</Text>
          </View>
        </View>

        <View style={styles.addCard}>
          <Text style={styles.sectionTitle}>Add New Item</Text>

          <TextInput
            style={styles.input}
            placeholder="Enter grocery item..."
            placeholderTextColor="#999"
            value={newItem}
            onChangeText={setNewItem}
          />

          <TextInput
            style={styles.input}
            placeholder="Amount (e.g. 2 kg, 1 packet)"
            placeholderTextColor="#999"
            value={amount}
            onChangeText={setAmount}
          />

          <TouchableOpacity
            style={styles.addButton}
            onPress={addItem}
            disabled={adding}
          >
            {adding ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.addButtonText}>
                + Add Item
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>Your Groceries</Text>

          <TouchableOpacity onPress={loadGroceries}>
            <Text style={styles.refreshText}>↻ Refresh</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#E98B45"
            style={styles.loader}
          />
        ) : items.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>🛒</Text>
            <Text style={styles.emptyTitle}>
              Your grocery list is empty
            </Text>
            <Text style={styles.emptyText}>
              Add items you need for your next meal.
            </Text>
          </View>
        ) : (
          <View style={styles.itemsContainer}>
            {items.map(item => (
              <View key={item.id} style={styles.itemCard}>
                <TouchableOpacity
                  style={styles.itemMain}
                  onPress={() => toggleItem(item)}
                >
                  <View
                    style={[
                      styles.checkbox,
                      item.checked && styles.checkedBox,
                    ]}
                  >
                    {item.checked && (
                      <Text style={styles.checkmark}>✓</Text>
                    )}
                  </View>

                  <View style={styles.itemInfo}>
                    <Text
                      style={[
                        styles.itemName,
                        item.checked && styles.completedText,
                      ]}
                    >
                      {item.name}
                    </Text>

                    {!!item.amount && (
                      <Text style={styles.itemAmount}>
                        {item.amount}
                      </Text>
                    )}

                    {!!item.sourceRecipeTitle && (
                      <Text style={styles.itemSource}>
                        From: {item.sourceRecipeTitle}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => deleteItem(item.id)}
                  style={styles.deleteButton}
                >
                  <Text style={styles.deleteText}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {purchasedCount > 0 && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={clearChecked}
          >
            <Text style={styles.clearButtonText}>
              Clear Purchased Items
            </Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 35 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9F2',
  },

  header: {
    paddingHorizontal: 22,
    paddingTop: 25,
    paddingBottom: 20,
  },

  heading: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#284B38',
  },

  subtitle: {
    fontSize: 14,
    color: '#777',
    marginTop: 6,
  },

  summaryContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    gap: 12,
    marginBottom: 22,
  },

  summaryCard: {
    flex: 1,
    backgroundColor: '#FCE8D5',
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
  },

  summaryNumber: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#D87935',
  },

  summaryLabel: {
    fontSize: 13,
    color: '#6D5948',
    marginTop: 4,
  },

  addCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    padding: 18,
    borderRadius: 18,
    marginBottom: 25,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#284B38',
  },

  input: {
    backgroundColor: '#FFF9F2',
    borderWidth: 1,
    borderColor: '#EADFD2',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginTop: 13,
    fontSize: 14,
    color: '#333',
  },

  addButton: {
    backgroundColor: '#E98B45',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 15,
  },

  addButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 22,
    marginBottom: 12,
  },

  refreshText: {
    color: '#D87935',
    fontWeight: '600',
    fontSize: 14,
  },

  loader: {
    marginTop: 35,
  },

  emptyContainer: {
    alignItems: 'center',
    padding: 30,
  },

  emptyEmoji: {
    fontSize: 45,
    marginBottom: 12,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#284B38',
  },

  emptyText: {
    color: '#888',
    fontSize: 13,
    marginTop: 7,
    textAlign: 'center',
  },

  itemsContainer: {
    marginHorizontal: 20,
  },

  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  itemMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },

  checkbox: {
    width: 23,
    height: 23,
    borderWidth: 1.5,
    borderColor: '#D5C7B8',
    borderRadius: 7,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  checkedBox: {
    backgroundColor: '#668C6D',
    borderColor: '#668C6D',
  },

  checkmark: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  itemInfo: {
    flex: 1,
  },

  itemName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },

  completedText: {
    textDecorationLine: 'line-through',
    color: '#999',
  },

  itemAmount: {
    color: '#888',
    fontSize: 12,
    marginTop: 4,
  },

  itemSource: {
    color: '#668C6D',
    fontSize: 11,
    marginTop: 4,
  },

  deleteButton: {
    padding: 8,
  },

  deleteText: {
    color: '#D66A54',
    fontSize: 18,
    fontWeight: 'bold',
  },

  clearButton: {
    backgroundColor: '#FCE8D5',
    marginHorizontal: 20,
    marginTop: 15,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },

  clearButtonText: {
    color: '#B85F2C',
    fontWeight: 'bold',
  },
});