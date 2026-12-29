import { View } from 'react-native';

import { Texto, acentos } from '@/core/designsystem';

/** Barra horizontal proporcional (spec 4.5 `LinhaBarra`). */
export function LinhaBarra({
  esquerda,
  rotuloEsquerda,
  larguraRotulo = 28,
  fracao,
  cor,
  valor,
  larguraValor = 96,
}: {
  esquerda?: React.ReactNode;
  rotuloEsquerda?: string;
  larguraRotulo?: number;
  fracao: number;
  cor: string;
  valor: string;
  larguraValor?: number;
}) {
  const f = Math.max(0, Math.min(1, Number.isFinite(fracao) ? fracao : 0));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {rotuloEsquerda ? (
        <Texto variant="bodySmall" style={{ width: larguraRotulo }}>
          {rotuloEsquerda}
        </Texto>
      ) : null}
      {esquerda}
      <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: acentos.trilhaBarra, overflow: 'hidden' }}>
        <View style={{ width: `${f * 100}%`, height: 10, borderRadius: 5, backgroundColor: cor }} />
      </View>
      <Texto variant="bodySmall" style={{ width: larguraValor }}>
        {valor}
      </Texto>
    </View>
  );
}
