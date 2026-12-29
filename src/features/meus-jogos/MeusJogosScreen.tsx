import { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useConcursos, useJogosSalvos, useRemoverJogo } from '@/core/data';
import {
  Botao,
  Cartao,
  ChipFiltro,
  ChipInfo,
  LinhaDeBolas,
  Texto,
  coresDasLoterias,
  useTheme,
} from '@/core/designsystem';
import { LOTERIAS, TODAS_LOTERIAS, type LoteriaId } from '@/core/domain';

import { useBacktest } from './useBacktest';
import { HISTORICO, montarItens, textoDaConferencia, textoDoHistorico, type ItemJogo } from './logica';

function CartaoJogoSalvo({ item, onRemover }: { item: ItemJogo; onRemover: (id: number) => void }) {
  const { colors, fg } = useTheme();
  const j = item.jogo;
  const l = LOTERIAS[j.loteria];
  const cores = coresDasLoterias[j.loteria];
  const sorteadas = new Set(item.conferido?.dezenas ?? []);
  return (
    <Cartao style={{ padding: 14, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <ChipInfo rotulo={l.nome} fundo={cores.claro} cor={cores.escuro} />
        <Texto variant="bodySmall" style={{ flex: 1, paddingLeft: 8 }}>
          {j.titulo}
        </Texto>
        <Botao
          rotulo="Remover"
          variante="texto"
          accessibilityLabel={`Remover ${j.titulo}`}
          onPress={() => onRemover(j.id)}
        />
      </View>
      <LinhaDeBolas dezenas={j.dezenas} loteria={j.loteria} estilo={(d) => (sorteadas.has(d) ? 'ACERTO' : 'APAGADA')} />
      <Texto variant="titleSmall" color={item.faixas.length > 0 ? fg.premio : colors.onSurface}>
        {textoDaConferencia(item)}
      </Texto>
      {j.apostas.length > 1 ? <Texto variant="bodySmall">{`${j.apostas.length} apostas`}</Texto> : null}
      <Texto variant="bodySmall" muted>
        {textoDoHistorico(item)}
      </Texto>
    </Cartao>
  );
}

export function MeusJogosScreen() {
  const { colors } = useTheme();
  const [filtro, setFiltro] = useState<LoteriaId | null>(null);
  const { data: jogos } = useJogosSalvos(filtro);
  const remover = useRemoverJogo();
  const mega = useConcursos('MEGA_SENA', HISTORICO).data;
  const quina = useConcursos('QUINA', HISTORICO).data;
  const facil = useConcursos('LOTOFACIL', HISTORICO).data;
  const mania = useConcursos('LOTOMANIA', HISTORICO).data;

  const porLoteria = useMemo(
    () => ({ MEGA_SENA: mega, QUINA: quina, LOTOFACIL: facil, LOTOMANIA: mania }),
    [mega, quina, facil, mania],
  );
  const vezes = useBacktest(jogos ?? [], porLoteria);
  // `vezes` lê o cache a cada render; o hook força novo render quando um cálculo termina.
  const itens = montarItens(jogos ?? [], porLoteria, vezes);
  const insets = useSafeAreaInsets();

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={itens}
      keyExtractor={(i) => String(i.jogo.id)}
      contentContainerStyle={{ padding: 16, paddingTop: 16 + insets.top, gap: 14 }}
      ListHeaderComponent={
        <View style={{ gap: 14 }}>
          <View style={{ gap: 4 }}>
            <Texto variant="headlineMedium" accessibilityRole="header">
              Meus jogos
            </Texto>
            <Texto muted>Ficam salvos só neste celular e são conferidos sozinhos a cada sorteio.</Texto>
          </View>
          {remover.isError ? (
            <Texto color={colors.secondary} accessibilityLiveRegion="polite">
              Não foi possível remover o jogo. Tente de novo.
            </Texto>
          ) : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            <ChipFiltro rotulo="Todos" selecionado={filtro === null} onPress={() => setFiltro(null)} />
            {TODAS_LOTERIAS.map((l) => (
              <ChipFiltro key={l.id} rotulo={l.nome} selecionado={filtro === l.id} onPress={() => setFiltro(l.id)} />
            ))}
          </ScrollView>
        </View>
      }
      renderItem={({ item }) => <CartaoJogoSalvo item={item} onRemover={(id) => remover.mutate(id)} />}
      ListEmptyComponent={
        <Texto style={{ padding: 8 }}>Nenhum jogo salvo aqui ainda. Use Montar jogos e toque em Salvar.</Texto>
      }
    />
  );
}
