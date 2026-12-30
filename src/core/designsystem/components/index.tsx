import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { formatarDezena } from '../format';
import { IconeLoteria } from '../icons';
import { acentos, coresDasLoterias, fundoDoSeloDoIcone, radii, spacing, typography, type LoteriaId, type TypographyVariant } from '../tokens';
import { useTheme } from '../useTheme';

type TextoProps = TextProps & {
  variant?: TypographyVariant;
  muted?: boolean;
  color?: string;
  style?: StyleProp<TextStyle>;
  children?: ReactNode;
};

/** Texto com tipografia e cor do tema. */
export function Texto({ variant = 'bodyMedium', muted, color, style, ...rest }: TextoProps) {
  const { colors } = useTheme();
  const cor = color ?? (muted ? colors.onSurfaceVariant : colors.onBackground);
  return <Text {...rest} style={[typography[variant] as TextStyle, { color: cor }, style]} />;
}

export type EstiloBola = 'NORMAL' | 'CHEIA' | 'ACERTO' | 'APAGADA';

export function tamanhoPadrao(loteria: LoteriaId): number {
  switch (loteria) {
    case 'LOTOMANIA':
      return 26;
    case 'LOTOFACIL':
      return 30;
    default:
      return 36;
  }
}

export function Bola({
  dezena,
  loteria,
  estilo = 'NORMAL',
  tamanho = 38,
}: {
  dezena: number;
  loteria: LoteriaId;
  estilo?: EstiloBola;
  tamanho?: number;
}) {
  const c = coresDasLoterias[loteria];
  const [fundo, texto] =
    estilo === 'CHEIA'
      ? [c.forte, '#FFFFFF']
      : estilo === 'ACERTO'
        ? [acentos.bolaAcertoFundo, acentos.bolaAcertoTexto]
        : estilo === 'APAGADA'
          ? [acentos.bolaApagadaFundo, acentos.bolaApagadaTexto]
          : [c.claro, c.escuro];
  return (
    <View
      accessible
      accessibilityLabel={`Dezena ${formatarDezena(dezena)}`}
      style={[styles.bola, { width: tamanho, height: tamanho, borderRadius: tamanho / 2, backgroundColor: fundo }]}>
      <Text style={{ color: texto, fontWeight: '700', fontSize: tamanho * 0.4, fontVariant: ['tabular-nums'] }}>
        {formatarDezena(dezena)}
      </Text>
    </View>
  );
}

export function LinhaDeBolas({
  dezenas,
  loteria,
  tamanho = tamanhoPadrao(loteria),
  estilo = () => 'NORMAL',
}: {
  dezenas: readonly number[];
  loteria: LoteriaId;
  tamanho?: number;
  estilo?: (dezena: number) => EstiloBola;
}) {
  return (
    <View style={styles.linha}>
      {dezenas.map((d) => (
        <Bola key={d} dezena={d} loteria={loteria} tamanho={tamanho} estilo={estilo(d)} />
      ))}
    </View>
  );
}

export function IconeDoJogo({ loteria, tamanho = 48 }: { loteria: LoteriaId; tamanho?: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: tamanho,
        height: tamanho,
        borderRadius: radii.icone,
        backgroundColor: fundoDoSeloDoIcone,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.outline,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <IconeLoteria loteria={loteria} size={tamanho * 0.7} />
    </View>
  );
}

export const TEXTO_SEM_VINCULO =
  'O LotoPalpite não tem ligação com a Caixa. Os resultados vêm do portal público de loterias.';

export function AvisoSemVinculo() {
  return (
    <Texto variant="bodySmall" muted>
      {TEXTO_SEM_VINCULO}
    </Texto>
  );
}

const styles = StyleSheet.create({
  bola: { alignItems: 'center', justifyContent: 'center' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: spacing.sm },
  linha: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.bola },
});

/** Tela provisória: mostra apenas o título (telas reais virão depois). */
export function TelaPlaceholder({ titulo, detalhe }: { titulo: string; detalhe?: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.placeholder, { backgroundColor: colors.background }]}>
      <Texto variant="headlineMedium">{titulo}</Texto>
      {detalhe ? <Texto muted>{detalhe}</Texto> : null}
    </View>
  );
}
