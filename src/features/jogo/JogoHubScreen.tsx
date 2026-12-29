import { useRouter } from 'expo-router';
import type { ComponentType } from 'react';
import { ScrollView, View } from 'react-native';

import { useUltimoConcurso } from '@/core/data';
import {
  BarraTopo,
  Cartao,
  ChipInfo,
  IconeAutoAwesome,
  IconeBarChart,
  IconeListAlt,
  LinhaDeBolas,
  Texto,
  coresDasLoterias,
  useTheme,
} from '@/core/designsystem';
import { doSlug, type LoteriaConfig } from '@/core/domain';

import { Aba, rotaDaAba } from './navegacao';
import { dataBR } from './resultados/logica';

export function textoComoFunciona(l: LoteriaConfig): string {
  return l.id === 'LOTOMANIA'
    ? 'Você marca 50 dezenas de 00 a 99 e são sorteadas 20. Acertar 0 também paga.'
    : `Você marca de ${l.minimoMarcadas} a ${l.maximoMarcadas} dezenas, de 01 a ${l.totalDezenas}, e são sorteadas ${l.dezenasSorteadas}.`;
}

/** Chips das faixas de prêmio, da maior para a menor (spec 4.2). */
export function rotulosDasFaixas(l: LoteriaConfig): string[] {
  return Object.keys(l.faixas)
    .map(Number)
    .sort((a, b) => b - a)
    .slice(0, 4)
    .map((k) => {
      const nome = l.faixas[k];
      return k === 0 || /\d/.test(nome) ? nome : `${nome}: ${k}`;
    });
}

export function JogoHubScreen({ loteria: slug }: { loteria: string }) {
  const l = doSlug(slug);
  if (!l) return <NaoEncontrada />;
  return <Hub l={l} />;
}

function NaoEncontrada() {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <BarraTopo titulo="Loteria" fundo={colors.primary} onVoltar={() => router.navigate('/')} />
      <Texto style={{ padding: 16 }}>Loteria não encontrada.</Texto>
    </View>
  );
}

function Atalho({
  Icone,
  cor,
  titulo,
  subtitulo,
  onPress,
}: {
  Icone: ComponentType<{ size?: number; color?: string }>;
  cor: string;
  titulo: string;
  subtitulo: string;
  onPress: () => void;
}) {
  return (
    <Cartao onPress={onPress} minHeight={72} accessibilityLabel={`${titulo}. ${subtitulo}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 14 }}>
        <Icone size={28} color={cor} />
        <View style={{ flex: 1 }}>
          <Texto variant="titleMedium">{titulo}</Texto>
          <Texto variant="bodySmall" muted>
            {subtitulo}
          </Texto>
        </View>
      </View>
    </Cartao>
  );
}

function Hub({ l }: { l: LoteriaConfig }) {
  const { colors, fg } = useTheme();
  const router = useRouter();
  const cor = coresDasLoterias[l.id];
  const { data: ultimo } = useUltimoConcurso(l.id);
  const abrir = (aba: Aba) => router.push(rotaDaAba(l.slugApi, aba));

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <BarraTopo titulo={l.nome} fundo={cor.forte} onVoltar={() => router.navigate('/')} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Cartao style={{ padding: 16, gap: 10 }}>
          <Texto variant="titleMedium">Último resultado</Texto>
          {!ultimo ? (
            <Texto>Ainda sem resultados. Eles chegam na primeira sincronização.</Texto>
          ) : (
            <>
              <Texto muted>{`Concurso ${ultimo.numero} · ${dataBR(ultimo.data)}`}</Texto>
              <LinhaDeBolas dezenas={ultimo.dezenas} loteria={l.id} estilo={() => 'CHEIA'} />
              <Texto muted>{ultimo.acumulou ? 'Acumulou' : 'Teve ganhador na faixa principal'}</Texto>
            </>
          )}
        </Cartao>
        <Atalho Icone={IconeListAlt} cor={fg.escuro(l.id)} titulo="Resultados" subtitulo="Todos os concursos, com filtros" onPress={() => abrir('resultados')} />
        <Atalho Icone={IconeBarChart} cor={fg.escuro(l.id)} titulo="Estatísticas" subtitulo="Ranking, atraso, repetidas e movimentações" onPress={() => abrir('estatisticas')} />
        <Atalho Icone={IconeAutoAwesome} cor={fg.escuro(l.id)} titulo="Montar jogos" subtitulo="Gerador, fechamento e desdobramento" onPress={() => abrir('montar')} />
        <Cartao style={{ padding: 16, gap: 8 }}>
          <Texto variant="labelLarge">Como funciona</Texto>
          <Texto>{textoComoFunciona(l)}</Texto>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {rotulosDasFaixas(l).map((r) => (
              <ChipInfo key={r} rotulo={r} />
            ))}
          </View>
        </Cartao>
      </ScrollView>
    </View>
  );
}

