import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra || Constants.manifest?.extra || {};

export async function uploadMealImage(asset) {
  if (!asset?.uri) {
    throw new Error('Choose an image before saving this dish.');
  }

  const cloudName = extra.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = extra.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    throw new Error('Cloudinary is not configured for mobile uploads.');
  }

  const fileName = asset.fileName || `letsema-meal-${Date.now()}.jpg`;
  const fileType = asset.mimeType || 'image/jpeg';
  const uploadData = new FormData();

  uploadData.append('file', {
    uri: asset.uri,
    name: fileName,
    type: fileType,
  });
  uploadData.append('upload_preset', uploadPreset);
  uploadData.append('folder', 'letsema/meals');

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: uploadData,
  });

  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    throw new Error(details.error?.message || 'Cloudinary rejected the image upload.');
  }

  const uploadedImage = await response.json();
  return {
    url: uploadedImage.secure_url,
    publicId: uploadedImage.public_id,
  };
}
