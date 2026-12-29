import { estadoSemPilhaDeJogo, resetarPilhaDeJogo } from '../navegacao';

const estado = () => ({
  index: 0,
  routes: [
    { key: 'a', name: 'index' },
    { key: 'b', name: 'jogo', state: { routes: [{ name: '[loteria]/index' }, { name: '[loteria]/[aba]' }] } },
  ],
});

describe('pilha de jogo', () => {
  it('remove o estado interno da rota jogo', () => {
    const novo = estadoSemPilhaDeJogo(estado());
    expect(novo.routes[1]).toEqual({ key: 'b', name: 'jogo' });
    expect(novo.routes[0]).toEqual({ key: 'a', name: 'index' });
  });
  it('não altera quando não há pilha velha', () => {
    const e = { index: 0, routes: [{ key: 'b', name: 'jogo' }] };
    expect(estadoSemPilhaDeJogo(e)).toBe(e);
  });
  it('resetarPilhaDeJogo chama reset só quando há estado velho', () => {
    const reset = jest.fn();
    resetarPilhaDeJogo({ getState: estado, reset });
    expect(reset).toHaveBeenCalledTimes(1);
    const limpo = jest.fn();
    resetarPilhaDeJogo({ getState: () => ({ routes: [{ key: 'b', name: 'jogo' }] }), reset: limpo });
    expect(limpo).not.toHaveBeenCalled();
  });
  it('não propaga erro da navegação', () => {
    expect(() =>
      resetarPilhaDeJogo({
        getState: () => {
          throw new Error('x');
        },
        reset: jest.fn(),
      }),
    ).not.toThrow();
  });
});
