import { GARANTIAS_POSSIVEIS, resumoFiltros, filtrosIniciais } from '../montar/logica';
import { criarMontarStore } from '../montar/store';

describe('store do Montar', () => {
  it('estado inicial usa o mínimo de dezenas e a primeira garantia', () => {
    const s = criarMontarStore('MEGA_SENA').getState();
    expect(s.filtros.dezenasPorJogo).toBe(6);
    expect(s.garantia).toBe(GARANTIAS_POSSIVEIS.MEGA_SENA[0]);
    expect(s.modo).toBe('GERADOR');
    expect(s.marcadas).toEqual([]);
  });

  it('limita quantidade de jogos entre 1 e MAX_JOGOS', () => {
    const store = criarMontarStore('QUINA');
    for (let i = 0; i < 30; i++) store.getState().mudarQuantidade(1);
    expect(store.getState().filtros.quantidadeDeJogos).toBe(10);
    for (let i = 0; i < 30; i++) store.getState().mudarQuantidade(-1);
    expect(store.getState().filtros.quantidadeDeJogos).toBe(1);
  });

  it('limita dezenas por jogo ao intervalo da loteria', () => {
    const lf = criarMontarStore('LOTOFACIL');
    for (let i = 0; i < 20; i++) lf.getState().mudarDezenasPorJogo(1);
    expect(lf.getState().filtros.dezenasPorJogo).toBe(20);
    lf.getState().mudarDezenasPorJogo(-100);
    expect(lf.getState().filtros.dezenasPorJogo).toBe(15);
    const lm = criarMontarStore('LOTOMANIA');
    lm.getState().mudarDezenasPorJogo(1);
    expect(lm.getState().filtros.dezenasPorJogo).toBe(50);
  });

  it('alternar dezena ordena e limpa o fechamento', () => {
    const store = criarMontarStore('MEGA_SENA');
    store.getState().definirFechamento({ tipo: 'INDISPONIVEL', motivo: 'x' });
    store.getState().alternarDezena(10);
    store.getState().alternarDezena(2);
    expect(store.getState().marcadas).toEqual([2, 10]);
    expect(store.getState().fechamento).toBeNull();
    store.getState().alternarDezena(2);
    expect(store.getState().marcadas).toEqual([10]);
  });

  it('escolher garantia limpa o fechamento', () => {
    const store = criarMontarStore('MEGA_SENA');
    store.getState().definirFechamento({ tipo: 'INDISPONIVEL', motivo: 'x' });
    store.getState().escolherGarantia(5);
    expect(store.getState().garantia).toBe(5);
    expect(store.getState().fechamento).toBeNull();
  });

  it('pedirSalvar reinicia a teimosinha e cancelar fecha a folha', () => {
    const store = criarMontarStore('QUINA');
    store.getState().alternarTeimosinha();
    store.getState().pedirSalvar({ titulo: 't', origem: 'GERADOR', dezenas: [1], apostas: [[1]] });
    expect(store.getState().teimosinha).toBe(false);
    expect(store.getState().paraSalvar?.titulo).toBe('t');
    store.getState().cancelarSalvar();
    expect(store.getState().paraSalvar).toBeNull();
  });

  it('resumo dos filtros', () => {
    const f = filtrosIniciais('MEGA_SENA');
    expect(resumoFiltros(f)).toBe('Sem filtro · pares equilibrados · sem repetir sorteios'.replace('Sem filtro · ', ''));
    expect(resumoFiltros({ ...f, equilibrarParidade: false, evitarJaSorteadas: false })).toBe('Sem filtro');
    expect(resumoFiltros({ ...f, base: 'MAIS_SORTEADAS' })).toBe(
      'Mais sorteadas, últimos 50 · pares equilibrados · sem repetir sorteios',
    );
  });
});
