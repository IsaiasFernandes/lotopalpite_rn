import { useNavigation, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useJogosSalvos, useUltimoConcurso } from '@/core/data';
import {
  AvisoSemVinculo,
  Botao,
  Cartao,
  IconeDoJogo,
  Texto,
  useTheme,
} from '@/core/designsystem';
import { TODAS_LOTERIAS, type LoteriaConfig } from '@/core/domain';

import { resetarPilhaDeJogo } from '../jogo/navegacao';
import { contarPremiadosNoUltimo, textoDaRegra, textoDoUltimo, textoJogosSalvos } from './logica';

function CartaoLoteria({ l, ultimo, onPress }: { l: LoteriaConfig; ultimo: number | null; onPress: () => void }) {
  const { fg } = useTheme();
  return (
    <Cartao
      onPress={onPress}
      accessibilityLabel={`${l.nome}. ${textoDoUltimo(ultimo)}`}
      style={{ flex: 1, padding: 14, gap: 10 }}>
      <IconeDoJogo loteria={l.id} />
      <Texto variant="titleMedium">{l.nome}</Texto>
      <Texto variant="bodySmall" muted>
        {textoDaRegra(l)}
      </Texto>
      <Texto variant="labelMedium" color={fg.escuro(l.id)}>
        {textoDoUltimo(ultimo)}
      </Texto>
    </Cartao>
  );
}

export function InicioScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const mega = useUltimoConcurso('MEGA_SENA').data ?? null;
  const quina = useUltimoConcurso('QUINA').data ?? null;
  const facil = useUltimoConcurso('LOTOFACIL').data ?? null;
  const mania = useUltimoConcurso('LOTOMANIA').data ?? null;
  const { data: jogos } = useJogosSalvos();

  const ultimos = useMemo(
    () => ({ MEGA_SENA: mega, QUINA: quina, LOTOFACIL: facil, LOTOMANIA: mania }),
    [mega, quina, facil, mania],
  );
  const premiados = useMemo(() => contarPremiadosNoUltimo(jogos ?? [], ultimos), [jogos, ultimos]);

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={TODAS_LOTERIAS}
      numColumns={2}
      keyExtractor={(l) => l.id}
      contentContainerStyle={{ padding: 16, paddingTop: 16 + insets.top, gap: 12 }}
      columnWrapperStyle={{ gap: 12 }}
      ListHeaderComponent={
        <View style={{ gap: 4 }}>
          <Texto variant="headlineMedium" accessibilityRole="header">
            Escolha um jogo
          </Texto>
          <Texto muted>Resultados, estatísticas e ferramentas de cada loteria.</Texto>
        </View>
      }
      renderItem={({ item: l }) => (
        <CartaoLoteria
          l={l}
          ultimo={ultimos[l.id]?.numero ?? null}
          onPress={() => {
            resetarPilhaDeJogo(navigation as never);
            router.navigate(`/jogo/${l.slugApi}`);
          }}
        />
      )}
      ListFooterComponent={
        <View style={{ gap: 12 }}>
          <Cartao style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Texto variant="titleMedium">Seus jogos</Texto>
              <Texto variant="bodySmall" muted>
                {textoJogosSalvos(jogos?.length ?? 0, premiados)}
              </Texto>
            </View>
            <Botao rotulo="Ver jogos" onPress={() => router.navigate('/meus-jogos')} />
          </Cartao>
          <AvisoSemVinculo />
        </View>
      }
    />
  );
}
