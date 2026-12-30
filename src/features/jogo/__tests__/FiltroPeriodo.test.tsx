import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { FiltroPeriodo } from '../estatisticas/FiltroPeriodo';

const onEscolher = jest.fn();

function Exemplo({ total }: { total: number }) {
  const [periodo, setPeriodo] = useState<number | null>(null);
  return (
    <FiltroPeriodo
      loteria="MEGA_SENA"
      periodo={periodo}
      total={total}
      onEscolher={(p) => {
        onEscolher(p);
        setPeriodo(p);
      }}
    />
  );
}

const slider = () => screen.getByLabelText('Quantidade de jogos');
const evento = (value: number) => ({ nativeEvent: { value } });
const marcada = (nome: string) => screen.getByRole('radio', { name: nome }).props.accessibilityState.checked;

describe('FiltroPeriodo', () => {
  beforeEach(() => onEscolher.mockClear());

  it('só confirma o período ao soltar o slider', async () => {
    await render(<Exemplo total={80} />);
    expect(screen.getByText('Escolha os últimos jogos:')).toBeTruthy();
    await fireEvent(slider(), 'RNCSliderSlidingStart', evento(80));
    await fireEvent(slider(), 'RNCSliderValueChange', evento(50));
    expect(screen.getByText('Últimos 50 jogos')).toBeTruthy();
    expect(marcada('50')).toBe(true);
    expect(onEscolher).not.toHaveBeenCalled();
    await fireEvent(slider(), 'RNCSliderSlidingComplete', evento(37));
    expect(onEscolher).toHaveBeenCalledWith(37);
    expect(marcada('10') || marcada('50') || marcada('Todos')).toBe(false);
  });

  it('opções movem o slider e respeitam o total', async () => {
    await render(<Exemplo total={30} />);
    await fireEvent.press(screen.getByRole('radio', { name: '10' }));
    expect(slider().props.value).toBe(10);
    await fireEvent.press(screen.getByRole('radio', { name: '50' }));
    expect(slider().props.value).toBe(30);
    expect(marcada('Todos')).toBe(true);
  });

  it('confirma ajuste sem arrasto (leitor de tela)', async () => {
    await render(<Exemplo total={80} />);
    await fireEvent(slider(), 'RNCSliderValueChange', evento(60));
    expect(onEscolher).toHaveBeenCalledWith(60);
  });
});
