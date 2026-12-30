import { render, screen } from '@testing-library/react-native';
import { processColor } from 'react-native';

import { coresDoIconeOficial, IconeLoteria } from '@/core/designsystem';
import { TODAS_LOTERIAS } from '@/core/domain';

type No = { type: string; props: Record<string, any>; children: (No | string)[] | null };

function petalas(no: unknown): No['props'][] {
  if (Array.isArray(no)) return no.flatMap(petalas);
  if (!no || typeof no !== 'object') return [];
  const { type, props, children } = no as No;
  return [...(type === 'RNSVGPath' ? [props] : []), ...petalas(children)];
}

const preenchimentos = () => petalas(screen.toJSON()).map((p) => p.fill.payload);

describe('IconeLoteria', () => {
  it.each(TODAS_LOTERIAS.map((l) => l.id))('desenha o trevo oficial de %s', async (id) => {
    await render(<IconeLoteria loteria={id} />);
    const paths = petalas(screen.toJSON());
    expect(paths).toHaveLength(4);
    expect(paths.map((p) => p.fillOpacity)).toEqual([1, 0.5, 1, 0.5]);
    expect(preenchimentos()).toEqual(Array(4).fill(processColor(coresDoIconeOficial[id])));
  });

  it('`cor` sobrepõe a cor oficial', async () => {
    await render(<IconeLoteria loteria="QUINA" cor="#FFFFFF" />);
    expect(preenchimentos()).toEqual(Array(4).fill(processColor('#FFFFFF')));
  });
});
