import React, { useEffect, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAuth } from '../../contexts/AuthContext';
import { useThemeColors } from '../../contexts/ThemeContext';
import { deleteMeal, subscribeOwnedKitchen, subscribeKitchenMeals, updateMeal } from '../../firestoreService';
import { money } from '../../constants/theme';

export default function MenuScreen() {
  const { user } = useAuth();
  const [kitchen, setKitchen] = useState(null);
  const [meals, setMeals] = useState([]);
  const [editingMeal, setEditingMeal] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', price: '', category: '', description: '' });
  const colors = useThemeColors();
  const styles = createStyles(colors);

  useEffect(() => subscribeOwnedKitchen(user, setKitchen), [user]);

  const kitchenOwnerId = kitchen?.ownerId || user?.id;

  useEffect(() => subscribeKitchenMeals(kitchenOwnerId, setMeals, kitchen ? [kitchen] : []), [kitchenOwnerId, kitchen]);

  const handleDelete = async (mealId) => {
    try {
      await deleteMeal(mealId, kitchenOwnerId);
    } catch (error) {
      Alert.alert('Could not delete meal', error.message || 'Please try again.');
    }
  };

  const startEdit = (meal) => {
    setEditingMeal(meal);
    setEditForm({
      name: meal.name || '',
      price: String(meal.price || ''),
      category: meal.category || '',
      description: meal.description || '',
    });
  };

  const saveEdit = async () => {
    if (!editingMeal) return;

    try {
      await updateMeal(editingMeal.id, {
        ownerId: kitchenOwnerId,
        name: editForm.name,
        price: Number(editForm.price || 0),
        category: editForm.category,
        description: editForm.description,
      });
      setEditingMeal(null);
    } catch (error) {
      Alert.alert('Could not update meal', error.message || 'Please try again.');
    }
  };

  return (
    <FlashList
      data={meals}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Menu management</Text>
          <Text style={styles.subtitle}>Meals currently attached to your kitchen account.</Text>
          {editingMeal ? (
            <View style={styles.editPanel}>
              <Text style={styles.editTitle}>Editing {editingMeal.name}</Text>
              <TextInput style={styles.input} value={editForm.name} onChangeText={(name) => setEditForm((form) => ({ ...form, name }))} placeholder="Meal name" placeholderTextColor={colors.subtle} />
              <TextInput style={styles.input} value={editForm.price} onChangeText={(price) => setEditForm((form) => ({ ...form, price }))} placeholder="Price" placeholderTextColor={colors.subtle} keyboardType="decimal-pad" />
              <TextInput style={styles.input} value={editForm.category} onChangeText={(category) => setEditForm((form) => ({ ...form, category }))} placeholder="Category" placeholderTextColor={colors.subtle} />
              <TextInput
                style={[styles.input, styles.textArea]}
                value={editForm.description}
                onChangeText={(description) => setEditForm((form) => ({ ...form, description }))}
                placeholder="Description"
                placeholderTextColor={colors.subtle}
                multiline
              />
              <View style={styles.editActions}>
                <Pressable style={styles.cancelButton} onPress={() => setEditingMeal(null)}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
                <Pressable style={styles.saveButton} onPress={saveEdit}>
                  <Text style={styles.saveText}>Save changes</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      }
      ListEmptyComponent={<Text style={styles.emptyText}>No meals listed yet.</Text>}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <Image source={{ uri: item.image }} style={styles.image} />
          <View style={styles.body}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.meta}>{item.category} • {item.preparationTime} min</Text>
            <View style={styles.row}>
              <Text style={styles.price}>{money(item.price)}</Text>
              <View style={styles.rowActions}>
                <Pressable style={styles.editButton} onPress={() => startEdit(item)}>
                  <Text style={styles.editText}>Edit</Text>
                </Pressable>
                <Pressable style={styles.deleteButton} onPress={() => handleDelete(item.id)}>
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      )}
    />
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, backgroundColor: colors.background, flexGrow: 1 },
  header: { marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '900', color: colors.text },
  subtitle: { color: colors.muted, marginTop: 8 },
  editPanel: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 14, marginTop: 14 },
  editTitle: { color: colors.text, fontWeight: '900', marginBottom: 10 },
  input: { borderWidth: 1, borderColor: colors.border, color: colors.text, borderRadius: 8, padding: 12, marginBottom: 10, backgroundColor: colors.surfaceAlt },
  textArea: { minHeight: 82, textAlignVertical: 'top' },
  editActions: { flexDirection: 'row', gap: 10 },
  cancelButton: { flex: 1, borderWidth: 1, borderColor: colors.muted, borderRadius: 8, paddingVertical: 11, alignItems: 'center' },
  cancelText: { color: colors.muted, fontWeight: '900' },
  saveButton: { flex: 1, backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 11, alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: '900' },
  emptyText: { color: colors.muted, padding: 24, textAlign: 'center' },
  card: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, marginBottom: 12, overflow: 'hidden' },
  image: { width: 104, minHeight: 118, backgroundColor: colors.surfaceAlt },
  body: { flex: 1, padding: 12 },
  name: { fontSize: 17, fontWeight: '900', color: colors.text },
  meta: { color: colors.muted, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  rowActions: { flexDirection: 'row', gap: 8 },
  price: { fontWeight: '900', color: colors.text },
  editButton: { borderWidth: 1, borderColor: colors.primary, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7 },
  editText: { color: colors.primary, fontWeight: '900' },
  deleteButton: { borderWidth: 1, borderColor: colors.error, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7 },
  deleteText: { color: colors.error, fontWeight: '900' },
});
}
