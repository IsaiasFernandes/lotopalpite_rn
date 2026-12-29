import { useLocalSearchParams } from 'expo-router';

import { JogoHubScreen } from '@/features/jogo';

export default function Route() {
  const { loteria } = useLocalSearchParams<{ loteria: string }>();
  return <JogoHubScreen loteria={loteria} />;
}
