import { useCallback, useMemo, useState } from 'react';
import { FlatList, TextInput, View } from 'react-native';

import { useConcursos } from '@/core/data';
import {
  Botao,
  Cartao,
  IconeFilterList,
  LinhaDeBolas,
  LinhaSwitch,
  Texto,
  useTheme,
  type LoteriaId,
} from '@/core/designsystem';
import type { Concurso } from '@/core/domain';

import { Segmentos } from '../components/Comuns';
import {
  FILTROS_INICIAIS,
  aplicarFiltros,
  dataBR,
  resumoDosResultados,
  sanitizarDezena,
  type FiltrosResultados,
} from './logica';

export function ResultadosAba({ loteria }: { loteria: LoteriaId }) {
  const { colors, loterias } = useTheme();
  const cor = loterias[loteria];
  const { data } = useConcursos(loteria);
  const [f, setF] = useState<FiltrosResultados>(FILTROS_INICIAIS);

  const { concursos, totalNoPeriodo, dezena } = useMemo(() => aplicarFiltros(data ?? [], f), [data, f]);

  const renderItem = useCallback(
    ({ item: c }: { item: Concurso }) => (
      <Cartao style={{ padding: 14, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Texto variant="titleMedium" style={{ flex: 1 }}>{`Concurso ${c.numero}`}</Texto>
          <Texto muted>{dataBR(c.data)}</Texto>
        </View>
        <LinhaDeBolas dezenas={c.dezenas} loteria={loteria} estilo={(d) => (d === dezena ? 'ACERTO' : 'NORMAL')} />
        <Texto muted>{c.acumulou ? 'Acumulou' : 'Teve ganhador'}</Texto>
      </Cartao>
    ),
    [loteria, dezena],
  );

  const cabecalho = (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Texto variant="bodySmall" muted style={{ marginBottom: 4 }}>
            Contém a dezena
          </Texto>
          <TextInput
            accessibilityLabel="Contém a dezena"
            value={f.textoDezena}
            onChangeText={(t) => setF((x) => ({ ...x, textoDezena: sanitizarDezena(t) }))}
            keyboardType="number-pad"
            maxLength={2}
            style={{
              height: 56,
              borderWidth: 1,
              borderColor: colors.outline,
              borderRadius: 10,
              paddingHorizontal: 16,
              fontSize: 16,
              color: colors.onSurface,
              backgroundColor: colors.surface,
            }}
          />
        </View>
        <Botao
          rotulo="Filtros"
          variante="contorno"
          minHeight={56}
          icone={<IconeFilterList size={20} color={colors.primary} />}
          onPress={() => setF((x) => ({ ...x, painelAberto: !x.painelAberto }))}
        />
      </View>
      {f.painelAberto ? (
        <Cartao style={{ padding: 14, gap: 10 }}>
          <Texto variant="labelLarge">Período</Texto>
          <Segmentos
            opcoes={[
              { valor: 10 as number | null, rotulo: 'Últimos 10' },
              { valor: 50, rotulo: 'Últimos 50' },
              { valor: null, rotulo: 'Todos' },
            ]}
            selecionado={f.periodo}
            onEscolher={(periodo) => setF((x) => ({ ...x, periodo }))}
          />
          <LinhaSwitch
            rotulo="Só concursos que acumularam"
            valor={f.soAcumulados}
            onChange={(soAcumulados) => setF((x) => ({ ...x, soAcumulados }))}
            corAtiva={cor.forte}
          />
        </Cartao>
      ) : null}
      <Texto variant="bodySmall" muted>
        {resumoDosResultados(concursos.length, totalNoPeriodo, dezena, f.soAcumulados)}
      </Texto>
    </View>
  );

  return (
    <FlatList
      data={concursos}
      keyExtractor={(c) => String(c.numero)}
      renderItem={renderItem}
      ListHeaderComponent={cabecalho}
      ListEmptyComponent={<Texto style={{ padding: 16 }}>Nenhum concurso com esses filtros.</Texto>}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={8}
      windowSize={7}
    />
  );
}
