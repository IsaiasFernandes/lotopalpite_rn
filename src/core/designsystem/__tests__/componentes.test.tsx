import { fireEvent, render, screen } from '@testing-library/react-native';

import { Bola, formatarDezena, milhar } from '@/core/designsystem';
import { Contador, Segmentos, Volante } from '@/features/jogo/components/Comuns';

describe('designsystem', () => {
  it('formata dezenas e milhares', async () => {
    expect(formatarDezena(0)).toBe('00');
    expect(milhar(50063860)).toBe('50.063.860');
    expect(milhar(38760n)).toBe('38.760');
  });

  it('Bola tem rótulo acessível', async () => {
    await render(<Bola dezena={7} loteria="MEGA_SENA" />);
    expect(screen.getByLabelText('Dezena 07')).toBeTruthy();
  });

  it('Volante da Lotofácil marca e desmarca', async () => {
    const onAlternar = jest.fn();
    await render(<Volante loteria="LOTOFACIL" marcadas={[3]} onAlternar={onAlternar} />);
    expect(screen.getAllByRole('checkbox')).toHaveLength(25);
    await fireEvent.press(screen.getByLabelText('Dezena 05'));
    expect(onAlternar).toHaveBeenCalledWith(5);
    expect(screen.getByLabelText('Dezena 03').props.accessibilityState).toMatchObject({ checked: true });
  });

  it('Volante da Lotomania tem 00..99', async () => {
    await render(<Volante loteria="LOTOMANIA" marcadas={[]} onAlternar={() => {}} />);
    expect(screen.getAllByRole('checkbox')).toHaveLength(100);
    expect(screen.getByLabelText('Dezena 00')).toBeTruthy();
  });

  it('Segmentos escolhe a opção', async () => {
    const onEscolher = jest.fn();
    await render(
      <Segmentos
        opcoes={[{ valor: 10 as number | null, rotulo: 'Últimos 10' }, { valor: null, rotulo: 'Todos' }]}
        selecionado={10}
        onEscolher={onEscolher}
      />,
    );
    await fireEvent.press(screen.getByLabelText('Todos'));
    expect(onEscolher).toHaveBeenCalledWith(null);
  });

  it('Contador dispara menos e mais', async () => {
    const onMenos = jest.fn();
    const onMais = jest.fn();
    await render(<Contador rotulo="Quantos jogos" valor={3} onMenos={onMenos} onMais={onMais} />);
    await fireEvent.press(screen.getByLabelText('Diminuir: Quantos jogos'));
    await fireEvent.press(screen.getByLabelText('Aumentar: Quantos jogos'));
    expect(onMenos).toHaveBeenCalled();
    expect(onMais).toHaveBeenCalled();
  });
});
