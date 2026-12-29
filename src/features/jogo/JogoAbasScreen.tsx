import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  BarraTopo,
  Snackbar,
  Texto,
  acentos,
  coresDasLoterias,
  useTheme,
} from '@/core/designsystem';
import { doSlug } from '@/core/domain';

import { EstatisticasAba } from './estatisticas/EstatisticasAba';
import { MontarAba } from './montar/MontarAba';
import { ABAS, TITULOS_DAS_ABAS, abaValida, type Aba } from './navegacao';
import { ResultadosAba } from './resultados/ResultadosAba';

export { abaValida };
export type { Aba };

export function JogoAbasScreen({ loteria: slug, aba: abaInicial }: { loteria: string; aba: Aba }) {
  const l = doSlug(slug);
  const { colors } = useTheme();
  const router = useRouter();
  const [aba, setAba] = useState<Aba>(abaInicial);
  const [aviso, setAviso] = useState<string | null>(null);
  const fecharAviso = useCallback(() => setAviso(null), []);
  const onSalvo = useCallback(() => setAviso('Jogo salvo em Meus jogos'), []);

  if (!l) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <BarraTopo titulo="Loteria" fundo={colors.primary} onVoltar={() => router.back()} />
        <Texto style={{ padding: 16 }}>Loteria não encontrada.</Texto>
      </View>
    );
  }
  const cor = coresDasLoterias[l.id];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <BarraTopo titulo={l.nome} fundo={cor.forte} onVoltar={() => router.back()}>
        <View style={{ flexDirection: 'row' }} accessibilityRole="tablist">
          {ABAS.map((a) => {
            const ativa = a === aba;
            return (
              <Pressable
                key={a}
                accessibilityRole="tab"
                accessibilityLabel={TITULOS_DAS_ABAS[a]}
                accessibilityState={{ selected: ativa }}
                onPress={() => setAba(a)}
                style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                  <Texto variant="titleSmall" color={ativa ? '#FFFFFF' : acentos.abaNaoSelecionada}>
                    {TITULOS_DAS_ABAS[a]}
                  </Texto>
                </View>
                <View
                  style={{
                    height: 3,
                    width: 40,
                    borderRadius: 2,
                    backgroundColor: ativa ? '#FFFFFF' : 'transparent',
                  }}
                />
              </Pressable>
            );
          })}
        </View>
      </BarraTopo>
      <View style={{ flex: 1 }}>
        {aba === 'resultados' ? <ResultadosAba loteria={l.id} /> : null}
        {aba === 'estatisticas' ? <EstatisticasAba loteria={l.id} /> : null}
        {aba === 'montar' ? <MontarAba loteria={l.id} onSalvo={onSalvo} /> : null}
      </View>
      <Snackbar
        texto={aviso}
        acao="Ver"
        onAcao={() => router.navigate('/meus-jogos')}
        onFechar={fecharAviso}
      />
    </View>
  );
}
