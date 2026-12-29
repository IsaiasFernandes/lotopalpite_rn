import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useSincronizar } from '@/core/data';
import { AvisoSemVinculo, Cartao, Divisor, Texto, useTheme } from '@/core/designsystem';

export const TEXTO_PROBABILIDADES =
  'Cada sorteio é independente e todas as combinações têm a mesma chance. Na Mega-Sena, uma aposta simples acerta a sena com chance de 1 em 50.063.860. As estatísticas do app descrevem o que já saiu; nenhuma dezena fica mais provável por estar atrasada ou por sair muito.';

function Item({
  titulo,
  subtitulo,
  onPress,
  expandido,
}: {
  titulo: string;
  subtitulo: string;
  onPress: () => void;
  expandido?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${titulo}. ${subtitulo}`}
      accessibilityState={expandido === undefined ? undefined : { expanded: expandido }}
      onPress={onPress}
      style={{ minHeight: 64, paddingHorizontal: 16, paddingVertical: 12, justifyContent: 'center' }}>
      <Texto variant="bodyMedium" style={{ fontSize: 16 }}>
        {titulo}
      </Texto>
      <Texto variant="bodySmall" muted>
        {subtitulo}
      </Texto>
    </Pressable>
  );
}

export function AjustesScreen() {
  const { colors } = useTheme();
  const [aberto, setAberto] = useState<'prob' | 'dados' | null>(null);
  const sincronizar = useSincronizar();
  const alternar = (k: 'prob' | 'dados') => setAberto((a) => (a === k ? null : k));

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Texto variant="headlineMedium" accessibilityRole="header">
        Ajustes
      </Texto>
      <Cartao style={{ overflow: 'hidden' }}>
        <Item
          titulo="Atualizar resultados agora"
          subtitulo="Busca os concursos novos das 4 loterias"
          onPress={() => sincronizar.mutate(undefined)}
        />
        <Divisor />
        <Item
          titulo="Sobre as probabilidades"
          subtitulo="Por que estatística não aumenta a chance"
          expandido={aberto === 'prob'}
          onPress={() => alternar('prob')}
        />
        {aberto === 'prob' ? (
          <View style={{ padding: 16 }}>
            <Texto>{TEXTO_PROBABILIDADES}</Texto>
          </View>
        ) : null}
        <Divisor />
        <Item
          titulo="De onde vêm os dados"
          subtitulo="Resultados públicos e aviso legal"
          expandido={aberto === 'dados'}
          onPress={() => alternar('dados')}
        />
        {aberto === 'dados' ? (
          <View style={{ padding: 16 }}>
            <AvisoSemVinculo />
          </View>
        ) : null}
      </Cartao>
    </ScrollView>
  );
}
