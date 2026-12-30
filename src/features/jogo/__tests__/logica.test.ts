import { LOTERIAS, criarConcurso } from '@/core/domain';

import {
  calcularConteudo,
  ESCOLHAS_INICIAIS,
  periodoDoValor,
  textoDosJogos,
  valorDoPeriodo,
  visoesDisponiveis,
} from '../estatisticas/logica';
import { aplicarFiltros, FILTROS_INICIAIS, resumoDosResultados, sanitizarDezena } from '../resultados/logica';
import { rotulosDasFaixas, textoComoFunciona } from '../JogoHubScreen';

const mk = (numero: number, dezenas: number[], acumulou = false) =>
  criarConcurso({ loteria: 'MEGA_SENA', numero, data: '2024-01-02', dezenas, acumulou });
const historico = [
  mk(3, [1, 2, 3, 4, 5, 6], true),
  mk(2, [1, 7, 8, 9, 10, 11]),
  mk(1, [12, 13, 14, 15, 16, 17], true),
];

describe('resultados', () => {
  it('sanitiza dezena: só dígitos, 2 caracteres', () => {
    expect(sanitizarDezena('a1b2c3')).toBe('12');
  });
  it('filtra por dezena, acumulados e período', () => {
    expect(aplicarFiltros(historico, { ...FILTROS_INICIAIS, textoDezena: '1' }).concursos).toHaveLength(2);
    expect(aplicarFiltros(historico, { ...FILTROS_INICIAIS, soAcumulados: true }).concursos).toHaveLength(2);
    const r = aplicarFiltros(historico, { ...FILTROS_INICIAIS, periodo: 10 });
    expect(r.totalNoPeriodo).toBe(3);
    expect(aplicarFiltros(historico, { ...FILTROS_INICIAIS, periodo: 2 }).totalNoPeriodo).toBe(2);
  });
  it('monta o resumo', () => {
    expect(resumoDosResultados(2, 3, 1, true)).toBe('2 de 3 concursos com a dezena 01, só acumulados');
  });
});

describe('estatísticas', () => {
  it('visões por loteria', () => {
    expect(visoesDisponiveis('MEGA_SENA')).toContain('COMBINACOES');
    expect(visoesDisponiveis('MEGA_SENA')).not.toContain('MOLDURA');
    expect(visoesDisponiveis('LOTOFACIL')).toEqual(expect.arrayContaining(['MOLDURA', 'REPETIDAS_ANTERIOR']));
  });
  it('vazio sem concursos e ranking com concursos', () => {
    expect(calcularConteudo('MEGA_SENA', [], ESCOLHAS_INICIAIS).tipo).toBe('vazio');
    const c = calcularConteudo('MEGA_SENA', historico, ESCOLHAS_INICIAIS);
    expect(c.tipo).toBe('ranking');
    if (c.tipo === 'ranking') {
      expect(c.itens).toHaveLength(10);
      expect(c.itens[0]).toEqual({ dezena: 1, vezes: 2 });
    }
  });
  it('converte entre período e slider, limitando ao total', () => {
    expect(valorDoPeriodo(null, 80)).toBe(80);
    expect(valorDoPeriodo(10, 80)).toBe(10);
    expect(valorDoPeriodo(50, 30)).toBe(30);
    expect(periodoDoValor(37, 80)).toBe(37);
    expect(periodoDoValor(80, 80)).toBeNull();
    expect(periodoDoValor(30, 30)).toBeNull();
  });
  it('texto da quantidade de jogos', () => {
    expect(textoDosJogos(37, 80)).toBe('Últimos 37 jogos');
    expect(textoDosJogos(80, 80)).toBe('Todos os 80 jogos');
    expect(textoDosJogos(1, 80)).toBe('Último 1 jogo');
  });
  it('combinações repetidas retorna 3 cartões', () => {
    const c = calcularConteudo('MEGA_SENA', historico, { ...ESCOLHAS_INICIAIS, visao: 'COMBINACOES' });
    expect(c.tipo === 'combinacoes' && c.cartoes.map((x) => x.titulo)).toEqual([
      'Senas repetidas',
      'Quinas repetidas',
      'Quadras repetidas',
    ]);
  });
});

describe('hub', () => {
  it('texto de regra e chips de faixas', () => {
    expect(textoComoFunciona(LOTERIAS.MEGA_SENA)).toBe(
      'Você marca de 6 a 20 dezenas, de 01 a 60, e são sorteadas 6.',
    );
    expect(rotulosDasFaixas(LOTERIAS.MEGA_SENA)).toEqual(['Sena: 6', 'Quina: 5', 'Quadra: 4']);
    expect(rotulosDasFaixas(LOTERIAS.LOTOFACIL)).toEqual(['15 pontos', '14 pontos', '13 pontos', '12 pontos']);
  });
});
