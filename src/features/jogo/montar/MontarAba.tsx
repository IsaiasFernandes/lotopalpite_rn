import { useCallback, useEffect, useMemo, useRef } from 'react';
import { FlatList, ScrollView, View } from 'react-native';

import { useConcursos, useSalvarJogo, useUltimoConcurso } from '@/core/data';
import {
  Botao,
  Cartao,
  ChipFiltro,
  Folha,
  LinhaDeBolas,
  LinhaSwitch,
  Texto,
  milhar,
  useTheme,
  type LoteriaId,
} from '@/core/designsystem';
import {
  Desdobramento,
  Fechador,
  LIMITE_DE_JOGOS,
  LOTERIAS,
  condicaoDaGarantia,
  criarJogoSalvo,
  gerarJogos,
  type JogoGerado,
} from '@/core/domain';

import { AvisoCondicional, AvisoProbabilidade, Contador, Segmentos, Volante } from '../components/Comuns';
import { MontarContext, useMontar, useMontarStore } from './MontarContext';
import {
  BASES,
  GARANTIAS_POSSIVEIS,
  MODOS,
  TEIMOSINHA,
  resumoFiltros,
  rotuloDaGarantia,
  textoDicaDezenas,
  type Modo,
} from './logica';
import { obterMontarStore } from './store';


export function MontarAba({ loteria, onSalvo }: { loteria: LoteriaId; onSalvo: () => void }) {
  const store = obterMontarStore(loteria);
  return (
    <MontarContext.Provider value={store}>
      <MontarConteudo loteria={loteria} onSalvo={onSalvo} />
    </MontarContext.Provider>
  );
}

function useGerar(loteria: LoteriaId) {
  const store = useMontarStore();
  const { data, isSuccess, isError } = useConcursos(loteria);
  const pronto = isSuccess || isError;
  const gerar = useCallback(() => {
    const { filtros, definirGerados } = store.getState();
    try {
      definirGerados(gerarJogos(loteria, data ?? [], filtros));
    } catch {
      definirGerados([], true);
    }
  }, [store, loteria, data]);
  return { gerar, pronto };
}

function MontarConteudo({ loteria, onSalvo }: { loteria: LoteriaId; onSalvo: () => void }) {
  const { colors, loterias } = useTheme();
  const store = useMontarStore();
  const modo = useMontar((s) => s.modo);
  const escolherModo = useMontar((s) => s.escolherModo);
  const { gerar, pronto } = useGerar(loteria);

  // init { gerar() }: só depois que o histórico carregou (senão "evitar já sorteadas" não valeria)
  // e só uma vez por loteria (o store sobrevive à troca de abas).
  useEffect(() => {
    const s = store.getState();
    if (!pronto || s.iniciou) return;
    s.marcarIniciou();
    gerar();
  }, [pronto, store, gerar]);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 16 }}>
        <Segmentos<Modo> opcoes={MODOS} selecionado={modo} onEscolher={escolherModo} />
      </View>
      <View style={{ flex: 1 }}>
        {modo === 'GERADOR' ? <Gerador loteria={loteria} pronto={pronto} /> : null}
        {modo === 'FECHAMENTO' ? <Fechamento loteria={loteria} /> : null}
        {modo === 'DESDOBRAMENTO' ? <Desdobrar loteria={loteria} /> : null}
      </View>
      {modo === 'GERADOR' ? (
        <View
          style={{
            backgroundColor: colors.surface,
            paddingHorizontal: 16,
            paddingVertical: 10,
            borderTopWidth: 1,
            borderTopColor: colors.outline,
          }}>
          <Botao rotulo="Gerar novos jogos" cor={loterias[loteria].forte} minHeight={52} onPress={gerar} />
        </View>
      ) : null}
      <FolhaFiltros loteria={loteria} gerar={gerar} />
      <FolhaSalvar loteria={loteria} onSalvo={onSalvo} />
    </View>
  );
}

function Gerador({ loteria, pronto }: { loteria: LoteriaId; pronto: boolean }) {
  const erroGerar = useMontar((s) => s.erroGerar);
  const filtros = useMontar((s) => s.filtros);
  const gerados = useMontar((s) => s.gerados);
  const abrirFiltros = useMontar((s) => s.abrirFiltros);
  const pedirSalvar = useMontar((s) => s.pedirSalvar);

  const cabecalho = (
    <View style={{ gap: 12 }}>
      <Cartao style={{ padding: 14, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Texto variant="bodyMedium" style={{ fontWeight: '700' }}>
            {`${filtros.quantidadeDeJogos} jogos de ${filtros.dezenasPorJogo} dezenas`}
          </Texto>
          <Texto variant="bodySmall" muted>
            {resumoFiltros(filtros)}
          </Texto>
        </View>
        <Botao rotulo="Ajustar" variante="contorno" onPress={() => abrirFiltros(true)} />
      </Cartao>
      <AvisoProbabilidade texto="Os filtros escolhem as dezenas a partir do histórico. Isso não muda a chance: toda combinação tem a mesma probabilidade de sair no próximo sorteio." />
    </View>
  );

  const renderItem = useCallback(
    ({ item: jogo, index: i }: { item: JogoGerado; index: number }) => (
      <Cartao style={{ padding: 14, gap: 10 }}>
        <Texto variant="labelMedium" muted>{`JOGO ${i + 1}`}</Texto>
        <LinhaDeBolas dezenas={jogo.dezenas} loteria={loteria} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Texto variant="bodySmall" style={{ flex: 1 }}>
            {`${jogo.pares} pares · ${jogo.impares} ímpares · soma ${jogo.soma}`}
          </Texto>
          <Botao
            rotulo="Salvar"
            variante="contorno"
            accessibilityLabel={`Salvar jogo ${i + 1}`}
            onPress={() =>
              pedirSalvar({
                titulo: `Jogo ${i + 1} do gerador`,
                origem: 'GERADOR',
                dezenas: [...jogo.dezenas],
                apostas: [[...jogo.dezenas]],
              })
            }
          />
        </View>
      </Cartao>
    ),
    [loteria, pedirSalvar],
  );

  return (
    <FlatList
      data={gerados}
      keyExtractor={(j) => j.dezenas.join('-')}
      renderItem={renderItem}
      ListHeaderComponent={cabecalho}
      ListEmptyComponent={
        <Texto style={{ padding: 8 }} accessibilityLiveRegion="polite">
          {!pronto
            ? 'Carregando o histórico…'
            : erroGerar
              ? 'Não foi possível gerar jogos com esses filtros. Ajuste e tente de novo.'
              : 'Toque em "Gerar novos jogos" para começar.'}
        </Texto>
      }
      contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 4, gap: 12 }}
      ListHeaderComponentStyle={{ marginBottom: 0 }}
    />
  );
}

function Fechamento({ loteria }: { loteria: LoteriaId }) {
  const { loterias, fg } = useTheme();
  const l = LOTERIAS[loteria];
  const store = useMontarStore();
  const marcadas = useMontar((s) => s.marcadas);
  const garantia = useMontar((s) => s.garantia);
  const calculando = useMontar((s) => s.calculando);
  const fechamento = useMontar((s) => s.fechamento);
  const alternarDezena = useMontar((s) => s.alternarDezena);
  const escolherGarantia = useMontar((s) => s.escolherGarantia);
  const pedirSalvar = useMontar((s) => s.pedirSalvar);
  const n = marcadas.length;
  const cor = loterias[loteria].forte;

  const total = useMemo(
    () => (n > l.minimoMarcadas ? Desdobramento.resumir(loteria, marcadas).totalDeJogos : null),
    [n, l.minimoMarcadas, loteria, marcadas],
  );

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Ao desmontar (troca de aba), cancela o cálculo pendente e solta o estado "calculando".
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      store.getState().definirCalculando(false);
    },
    [store],
  );

  const calcular = () => {
    const { marcadas: alvo, garantia: g, definirCalculando, definirFechamento } = store.getState();
    definirCalculando(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      let r;
      try {
        r = new Fechador().fechar(loteria, alvo, { acertos: g });
      } catch (e) {
        r = { tipo: 'INDISPONIVEL' as const, motivo: e instanceof Error ? e.message : 'Não foi possível montar o fechamento.' };
      }
      const atual = store.getState();
      // Descarta o resultado se o usuário mudou as dezenas/garantia durante o cálculo.
      if (atual.marcadas === alvo && atual.garantia === g) definirFechamento(r);
      definirCalculando(false);
    }, 30);
  };

  const pronto = fechamento?.tipo === 'PRONTO' ? fechamento : null;

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16, gap: 12 }}>
      <Texto variant="bodyMedium">
        Você escolhe mais dezenas e o app monta menos jogos do que o desdobramento completo, com uma garantia que só vale numa condição.
      </Texto>
      <Texto variant="bodyMedium" style={{ fontWeight: '600' }}>{`Suas dezenas: ${n} marcadas`}</Texto>
      <Volante loteria={loteria} marcadas={marcadas} onAlternar={alternarDezena} />
      <Texto variant="labelLarge">Garantia desejada</Texto>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {GARANTIAS_POSSIVEIS[loteria].map((k) => (
          <ChipFiltro
            key={k}
            rotulo={rotuloDaGarantia(loteria, k)}
            selecionado={garantia === k}
            onPress={() => escolherGarantia(k)}
          />
        ))}
      </View>
      {total !== null ? (
        <Texto variant="bodySmall">{`Desdobramento completo dessas dezenas: ${milhar(total)} jogos.`}</Texto>
      ) : null}
      <Botao
        rotulo={calculando ? 'Calculando…' : 'Montar fechamento'}
        cor={cor}
        minHeight={52}
        desabilitado={!(n > l.minimoMarcadas) || calculando}
        onPress={calcular}
      />
      {fechamento?.tipo === 'INDISPONIVEL' ? <Texto>{fechamento.motivo}</Texto> : null}
      {pronto ? (
        <Cartao style={{ padding: 14, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <Texto color={fg.forte(loteria)} style={{ fontSize: 32, fontWeight: '700' }}>{`${pronto.apostas.length}`}</Texto>
            <Texto>{` jogos de ${l.minimoMarcadas} dezenas`}</Texto>
          </View>
          <Texto variant="bodySmall">
            {pronto.origem === 'TABELA'
              ? 'Da tabela de fechamentos.'
              : 'Calculado no aparelho. Uma tabela pronta costuma usar menos jogos.'}
          </Texto>
        </Cartao>
      ) : null}
      <AvisoCondicional texto={condicaoDaGarantia({ acertos: garantia }, loteria, n)} />
      <Botao
        rotulo="Salvar fechamento"
        cor={cor}
        minHeight={52}
        desabilitado={pronto === null}
        onPress={() =>
          pronto &&
          pedirSalvar({
            titulo: `Fechamento de ${n} dezenas, ${rotuloDaGarantia(loteria, garantia).toLowerCase()}`,
            origem: 'FECHAMENTO',
            dezenas: [...marcadas].sort((a, b) => a - b),
            apostas: pronto.apostas,
          })
        }
      />
    </ScrollView>
  );
}

function Desdobrar({ loteria }: { loteria: LoteriaId }) {
  const { loterias, fg } = useTheme();
  const l = LOTERIAS[loteria];
  const marcadas = useMontar((s) => s.marcadas);
  const alternarDezena = useMontar((s) => s.alternarDezena);
  const pedirSalvar = useMontar((s) => s.pedirSalvar);
  const n = marcadas.length;
  const cor = loterias[loteria].forte;

  const detalhes = useMemo(() => {
    if (n <= l.minimoMarcadas) return null;
    return {
      resumo: Desdobramento.resumir(loteria, marcadas),
      previa: Desdobramento.jogos(loteria, marcadas, 5),
    };
  }, [n, l.minimoMarcadas, loteria, marcadas]);

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16, gap: 12 }}>
      <Texto variant="bodyMedium">
        Desdobrar é marcar mais dezenas e jogar todas as combinações possíveis entre elas. Na Caixa, isso é o mesmo que a aposta múltipla.
      </Texto>
      <Texto variant="bodyMedium" style={{ fontWeight: '600' }}>{`Suas dezenas: ${n} marcadas`}</Texto>
      <Volante loteria={loteria} marcadas={marcadas} onAlternar={alternarDezena} />
      {detalhes === null ? (
        <Texto variant="bodySmall">{`Marque mais de ${l.minimoMarcadas} dezenas para desdobrar.`}</Texto>
      ) : (
        <>
          <Cartao style={{ padding: 14, gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
              <Texto color={fg.forte(loteria)} style={{ fontSize: 32, fontWeight: '700' }}>
                {milhar(detalhes.resumo.totalDeJogos)}
              </Texto>
              <Texto>{` jogos de ${l.minimoMarcadas} dezenas`}</Texto>
            </View>
            <Texto variant="bodySmall">{`O custo é o preço da aposta simples vezes ${milhar(detalhes.resumo.totalDeJogos)}.`}</Texto>
            {detalhes.previa.map((j, i) => (
              <Texto key={i} variant="bodySmall" numberOfLines={2}>
                {`${i + 1}) ${j.map((d) => String(d).padStart(2, '0')).join(' · ')}`}
              </Texto>
            ))}
          </Cartao>
          <Texto variant="bodyMedium">
            {`Se as ${l.dezenasSorteadas} dezenas sorteadas estiverem entre as suas ${n}, um dos jogos acerta o prêmio máximo e outros acertam faixas menores. Se não estiverem, todos podem errar juntos.`}
          </Texto>
          <Botao
            rotulo={detalhes.resumo.cabeNoLimite ? 'Salvar desdobramento' : 'Jogos demais para salvar'}
            cor={cor}
            minHeight={52}
            desabilitado={!detalhes.resumo.cabeNoLimite}
            onPress={() =>
              pedirSalvar({
                titulo: `Desdobramento de ${n} dezenas`,
                origem: 'DESDOBRAMENTO',
                dezenas: [...marcadas].sort((a, b) => a - b),
                apostas: Desdobramento.jogos(loteria, marcadas, Number(LIMITE_DE_JOGOS)),
              })
            }
          />
        </>
      )}
    </ScrollView>
  );
}

function FolhaFiltros({ loteria, gerar }: { loteria: LoteriaId; gerar: () => void }) {
  const { loterias } = useTheme();
  const aberto = useMontar((s) => s.filtrosAbertos);
  const f = useMontar((s) => s.filtros);
  const abrirFiltros = useMontar((s) => s.abrirFiltros);
  const mudarFiltros = useMontar((s) => s.mudarFiltros);
  const mudarQuantidade = useMontar((s) => s.mudarQuantidade);
  const mudarDezenas = useMontar((s) => s.mudarDezenasPorJogo);
  const cor = loterias[loteria].forte;
  return (
    <Folha visivel={aberto} onFechar={() => abrirFiltros(false)}>
      <Texto variant="titleLarge">Ajustar o gerador</Texto>
      <Contador
        rotulo="Quantos jogos"
        valor={f.quantidadeDeJogos}
        onMenos={() => mudarQuantidade(-1)}
        onMais={() => mudarQuantidade(1)}
      />
      <Contador
        rotulo="Dezenas por jogo"
        valor={f.dezenasPorJogo}
        onMenos={() => mudarDezenas(-1)}
        onMais={() => mudarDezenas(1)}
      />
      <Texto variant="bodySmall" muted>
        {textoDicaDezenas(loteria)}
      </Texto>
      <Texto variant="labelLarge">Base no histórico</Texto>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {BASES.map((b) => (
          <ChipFiltro
            key={b.valor}
            rotulo={b.rotulo}
            selecionado={f.base === b.valor}
            onPress={() => mudarFiltros({ base: b.valor })}
            style={{ flexBasis: '48%', flexGrow: 1 }}
          />
        ))}
      </View>
      <Texto variant="labelLarge">Período</Texto>
      <Segmentos
        opcoes={[
          { valor: 50 as number | null, rotulo: 'Últimos 50' },
          { valor: 100, rotulo: 'Últimos 100' },
          { valor: null, rotulo: 'Todos' },
        ]}
        selecionado={f.periodo}
        onEscolher={(periodo) => mudarFiltros({ periodo })}
      />
      <LinhaSwitch
        rotulo="Equilibrar pares e ímpares"
        valor={f.equilibrarParidade}
        onChange={(equilibrarParidade) => mudarFiltros({ equilibrarParidade })}
        corAtiva={cor}
      />
      <LinhaSwitch
        rotulo="Evitar combinações que já saíram"
        valor={f.evitarJaSorteadas}
        onChange={(evitarJaSorteadas) => mudarFiltros({ evitarJaSorteadas })}
        corAtiva={cor}
      />
      <Botao
        rotulo="Aplicar e gerar"
        cor={cor}
        minHeight={52}
        onPress={() => {
          abrirFiltros(false);
          gerar();
        }}
      />
    </Folha>
  );
}

function FolhaSalvar({ loteria, onSalvo }: { loteria: LoteriaId; onSalvo: () => void }) {
  const item = useMontar((s) => s.paraSalvar);
  const teimosinha = useMontar((s) => s.teimosinha);
  const alternarTeimosinha = useMontar((s) => s.alternarTeimosinha);
  const cancelarSalvar = useMontar((s) => s.cancelarSalvar);
  const { data: ultimo } = useUltimoConcurso(loteria);
  const salvar = useSalvarJogo();
  const { colors } = useTheme();

  const { reset: resetarSalvar } = salvar;
  useEffect(() => {
    resetarSalvar();
  }, [item, resetarSalvar]);

  const confirmar = () => {
    if (!item) return;
    salvar.mutate(
      criarJogoSalvo({
        loteria,
        titulo: item.titulo,
        origem: item.origem,
        dezenas: item.dezenas,
        apostas: item.apostas,
        primeiroConcurso: (ultimo?.numero ?? 0) + 1,
        quantidadeDeConcursos: teimosinha ? TEIMOSINHA : 1,
      }),
      {
        onSuccess: () => {
          cancelarSalvar();
          onSalvo();
        },
      },
    );
  };

  return (
    <Folha visivel={item !== null} onFechar={cancelarSalvar}>
      <Texto variant="titleLarge">Salvar em Meus jogos</Texto>
      {item ? (
        <>
          <Texto variant="bodySmall">{item.titulo}</Texto>
          <LinhaDeBolas dezenas={item.dezenas} loteria={loteria} />
        </>
      ) : null}
      <Texto variant="labelLarge">Conferir em</Texto>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <ChipFiltro rotulo="Próximo concurso" selecionado={!teimosinha} onPress={() => teimosinha && alternarTeimosinha()} />
        <ChipFiltro
          rotulo={`Teimosinha: ${TEIMOSINHA} concursos`}
          selecionado={teimosinha}
          onPress={() => !teimosinha && alternarTeimosinha()}
        />
      </View>
      {salvar.isError ? (
        <Texto variant="bodySmall" color={colors.secondary} accessibilityLiveRegion="polite">
          Não foi possível salvar o jogo. Tente de novo.
        </Texto>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Botao rotulo="Cancelar" variante="contorno" minHeight={52} style={{ flex: 1 }} onPress={cancelarSalvar} />
        <Botao rotulo={salvar.isPending ? 'Salvando…' : 'Salvar'} minHeight={52} style={{ flex: 1 }} desabilitado={salvar.isPending} onPress={confirmar} />
      </View>
    </Folha>
  );
}
