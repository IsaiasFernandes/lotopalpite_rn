import Slider from '@react-native-community/slider';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import { Texto, useTheme, type LoteriaId } from '@/core/designsystem';

import { Segmentos } from '../components/Comuns';
import { periodoDoValor, textoDosJogos, valorDoPeriodo } from './logica';

/**
 * Filtro "últimos N jogos". O valor arrastado fica local e só vira `periodo`
 * (recalculando as estatísticas) ao soltar o slider.
 */
export function FiltroPeriodo({
  loteria,
  periodo,
  total,
  onEscolher,
}: {
  loteria: LoteriaId;
  periodo: number | null;
  total: number;
  onEscolher: (periodo: number | null) => void;
}) {
  const { colors, fg } = useTheme();
  const [arrastado, setArrastado] = useState<number | null>(null);
  const deslizando = useRef(false);
  const confirmado = valorDoPeriodo(periodo, total);
  const valor = arrastado ?? confirmado;

  const confirmar = (v: number) => {
    deslizando.current = false;
    setArrastado(null);
    onEscolher(periodoDoValor(v, total));
  };

  return (
    <View style={{ gap: 8 }}>
      <Texto variant="titleMedium">Escolha os últimos jogos:</Texto>
      <Segmentos
        opcoes={[
          { valor: 10 as number | null, rotulo: '10' },
          { valor: 50, rotulo: '50' },
          { valor: null, rotulo: 'Todos' },
        ]}
        // Fora de 10, 50 e do máximo nenhuma opção casa.
        selecionado={periodoDoValor(valor, total)}
        onEscolher={(opcao) => confirmar(valorDoPeriodo(opcao, total))}
      />
      <Texto variant="labelLarge" style={{ textAlign: 'center' }}>
        {textoDosJogos(valor, total)}
      </Texto>
      <Slider
        accessibilityLabel="Quantidade de jogos"
        style={{ width: '100%', height: 48 }}
        minimumValue={1}
        maximumValue={total}
        step={1}
        value={confirmado}
        disabled={total <= 1}
        minimumTrackTintColor={fg.forte(loteria)}
        maximumTrackTintColor={colors.outline}
        thumbTintColor={fg.forte(loteria)}
        onSlidingStart={() => {
          deslizando.current = true;
        }}
        onValueChange={(v) => {
          // Ajustes por leitor de tela no Android não disparam início/fim do arrasto.
          if (deslizando.current) setArrastado(Math.round(v));
          else confirmar(Math.round(v));
        }}
        onSlidingComplete={(v) => confirmar(Math.round(v))}
      />
    </View>
  );
}
