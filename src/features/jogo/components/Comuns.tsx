import { Pressable, StyleSheet, View } from 'react-native';

import {
  Botao,
  Texto,
  acentos,
  formatarDezena,
  radii,
  useTheme,
  type LoteriaId,
} from '@/core/designsystem';
import { LOTERIAS } from '@/core/domain';

export function Segmentos<T extends string | number | null>({
  opcoes,
  selecionado,
  onEscolher,
}: {
  opcoes: { valor: T; rotulo: string }[];
  selecionado: T;
  onEscolher: (v: T) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.segmentos, { borderColor: colors.outline }]} accessibilityRole="radiogroup">
      {opcoes.map((o, i) => {
        const ativo = o.valor === selecionado;
        return (
          <Pressable
            key={String(o.valor)}
            accessibilityRole="radio"
            accessibilityLabel={o.rotulo}
            accessibilityState={{ selected: ativo, checked: ativo }}
            onPress={() => onEscolher(o.valor)}
            style={[
              styles.segmento,
              i > 0 && { borderLeftWidth: 1, borderLeftColor: colors.outline },
              ativo && { backgroundColor: colors.primaryContainer },
            ]}>
            <Texto
              variant="labelLarge"
              color={ativo ? colors.onPrimaryContainer : colors.onSurface}
              style={{ textAlign: 'center' }}>
              {o.rotulo}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Contador({
  rotulo,
  valor,
  onMenos,
  onMais,
}: {
  rotulo: string;
  valor: number;
  onMenos: () => void;
  onMais: () => void;
}) {
  return (
    <View style={styles.contador}>
      <Texto variant="labelLarge" style={{ flex: 1, fontWeight: '600' }}>
        {rotulo}
      </Texto>
      <Botao
        rotulo="−"
        variante="contorno"
        minHeight={48}
        accessibilityLabel={`Diminuir: ${rotulo}`}
        onPress={onMenos}
        style={styles.contadorBotao}
      />
      <Texto variant="bodyMedium" style={{ fontWeight: '700', paddingHorizontal: 12 }}>
        {`${valor}`}
      </Texto>
      <Botao
        rotulo="+"
        variante="contorno"
        minHeight={48}
        accessibilityLabel={`Aumentar: ${rotulo}`}
        onPress={onMais}
        style={styles.contadorBotao}
      />
    </View>
  );
}

export function Volante({
  loteria,
  marcadas,
  onAlternar,
}: {
  loteria: LoteriaId;
  marcadas: readonly number[];
  onAlternar: (d: number) => void;
}) {
  const { colors, loterias } = useTheme();
  const cfg = LOTERIAS[loteria];
  const cor = loterias[loteria].forte;
  const colunas = loteria === 'LOTOFACIL' ? 5 : 6;
  const linhas: number[][] = [];
  for (let i = 0; i < cfg.volante.length; i += colunas) linhas.push(cfg.volante.slice(i, i + colunas));
  const set = new Set(marcadas);
  return (
    <View style={{ gap: 4 }}>
      {linhas.map((linha) => (
        <View key={linha[0]} style={{ flexDirection: 'row', gap: 4 }}>
          {linha.map((d) => {
            const sel = set.has(d);
            return (
              <Pressable
                key={d}
                accessibilityRole="checkbox"
                accessibilityLabel={`Dezena ${formatarDezena(d)}`}
                accessibilityState={{ checked: sel }}
                accessibilityValue={{ text: sel ? 'marcada' : 'desmarcada' }}
                onPress={() => onAlternar(d)}
                style={[
                  styles.celula,
                  sel
                    ? { backgroundColor: cor, borderColor: cor }
                    : { backgroundColor: colors.surface, borderColor: colors.outline },
                ]}>
                <Texto variant="labelLarge" color={sel ? '#FFFFFF' : colors.onSurface}>
                  {formatarDezena(d)}
                </Texto>
              </Pressable>
            );
          })}
          {Array.from({ length: colunas - linha.length }, (_, i) => (
            <View key={`v${i}`} style={{ flex: 1 }} />
          ))}
        </View>
      ))}
    </View>
  );
}

export function AvisoProbabilidade({ texto }: { texto: string }) {
  return (
    <View style={[styles.aviso, { backgroundColor: acentos.avisoProbabilidadeFundo }]}>
      <Texto variant="bodyMedium" color={acentos.avisoProbabilidadeTexto}>
        {texto}
      </Texto>
    </View>
  );
}

export function AvisoCondicional({ texto }: { texto: string }) {
  return (
    <View style={[styles.aviso, { backgroundColor: acentos.avisoCondicionalFundo, gap: 4 }]}>
      <Texto variant="bodyMedium" color={acentos.avisoCondicionalTitulo} style={{ fontWeight: '700' }}>
        A garantia é condicional
      </Texto>
      <Texto variant="bodyMedium" color={acentos.avisoCondicionalCorpo}>
        {texto}
      </Texto>
    </View>
  );
}

const styles = StyleSheet.create({
  segmentos: { flexDirection: 'row', borderWidth: 1, borderRadius: 999, overflow: 'hidden' },
  segmento: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  contador: { flexDirection: 'row', alignItems: 'center' },
  contadorBotao: { width: 48, height: 48, paddingHorizontal: 0 },
  celula: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radii.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aviso: { borderRadius: radii.medium, padding: 12 },
});
