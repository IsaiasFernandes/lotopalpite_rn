import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useConcursos } from '@/core/data';
import {
  Bola,
  Cartao,
  Texto,
  acentos,
  formatarDezena,
  radii,
  useTheme,
  type LoteriaId,
} from '@/core/designsystem';

import { Contador, Segmentos } from '../components/Comuns';
import { LinhaBarra } from '../components/LinhaBarra';
import {
  ESCOLHAS_INICIAIS,
  TITULOS_DAS_VISOES,
  calcularConteudo,
  clampTop,
  mostraPeriodo,
  nivelDeCalor,
  textoDeAtraso,
  visoesDisponiveis,
  type ConteudoEstatistica,
  type EscolhasEstatistica,
  type Visao,
} from './logica';

export function EstatisticasAba({ loteria }: { loteria: LoteriaId }) {
  const { colors } = useTheme();
  const { data } = useConcursos(loteria);
  const [escolhas, setEscolhas] = useState<EscolhasEstatistica>(ESCOLHAS_INICIAIS);
  const [menuAberto, setMenuAberto] = useState(false);
  const visoes = useMemo(() => visoesDisponiveis(loteria), [loteria]);

  const conteudo = useMemo(
    () => calcularConteudo(loteria, data ?? [], escolhas),
    [loteria, data, escolhas],
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ver: ${TITULOS_DAS_VISOES[escolhas.visao]}`}
          accessibilityState={{ expanded: menuAberto }}
          onPress={() => setMenuAberto((a) => !a)}
          style={{
            minHeight: 56,
            borderWidth: 1,
            borderColor: colors.outline,
            borderRadius: radii.small,
            backgroundColor: colors.surface,
            paddingHorizontal: 16,
            justifyContent: 'center',
          }}>
          <Texto variant="bodySmall" muted>
            Ver
          </Texto>
          <Texto variant="bodyMedium" color={colors.onSurface}>
            {TITULOS_DAS_VISOES[escolhas.visao]}
          </Texto>
        </Pressable>
        {menuAberto ? (
          <Cartao style={{ marginTop: 4 }}>
            {visoes.map((v: Visao) => (
              <Pressable
                key={v}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: v === escolhas.visao }}
                onPress={() => {
                  setEscolhas((e) => ({ ...e, visao: v }));
                  setMenuAberto(false);
                }}
                style={{ minHeight: 48, paddingHorizontal: 16, justifyContent: 'center' }}>
                <Texto variant="bodyMedium" color={colors.onSurface}>
                  {TITULOS_DAS_VISOES[v]}
                </Texto>
              </Pressable>
            ))}
          </Cartao>
        ) : null}
      </View>

      {mostraPeriodo(escolhas.visao) ? (
        <Segmentos
          opcoes={[
            { valor: 10 as number | null, rotulo: 'Últimos 10' },
            { valor: 50, rotulo: 'Últimos 50' },
            { valor: null, rotulo: 'Todos' },
          ]}
          selecionado={escolhas.periodo}
          onEscolher={(periodo) => setEscolhas((e) => ({ ...e, periodo }))}
        />
      ) : null}

      <Conteudo
        loteria={loteria}
        conteudo={conteudo}
        topN={escolhas.topN}
        onTop={(delta) => setEscolhas((e) => ({ ...e, topN: clampTop(e.topN + delta) }))}
      />

      <Texto variant="bodySmall" muted>
        Isto descreve o que já saiu. Cada sorteio é independente.
      </Texto>
    </ScrollView>
  );
}

function Conteudo({
  loteria,
  conteudo,
  topN,
  onTop,
}: {
  loteria: LoteriaId;
  conteudo: ConteudoEstatistica;
  topN: number;
  onTop: (delta: number) => void;
}) {
  const { loterias, fg } = useTheme();
  const cor = loterias[loteria];
  switch (conteudo.tipo) {
    case 'vazio':
      return <Texto>Ainda sem concursos no aparelho.</Texto>;
    case 'ranking': {
      const max = Math.max(1, ...conteudo.itens.map((i) => i.vezes));
      return (
        <Cartao style={{ padding: 14, gap: 10 }}>
          <Contador rotulo="Mais sorteados · top" valor={topN} onMenos={() => onTop(-1)} onMais={() => onTop(1)} />
          {conteudo.itens.map((it, i) => (
            <LinhaBarra
              key={it.dezena}
              rotuloEsquerda={`${i + 1}º`}
              esquerda={<Bola dezena={it.dezena} loteria={loteria} estilo="CHEIA" tamanho={32} />}
              fracao={it.vezes / max}
              cor={cor.forte}
              valor={`${it.vezes} vezes`}
            />
          ))}
        </Cartao>
      );
    }
    case 'atrasos': {
      const max = Math.max(1, ...conteudo.itens.map((i) => i.concursosSemSair));
      return (
        <Cartao style={{ padding: 14, gap: 10 }}>
          <Texto variant="titleMedium">Há mais tempo sem sair</Texto>
          {conteudo.itens.map((it) => (
            <LinhaBarra
              key={it.dezena}
              esquerda={<Bola dezena={it.dezena} loteria={loteria} estilo="NORMAL" tamanho={32} />}
              fracao={it.concursosSemSair / max}
              cor={acentos.atrasoBarra}
              valor={textoDeAtraso(it.concursosSemSair)}
            />
          ))}
        </Cartao>
      );
    }
    case 'distribuicao':
      return (
        <Cartao style={{ padding: 14, gap: 10 }}>
          <Texto variant="titleMedium">{conteudo.titulo}</Texto>
          <Texto variant="bodySmall" muted>
            {conteudo.descricao}
          </Texto>
          {conteudo.linhas.map((l) => (
            <LinhaBarra
              key={l.rotulo}
              rotuloEsquerda={l.rotulo}
              larguraRotulo={150}
              fracao={l.percentual / 100}
              cor={cor.forte}
              valor={`${Math.trunc(l.percentual)}%`}
              larguraValor={48}
            />
          ))}
        </Cartao>
      );
    case 'combinacoes':
      return (
        <View style={{ gap: 10 }}>
          {conteudo.cartoes.map((c) => (
            <Cartao key={c.titulo} style={{ padding: 14, gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Texto variant="titleMedium" style={{ flex: 1 }}>
                  {c.titulo}
                </Texto>
                <Texto color={fg.forte(loteria)} style={{ fontSize: 22, fontWeight: '700' }}>
                  {`${c.contagem}`}
                </Texto>
              </View>
              <Texto variant="bodySmall">{c.subtitulo}</Texto>
            </Cartao>
          ))}
        </View>
      );
    case 'movimentacoes':
      return loteria === 'LOTOMANIA' ? (
        <MapaDeCalor linhas={conteudo.linhas} />
      ) : (
        <TabelaMovimentacoes loteria={loteria} conteudo={conteudo} />
      );
  }
}

function MapaDeCalor({ linhas }: { linhas: Extract<ConteudoEstatistica, { tipo: 'movimentacoes' }>['linhas'] }) {
  const porDezena = new Map(linhas.map((l) => [l.dezena, l.total]));
  return (
    <Cartao style={{ padding: 14, gap: 10 }}>
      <Texto variant="bodySmall">Quantas vezes cada dezena saiu nos últimos 10 concursos.</Texto>
      <View style={{ gap: 3 }}>
        {Array.from({ length: 10 }, (_, r) => (
          <View key={r} style={{ flexDirection: 'row', gap: 3 }}>
            {Array.from({ length: 10 }, (_, c) => {
              const d = r * 10 + c;
              const total = porDezena.get(d) ?? 0;
              const n = nivelDeCalor(total);
              return (
                <View
                  key={d}
                  accessible
                  accessibilityLabel={`Dezena ${formatarDezena(d)}: ${total} vezes`}
                  style={{
                    flex: 1,
                    height: 30,
                    borderRadius: radii.celulaHeatmap,
                    backgroundColor: acentos.heatmapFundo[n],
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Texto color={acentos.heatmapTexto[n]} style={{ fontSize: 11 }}>
                    {formatarDezena(d)}
                  </Texto>
                </View>
              );
            })}
          </View>
        ))}
      </View>
      <Texto variant="bodySmall">Claro: 0 vezes · escuro: 4 ou mais</Texto>
    </Cartao>
  );
}

function TabelaMovimentacoes({
  loteria,
  conteudo,
}: {
  loteria: LoteriaId;
  conteudo: Extract<ConteudoEstatistica, { tipo: 'movimentacoes' }>;
}) {
  const { loterias, fg } = useTheme();
  const cor = loterias[loteria];
  return (
    <Cartao style={{ padding: 14, gap: 10 }}>
      <Texto variant="bodySmall">Cada linha é uma dezena e cada coluna um dos últimos 10 concursos.</Texto>
      <ScrollView horizontal showsHorizontalScrollIndicator>
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Texto style={{ width: 40, fontSize: 11, fontWeight: '700' }}>Dez.</Texto>
            {conteudo.concursos.map((n) => (
              <Texto key={n} muted style={{ width: 28, fontSize: 10, textAlign: 'center' }}>
                {String(n).slice(-3)}
              </Texto>
            ))}
            <Texto style={{ width: 40, fontSize: 11, fontWeight: '700', textAlign: 'right' }}>Total</Texto>
          </View>
          {conteudo.linhas.map((l) => (
            <View key={l.dezena} style={{ flexDirection: 'row', alignItems: 'center', height: 28 }}>
              <Texto color={fg.escuro(loteria)} style={{ width: 40, fontWeight: '700' }}>
                {formatarDezena(l.dezena)}
              </Texto>
              {l.saiuEm.map((saiu, i) => (
                <View key={i} style={{ width: 28, alignItems: 'center' }}>
                  <View
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 7,
                      backgroundColor: saiu ? cor.forte : acentos.trilhaBarra,
                    }}
                  />
                </View>
              ))}
              <Texto style={{ width: 40, textAlign: 'right' }}>{`${l.total}`}</Texto>
            </View>
          ))}
        </View>
      </ScrollView>
    </Cartao>
  );
}
