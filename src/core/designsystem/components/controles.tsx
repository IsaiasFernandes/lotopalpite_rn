import { useEffect, type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconeArrowBack } from '../icons';
import { radii, spacing } from '../tokens';
import { useTheme } from '../useTheme';
import { Texto } from './index';

/** OutlinedCard do M3. */
export function Cartao({
  children,
  onPress,
  style,
  minHeight,
  accessibilityLabel,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  minHeight?: number;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const base: StyleProp<ViewStyle> = [
    {
      backgroundColor: colors.surface,
      borderColor: colors.outline,
      borderWidth: 1,
      borderRadius: radii.medium,
      minHeight,
    },
    style,
  ];
  if (onPress) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={base}>
        {children}
      </Pressable>
    );
  }
  return <View style={base}>{children}</View>;
}

export type VarianteBotao = 'preenchido' | 'contorno' | 'texto';

export function Botao({
  rotulo,
  onPress,
  variante = 'preenchido',
  cor,
  desabilitado,
  minHeight = 48,
  style,
  accessibilityLabel,
  icone,
}: {
  rotulo: string;
  onPress?: () => void;
  variante?: VarianteBotao;
  /** Cor de destaque (fundo no preenchido, texto/borda nos demais). */
  cor?: string;
  desabilitado?: boolean;
  minHeight?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  icone?: ReactNode;
}) {
  const { colors } = useTheme();
  const destaque = cor ?? colors.primary;
  const fundo = variante === 'preenchido' ? destaque : 'transparent';
  const texto = variante === 'preenchido' ? (cor ? '#FFFFFF' : colors.onPrimary) : destaque;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? rotulo}
      accessibilityState={{ disabled: !!desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      style={[
        styles.botao,
        {
          minHeight,
          backgroundColor: fundo,
          borderColor: variante === 'contorno' ? colors.outline : 'transparent',
          borderWidth: variante === 'contorno' ? 1 : 0,
          opacity: desabilitado ? 0.38 : 1,
        },
        style,
      ]}>
      {icone}
      <Texto variant="labelLarge" color={texto} style={icone ? { marginLeft: 6 } : undefined}>
        {rotulo}
      </Texto>
    </Pressable>
  );
}

/** FilterChip do M3. */
export function ChipFiltro({
  rotulo,
  selecionado,
  onPress,
  minHeight = 48,
  style,
}: {
  rotulo: string;
  selecionado: boolean;
  onPress: () => void;
  minHeight?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ selected: selecionado }}
      onPress={onPress}
      style={[
        styles.chip,
        {
          minHeight,
          backgroundColor: selecionado ? colors.primaryContainer : 'transparent',
          borderColor: selecionado ? colors.primaryContainer : colors.outline,
        },
        style,
      ]}>
      <Texto
        variant="labelLarge"
        color={selecionado ? colors.onPrimaryContainer : colors.onSurfaceVariant}
        style={{ textAlign: 'center' }}>
        {rotulo}
      </Texto>
    </Pressable>
  );
}

/** AssistChip (informativo) do M3. */
export function ChipInfo({ rotulo, fundo, cor }: { rotulo: string; fundo?: string; cor?: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.chip,
        { minHeight: 32, borderColor: fundo ?? colors.outline, backgroundColor: fundo ?? 'transparent' },
      ]}>
      <Texto variant="labelMedium" color={cor ?? colors.onSurface}>
        {rotulo}
      </Texto>
    </View>
  );
}

export function LinhaSwitch({
  rotulo,
  valor,
  onChange,
  corAtiva,
}: {
  rotulo: string;
  valor: boolean;
  onChange: (v: boolean) => void;
  corAtiva?: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.linhaSwitch}>
      <Texto variant="bodyMedium" style={{ flex: 1 }}>
        {rotulo}
      </Texto>
      <Switch
        accessibilityLabel={rotulo}
        value={valor}
        onValueChange={onChange}
        trackColor={{ true: corAtiva ?? colors.primary, false: colors.outline }}
      />
    </View>
  );
}

export function Divisor() {
  const { colors } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.outline }} />;
}

/** TopAppBar colorida com botão de voltar. */
export function BarraTopo({
  titulo,
  fundo,
  onVoltar,
  children,
}: {
  titulo: string;
  fundo: string;
  onVoltar: () => void;
  children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: fundo, paddingTop: insets.top }}>
      <View style={styles.barra}>
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={onVoltar} style={styles.voltar}>
          <IconeArrowBack size={24} color="#FFFFFF" />
        </Pressable>
        <Texto variant="titleLarge" color="#FFFFFF" accessibilityRole="header">
          {titulo}
        </Texto>
      </View>
      {children}
    </View>
  );
}

/** ModalBottomSheet simples. */
export function Folha({
  visivel,
  onFechar,
  children,
}: {
  visivel: boolean;
  onFechar: () => void;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visivel} transparent animationType="slide" onRequestClose={onFechar} statusBarTranslucent>
      <View style={styles.folhaFundo}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar"
          style={StyleSheet.absoluteFill}
          onPress={onFechar}
        />
        <View
          style={[
            styles.folha,
            { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 0) },
          ]}>
          <View style={[styles.alca, { backgroundColor: colors.outline }]} />
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 24, gap: 12 }}
            keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** Snackbar com ação opcional; some sozinho após `duracaoMs`. */
export function Snackbar({
  texto,
  acao,
  onAcao,
  onFechar,
  duracaoMs = 4000,
}: {
  texto: string | null;
  acao?: string;
  onAcao?: () => void;
  onFechar: () => void;
  duracaoMs?: number;
}) {
  useEffect(() => {
    if (!texto) return;
    const t = setTimeout(onFechar, duracaoMs);
    return () => clearTimeout(t);
  }, [texto, onFechar, duracaoMs]);
  if (!texto) return null;
  return (
    <View style={styles.snack} accessibilityLiveRegion="polite">
      <Texto variant="bodyMedium" color="#FFFFFF" style={{ flex: 1 }}>
        {texto}
      </Texto>
      {acao ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={acao}
          onPress={() => {
            onFechar();
            onAcao?.();
          }}
          style={styles.snackAcao}>
          <Texto variant="labelLarge" color="#7CC4E0">
            {acao}
          </Texto>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  botao: {
    borderRadius: 999,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  chip: {
    borderRadius: radii.small - 2,
    borderWidth: 1,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linhaSwitch: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: spacing.md },
  barra: { flexDirection: 'row', alignItems: 'center', height: 56, paddingHorizontal: 4, gap: 4 },
  voltar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  folhaFundo: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  folha: { maxHeight: '90%', borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  alca: { alignSelf: 'center', width: 32, height: 4, borderRadius: 2, marginVertical: 12 },
  snack: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    minHeight: 48,
    borderRadius: 6,
    backgroundColor: '#323232',
    paddingLeft: 16,
    paddingRight: 4,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  snackAcao: { minHeight: 48, minWidth: 48, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
});
