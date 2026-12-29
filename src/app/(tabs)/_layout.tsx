import { usePathname } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import type { ComponentType } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  IconeHome,
  IconeListAlt,
  IconeSettings,
  Texto,
  radii,
  useTheme,
} from '@/core/designsystem';

type TabButtonProps = {
  rotulo: string;
  Icone: ComponentType<{ size?: number; color?: string }>;
  selecionado: boolean;
  onPress?: () => void;
};

function TabButton({ rotulo, Icone, selecionado, onPress }: TabButtonProps) {
  const { colors } = useTheme();
  const cor = selecionado ? colors.onPrimaryContainer : colors.onSurfaceVariant;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: selecionado }}
      onPress={onPress}
      style={styles.tab}>
      <View style={[styles.indicador, selecionado && { backgroundColor: colors.primaryContainer }]}>
        <Icone size={24} color={cor} />
      </View>
      <Texto variant="labelMedium" color={cor}>
        {rotulo}
      </Texto>
    </Pressable>
  );
}

export default function TabsLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  // Dentro das rotas de jogo, "Início" permanece selecionado.
  const emJogo = pathname.startsWith('/jogo');

  return (
    <Tabs style={{ flex: 1, backgroundColor: colors.background }}>
      <TabSlot style={{ flex: 1 }} />
      <TabList
        style={[
          styles.barra,
          { backgroundColor: colors.surface, borderTopColor: colors.outline, paddingBottom: insets.bottom },
        ]}>
        <TabTrigger name="index" href="/" asChild>
          <TabButton rotulo="Início" Icone={IconeHome} selecionado={pathname === '/' || emJogo} />
        </TabTrigger>
        <TabTrigger name="meus-jogos" href="/meus-jogos" asChild>
          <TabButton rotulo="Meus jogos" Icone={IconeListAlt} selecionado={pathname === '/meus-jogos'} />
        </TabTrigger>
        <TabTrigger name="ajustes" href="/ajustes" asChild>
          <TabButton rotulo="Ajustes" Icone={IconeSettings} selecionado={pathname === '/ajustes'} />
        </TabTrigger>
        {/* Rota oculta: stack de jogo dentro das tabs, sem botão na barra. */}
        <TabTrigger name="jogo" href="/jogo/mega-sena" style={styles.oculto} />
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
  },
  tab: { flex: 1, alignItems: 'center', gap: 4 },
  indicador: {
    width: 64,
    height: 32,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  oculto: { display: 'none' },
});
