import { Redirect, useLocalSearchParams } from 'expo-router';

export default function CookAlias() {
  const { id } = useLocalSearchParams();
  return <Redirect href={`/kitchen/${id}`} />;
}
