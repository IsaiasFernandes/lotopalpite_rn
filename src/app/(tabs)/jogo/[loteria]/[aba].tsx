import { useLocalSearchParams } from 'expo-router';

import { JogoAbasScreen, abaValida } from '@/features/jogo';

export default function Route() {
  const { loteria, aba } = useLocalSearchParams<{ loteria: string; aba: string }>();
  return <JogoAbasScreen loteria={loteria} aba={abaValida(aba)} />;
}
