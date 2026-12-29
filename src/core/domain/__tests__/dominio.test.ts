/// <reference types="jest" />
import {
  Conferidor,
  Desdobramento,
  Estatisticas,
  Fechador,
  GeradorDeJogos,
  LOTERIAS,
  Verificador,
  binomial,
  binomialGrande,
  combinacoes,
  condicaoDaGarantia,
  criarConcurso,
  criarJogoSalvo,
  criarRng,
  dezenaValida,
  doSlug,
  quantidadeValida,
  ultimoConcurso,
  type Concurso,
  type LoteriaConfig,
  type TabelaDeFechamentos,
} from '../index';

const { MEGA_SENA, QUINA, LOTOFACIL, LOTOMANIA } = LOTERIAS;

function concurso(
  loteria: LoteriaConfig,
  numero: number,
  dezenas: number[],
  acumulou = true,
): Concurso {
  return criarConcurso({
    loteria: loteria.id,
    numero,
    data: '2026-12-15',
    dezenas: [...dezenas].sort((a, b) => a - b),
    acumulou,
  });
}

function historicoAleatorio(
  loteria: LoteriaConfig,
  tamanho: number,
  semente = 7,
): Concurso[] {
  const rng = criarRng(semente);
  const lista: Concurso[] = [];
  for (let i = 0; i < tamanho; i++) {
    const copia = [...loteria.volante];
    for (let j = copia.length - 1; j > 0; j--) {
      const k = Math.floor(rng() * (j + 1));
      const tmp = copia[j];
      copia[j] = copia[k];
      copia[k] = tmp;
    }
    const sorteadas = copia.slice(0, loteria.dezenasSorteadas).sort((a, b) => a - b);
    lista.push(
      criarConcurso({
        loteria: loteria.id,
        numero: 1000 - i,
        data: '2026-01-01',
        dezenas: sorteadas,
        acumulou: false,
      }),
    );
  }
  return lista;
}

function range(inicio: number, fimInclusivo: number): number[] {
  const out: number[] = [];
  for (let i = inicio; i <= fimInclusivo; i++) {
    out.push(i);
  }
  return out;
}

describe('Dominio LotoPalpite (13 casos originais + invariantes)', () => {
  test('1. regrasDosJogos', () => {
    expect(MEGA_SENA.volante).toHaveLength(60);
    expect(LOTOMANIA.volante[0]).toBe(0);
    expect(LOTOMANIA.volante[LOTOMANIA.volante.length - 1]).toBe(99);
    expect(LOTOFACIL.menorFaixa).toBe(11);
    expect(LOTOMANIA.menorFaixa).toBe(15);
    expect(doSlug('quina')).toBe(QUINA);
    expect(doSlug('inexistente')).toBeNull();
    expect(dezenaValida(MEGA_SENA, 1)).toBe(true);
    expect(dezenaValida(MEGA_SENA, 0)).toBe(false);
    expect(dezenaValida(LOTOMANIA, 0)).toBe(true);
    expect(quantidadeValida(MEGA_SENA, 6)).toBe(true);
    expect(quantidadeValida(MEGA_SENA, 21)).toBe(false);
  });

  test('2. binomialBateComValoresConhecidos', () => {
    expect(binomial(60, 6)).toBe(50_063_860);
    expect(binomial(7, 6)).toBe(7);
    expect(binomial(8, 6)).toBe(28);
    expect(binomial(12, 6)).toBe(924);
    expect(binomial(25, 15)).toBe(3_268_760);
    expect(binomialGrande(55, 50)).toBe(3_478_761n);
    expect(Array.from(combinacoes([1, 2, 3, 4, 5], 3))).toHaveLength(10);
  });

  test('3. rankingEAtraso', () => {
    const historico = [
      concurso(MEGA_SENA, 3, [1, 2, 3, 4, 5, 6]),
      concurso(MEGA_SENA, 2, [1, 2, 3, 7, 8, 9]),
      concurso(MEGA_SENA, 1, [1, 10, 11, 12, 13, 14]),
    ];

    const top3 = Estatisticas.maisSorteados(MEGA_SENA, historico, 3);
    expect(top3.map((f) => f.dezena)).toEqual([1, 2, 3]);
    expect(top3[0].vezes).toBe(3);

    const atrasosLista = Estatisticas.atrasos(MEGA_SENA, historico);
    expect(atrasosLista[0].concursosSemSair).toBe(3);
    const atraso10 = atrasosLista.find((a) => a.dezena === 10);
    expect(atraso10?.concursosSemSair).toBe(2);
  });

  test('4. combinacoesRepetidasAchaQuadra', () => {
    const historico = [
      concurso(MEGA_SENA, 2, [5, 10, 20, 30, 41, 42]),
      concurso(MEGA_SENA, 1, [5, 10, 20, 30, 51, 52]),
    ];

    const quadras = Estatisticas.combinacoesRepetidas(historico, 4);
    expect(quadras.map((c) => c.dezenas)).toEqual([[5, 10, 20, 30]]);
    expect(Estatisticas.combinacoesRepetidas(historico, 6)).toEqual([]);
  });

  test('5. repetidasDoAnteriorEMoldura', () => {
    const historico = historicoAleatorio(LOTOFACIL, 30);

    const repetidas = Estatisticas.repetidasDoAnterior(historico);
    const somaRepetidas = repetidas.reduce((acc, f) => acc + f.concursos, 0);
    expect(somaRepetidas).toBe(29);

    const molduraLista = Estatisticas.moldura(historico);
    const somaMoldura = molduraLista.reduce((acc, f) => acc + f.concursos, 0);
    expect(somaMoldura).toBe(30);
    for (const fatia of molduraLista) {
      expect(fatia.valor).toBeGreaterThanOrEqual(6);
      expect(fatia.valor).toBeLessThanOrEqual(15);
    }
  });

  test('6. movimentacoesDosUltimos10', () => {
    const historico = historicoAleatorio(QUINA, 20);
    const linhas = Estatisticas.movimentacoes(QUINA, historico, 10);

    expect(linhas).toHaveLength(80);
    const somaTotal = linhas.reduce((acc, l) => acc + l.total, 0);
    expect(somaTotal).toBe(50);

    const sairamNoUltimo = new Set(
      linhas
        .filter((l) => l.saiuEm[l.saiuEm.length - 1])
        .map((l) => l.dezena),
    );
    expect(sairamNoUltimo).toEqual(new Set(historico[0].dezenas));
  });

  test('7. geradorRespeitaFiltros', () => {
    const historicoMega = historicoAleatorio(MEGA_SENA, 200);
    const gerador = new GeradorDeJogos(criarRng(1));
    const geradosMega = gerador.gerar(MEGA_SENA, historicoMega, {
      quantidadeDeJogos: 5,
      dezenasPorJogo: 6,
      base: 'MAIS_SORTEADAS',
    });

    expect(geradosMega).toHaveLength(5);
    const unicos = new Set(geradosMega.map((j) => j.dezenas.join(',')));
    expect(unicos.size).toBe(5);

    const top30 = new Set(
      Estatisticas.frequencias(MEGA_SENA, historicoMega.slice(0, 50))
        .sort((a, b) => b.vezes - a.vezes || a.dezena - b.dezena)
        .slice(0, 30)
        .map((f) => f.dezena),
    );
    for (const jogo of geradosMega) {
      for (const d of jogo.dezenas) {
        expect(top30.has(d)).toBe(true);
      }
      expect(Math.abs(jogo.pares - jogo.impares)).toBeLessThanOrEqual(1);
    }

    const historicoLotomania = historicoAleatorio(LOTOMANIA, 50);
    const geradosLotomania = gerador.gerar(LOTOMANIA, historicoLotomania, {
      dezenasPorJogo: 50,
    });
    expect(geradosLotomania.length).toBeGreaterThan(0);
    for (const jogo of geradosLotomania) {
      expect(jogo.dezenas).toHaveLength(50);
      expect(jogo.dezenas.every((d) => dezenaValida(LOTOMANIA, d))).toBe(true);
    }
  });

  test('8. desdobramentoGeraTodasAsCombinacoes', () => {
    const resumoMega = Desdobramento.resumir(MEGA_SENA, range(1, 8));
    expect(resumoMega.totalDeJogos).toBe(28n);
    expect(resumoMega.cabeNoLimite).toBe(true);

    const apostasMega = Desdobramento.jogos(MEGA_SENA, range(1, 8));
    expect(apostasMega).toHaveLength(28);
    expect(new Set(apostasMega.map((a) => a.join(','))).size).toBe(28);

    const resumoLotomania = Desdobramento.resumir(LOTOMANIA, range(0, 54));
    expect(resumoLotomania.cabeNoLimite).toBe(false);
  });

  test('9. fechamentoCalculadoCumpreAGarantia', () => {
    const dezenas = [3, 8, 12, 17, 21, 25, 33, 38, 44, 49, 52, 58];
    const resultado = new Fechador().fechar(MEGA_SENA, dezenas, { acertos: 4 });

    expect(resultado.tipo).toBe('PRONTO');
    if (resultado.tipo !== 'PRONTO') return;
    expect(resultado.origem).toBe('CALCULADO');
    expect(Verificador.cobre(resultado.apostas, dezenas, 4)).toBe(true);
    expect(resultado.apostas.length).toBeLessThan(924);
  });

  test('10. fechamentoLotofacil', () => {
    const dezenas = range(1, 18);
    const resultado = new Fechador().fechar(LOTOFACIL, dezenas, { acertos: 14 });

    expect(resultado.tipo).toBe('PRONTO');
    if (resultado.tipo !== 'PRONTO') return;
    expect(Verificador.cobre(resultado.apostas, dezenas, 14)).toBe(true);
  });

  test('11. fechamentoGrandeDemaisFicaIndisponivel', () => {
    const resultado = new Fechador().fechar(LOTOMANIA, range(0, 59), { acertos: 16 });
    expect(resultado.tipo).toBe('INDISPONIVEL');
  });

  test('12. tabelaInvalidaNaoEUsada', () => {
    const dezenas = range(1, 8);
    const tabelaInvalida: TabelaDeFechamentos = {
      buscar: () => [[0, 1, 2, 3, 4, 5]],
    };
    const resultado = new Fechador(tabelaInvalida).fechar(MEGA_SENA, dezenas, {
      acertos: 4,
    });

    expect(resultado.tipo).toBe('PRONTO');
    if (resultado.tipo !== 'PRONTO') return;
    expect(resultado.origem).toBe('CALCULADO');
    expect(Verificador.cobre(resultado.apostas, dezenas, 4)).toBe(true);
  });

  test('13. conferenciaEFaixas', () => {
    const c3099 = concurso(MEGA_SENA, 3099, [28, 30, 33, 43, 51, 57]);
    const c3000 = concurso(MEGA_SENA, 3000, [1, 2, 3, 4, 5, 6]);
    const jogo = criarJogoSalvo({
      loteria: 'MEGA_SENA',
      titulo: 'Meu jogo',
      origem: 'MANUAL',
      dezenas: [7, 19, 28, 30, 33, 57],
      primeiroConcurso: 3099,
      criadoEmEpochMs: 1_700_000_000_000,
    });

    const conf = Conferidor.conferir(jogo, c3099);
    expect(conf.melhorAcerto).toBe(4);
    expect(conf.faixasPremiadas).toEqual(['Quadra']);
    expect(conf.premiado).toBe(true);

    expect(Conferidor.faixa(LOTOMANIA, 0, 50)).toBe('0 acertos');
    expect(Conferidor.faixa(LOTOMANIA, 0, 49)).toBeNull();
    expect(Conferidor.faixa(MEGA_SENA, 3, 6)).toBeNull();

    const teimosinha = criarJogoSalvo({
      ...jogo,
      primeiroConcurso: 3098,
      quantidadeDeConcursos: 8,
    });
    expect(ultimoConcurso(teimosinha)).toBe(3105);
    expect(Conferidor.conferirPeriodo(teimosinha, [c3099, c3000])).toHaveLength(1);
    expect(Conferidor.vezesQueTeriaPremiado(jogo, [c3099, c3000])).toBe(1);
  });

  test('invariantes de Concurso, Garantia e bases extras do Gerador', () => {
    expect(() =>
      criarConcurso({
        loteria: 'MEGA_SENA',
        numero: 1,
        data: '2026-01-01',
        dezenas: [1, 2, 3, 4, 5],
        acumulou: false,
      }),
    ).toThrow();

    expect(() =>
      criarConcurso({
        loteria: 'MEGA_SENA',
        numero: 1,
        data: '2026-01-01',
        dezenas: [6, 5, 4, 3, 2, 1],
        acumulou: false,
      }),
    ).toThrow();

    expect(condicaoDaGarantia({ acertos: 4 }, MEGA_SENA, 12)).toBe(
      'Garante pelo menos uma aposta com 4 acertos se 4 das 6 dezenas sorteadas estiverem entre as suas 12. Se menos estiverem, o fechamento pode não pagar nada. Ele não aumenta a chance de acertar.',
    );

    const historico = historicoAleatorio(LOTOFACIL, 30);
    const gerador = new GeradorDeJogos(criarRng(42));
    const misturados = gerador.gerar(LOTOFACIL, historico, {
      quantidadeDeJogos: 3,
      dezenasPorJogo: 15,
      base: 'MISTURAR',
      periodo: null,
    });
    expect(misturados).toHaveLength(3);
    for (const j of misturados) {
      expect(j.dezenas).toHaveLength(15);
      expect(j.soma).toBe(j.dezenas.reduce((a, b) => a + b, 0));
    }

    const paresLista = Estatisticas.pares(historico);
    expect(paresLista.reduce((acc, f) => acc + f.concursos, 0)).toBe(30);
  });
});
