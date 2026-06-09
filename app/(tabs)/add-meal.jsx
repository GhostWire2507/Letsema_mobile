import React, { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';

import { useAuth } from '../../contexts/AuthContext';
import { createMeal } from '../../firestoreService';
import { uploadMealImage } from '../../cloudinary';

export default function AddMealScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Traditional');
  const [description, setDescription] = useState('');
  const [asset, setAsset] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.82,
    });

    if (!result.canceled) setAsset(result.assets[0]);
  };

  const saveMeal = async () => {
    if (!name || !price) {
      Alert.alert('Missing details', 'Add a meal name and price.');
      return;
    }

    setIsSaving(true);
    try {
      let image = null;
      if (asset) {
        const uploaded = await uploadMealImage(asset);
        image = uploaded.url;
      }

      await createMeal({
        name,
        price: Number(price),
        category,
        description,
        image,
        images: image ? [image] : [],
        kitchenId: user?.id,
        kitchenPartnerId: user?.id,
        kitchenName: user?.name || 'Kitchen',
        preparationTime: 30,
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
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Add meal</Text>
      <Pressable style={styles.imagePicker} onPress={pickImage}>
        {asset ? <Image source={{ uri: asset.uri }} style={styles.preview} /> : <Text style={styles.imageText}>Choose image</Text>}
      </Pressable>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Meal name" />
      <TextInput style={styles.input} value={price} onChangeText={setPrice} placeholder="Price" keyboardType="decimal-pad" />
      <TextInput style={styles.input} value={category} onChangeText={setCategory} placeholder="Category" />
      <TextInput
        style={[styles.input, styles.textArea]}
        value={description}
        onChangeText={setDescription}
        placeholder="Description"
        multiline
      />
      <Pressable style={[styles.saveButton, isSaving && styles.disabled]} onPress={saveMeal} disabled={isSaving}>
        <Text style={styles.saveText}>{isSaving ? 'Saving...' : 'Save meal'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, backgroundColor: '#F8F8F7', flexGrow: 1 },
  title: { fontSize: 28, fontWeight: '900', color: '#161616', marginBottom: 16 },
  imagePicker: { height: 190, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#ddd', alignItems: 'center', justifyContent: 'center', marginBottom: 14, overflow: 'hidden' },
  preview: { width: '100%', height: '100%' },
  imageText: { color: '#3A7D44', fontWeight: '900' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 14, fontSize: 16, marginBottom: 12 },
  textArea: { minHeight: 110, textAlignVertical: 'top' },
  saveButton: { backgroundColor: '#3A7D44', borderRadius: 8, paddingVertical: 14, alignItems: 'center' },
  disabled: { opacity: 0.5 },
  saveText: { color: '#fff', fontWeight: '900', fontSize: 16 },
});
