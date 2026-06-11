import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { uploadMealImage } from '../../cloudinary';
import { useAuth } from '../../contexts/AuthContext';
import { useThemeColors } from '../../contexts/ThemeContext';
import { createMeal, subscribeOwnedKitchen } from '../../firestoreService';
import { MealCategory } from '../../types';

const categoryOptions = Object.values(MealCategory);
const dietaryOptions = ['Vegetarian', 'Contains Dairy', 'Contains Nuts'];
const attributeOptions = ['Traditional', 'Curry', 'Spicy', 'Contains Chili', 'Breakfast', 'Lunch', 'Dinner'];

function toggleOption(list, option) {
  return list.includes(option) ? list.filter((item) => item !== option) : [...list, option];
}

export default function AddMealScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [kitchen, setKitchen] = useState(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [categories, setCategories] = useState(['Traditional']);
  const [dietaryTags, setDietaryTags] = useState([]);
  const [attributeTags, setAttributeTags] = useState(['Traditional']);
  const [description, setDescription] = useState('');
  const [asset, setAsset] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = createStyles(colors, insets);

  useEffect(() => subscribeOwnedKitchen(user, setKitchen), [user]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      // expo-image-picker v17+: MediaTypeOptions is deprecated.
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.82,
    });

    if (!result.canceled) setAsset(result.assets[0]);
  };

  const saveMeal = async () => {
    if (!name.trim() || !price || !categories.length) {
      Alert.alert('Missing details', 'Add a meal name, price, and at least one category.');
      return;
    }

    setIsSaving(true);
    try {
      let image = null;
      if (asset) {
        const uploaded = await uploadMealImage(asset);
        image = uploaded.url;
      }

      const kitchenOwnerId = kitchen?.ownerId || user?.id;
      const kitchenId = kitchen?.id || kitchenOwnerId;
      if (!kitchenOwnerId) throw new Error('No kitchen owner was found for this account.');

      await createMeal({
        name: name.trim(),
        price: Number(price),
        category: categories[0],
        categories,
        cuisine: categories[0],
        tags: [...new Set([...categories, ...dietaryTags, ...attributeTags])],
        dietaryTags,
        attributes: attributeTags,
        description: description.trim(),
        image,
        images: image ? [image] : [],
        kitchenId,
        kitchenPartnerId: kitchenOwnerId,
        kitchenName: kitchen?.name || user?.name || 'Kitchen',
        preparationTime: 30,
        isVegetarian: dietaryTags.includes('Vegetarian'),
        containsDairy: dietaryTags.includes('Contains Dairy'),
        containsNuts: dietaryTags.includes('Contains Nuts'),
        isSpicy: attributeTags.includes('Spicy') || attributeTags.includes('Contains Chili'),
        containsChili: attributeTags.includes('Contains Chili'),
        isOpen: true,
      });

      Alert.alert('Meal added', 'Your menu has been updated.');
      router.replace('/(tabs)/menu');
    } catch (error) {
      Alert.alert('Could not save meal', error.message || 'Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Text style={styles.title}>Add meal</Text>
        <Pressable style={styles.imagePicker} onPress={pickImage}>
          {asset ? <Image source={{ uri: asset.uri }} style={styles.preview} /> : <Text style={styles.imageText}>Choose image</Text>}
        </Pressable>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Meal name" placeholderTextColor={colors.subtle} />
        <TextInput style={styles.input} value={price} onChangeText={setPrice} placeholder="Price" placeholderTextColor={colors.subtle} keyboardType="decimal-pad" />
        <TagSection title="Categories" options={categoryOptions} selected={categories} onToggle={(option) => setCategories((items) => toggleOption(items, option))} styles={styles} />
        <TagSection title="Dietary indicators" options={dietaryOptions} selected={dietaryTags} onToggle={(option) => setDietaryTags((items) => toggleOption(items, option))} styles={styles} />
        <TagSection title="Attributes" options={attributeOptions} selected={attributeTags} onToggle={(option) => setAttributeTags((items) => toggleOption(items, option))} styles={styles} />
        <TextInput
          style={[styles.input, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder="Description"
          placeholderTextColor={colors.subtle}
          multiline
          scrollEnabled
        />
        <Pressable style={[styles.saveButton, isSaving && styles.disabled]} onPress={saveMeal} disabled={isSaving}>
          <Text style={styles.saveText}>{isSaving ? 'Saving...' : 'Save meal'}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function TagSection({ title, options, selected, onToggle, styles }) {
  return (
    <View style={styles.optionSection}>
      <Text style={styles.optionTitle}>{title}</Text>
      <View style={styles.chipRow}>
        {options.map((option) => {
          const active = selected.includes(option);
          return (
            <Pressable key={option} style={[styles.chip, active && styles.chipActive]} onPress={() => onToggle(option)}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{option}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function createStyles(colors, insets) {
  return StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingTop: Math.max(insets.top + 16, 32), paddingBottom: Math.max(insets.bottom + 32, 48), backgroundColor: colors.background, flexGrow: 1 },
  title: { fontSize: 28, fontWeight: '900', color: colors.text, marginBottom: 16 },
  imagePicker: { height: 190, backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginBottom: 14, overflow: 'hidden' },
  preview: { width: '100%', height: '100%' },
  imageText: { color: colors.primaryDark, fontWeight: '900' },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, color: colors.text, borderRadius: 8, padding: 14, fontSize: 16, marginBottom: 12 },
  textArea: { minHeight: 150, textAlignVertical: 'top' },
  optionSection: { marginBottom: 12 },
  optionTitle: { color: colors.text, fontWeight: '900', marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: colors.surface },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  chipText: { color: colors.muted, fontWeight: '800' },
  chipTextActive: { color: colors.primaryDark },
  saveButton: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 14, alignItems: 'center' },
  disabled: { opacity: 0.5 },
  saveText: { color: '#fff', fontWeight: '900', fontSize: 16 },
});
}
