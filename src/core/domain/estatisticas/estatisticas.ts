import { binomial, combinacoes } from '../geracao/combinatoria';
import type { Concurso } from '../model/concurso';
import { resolverLoteria, type LoteriaRef } from '../model/loteria';

export interface Frequencia {
  readonly dezena: number;
  readonly vezes: number;
}

export interface Atraso {
  readonly dezena: number;
  readonly concursosSemSair: number;
}

export interface Fatia {
  readonly valor: number;
  readonly concursos: number;
  readonly total: number;
  readonly percentual: number;
}

export interface CombinacaoRepetida {
  readonly dezenas: readonly number[];
  readonly vezes: number;
}

export interface LinhaMovimentacao {
  readonly dezena: number;
  /** Ordered oldest -> newest. */
  readonly saiuEm: readonly boolean[];
  readonly total: number;
}

export const MOLDURA_LOTOFACIL: ReadonlySet<number> = new Set([
  1, 2, 3, 4, 5, 6, 10, 11, 15, 16, 20, 21, 22, 23, 24, 25,
]);

const MAX_COMBINACOES_POR_CONCURSO = 10_000;

function fatias(valores: readonly number[]): Fatia[] {
  const contagem = new Map<number, number>();
  for (const valor of valores) {
    contagem.set(valor, (contagem.get(valor) ?? 0) + 1);
  }
  const total = valores.length;
  const resultado: Fatia[] = [];
  for (const [valor, concursos] of contagem.entries()) {
    resultado.push({
      valor,
      concursos,
      total,
      percentual: total === 0 ? 0 : (concursos * 100) / total,
    });
  }
  resultado.sort((a, b) => b.concursos - a.concursos);
  return resultado;
}

export function frequencias(loteria: LoteriaRef, concursos: readonly Concurso[]): Frequencia[] {
  const cfg = resolverLoteria(loteria);
  const contagem = new Int32Array(cfg.totalDezenas);
  for (const c of concursos) {
    for (const d of c.dezenas) {
      contagem[d - cfg.primeiraDezena]++;
    }
  }
  return cfg.volante.map((d) => ({
    dezena: d,
    vezes: contagem[d - cfg.primeiraDezena],
  }));
}

export function maisSorteados(
  loteria: LoteriaRef,
  concursos: readonly Concurso[],
  topN: number,
): Frequencia[] {
  if (!Number.isInteger(topN) || topN < 1 || topN > 10) {
    throw new Error(`topN deve estar entre 1 e 10, recebeu ${topN}.`);
  }
  return frequencias(loteria, concursos)
    .sort((a, b) => b.vezes - a.vezes || a.dezena - b.dezena)
    .slice(0, topN);
}

export function atrasos(loteria: LoteriaRef, concursos: readonly Concurso[]): Atraso[] {
  const cfg = resolverLoteria(loteria);
  const resultado: Atraso[] = cfg.volante.map((d) => {
    const idx = concursos.findIndex((c) => c.dezenas.includes(d));
    return {
      dezena: d,
      concursosSemSair: idx < 0 ? concursos.length : idx,
    };
  });
  resultado.sort((a, b) => b.concursosSemSair - a.concursosSemSair || a.dezena - b.dezena);
  return resultado;
}

export function pares(concursos: readonly Concurso[]): Fatia[] {
  return fatias(
    concursos.map((c) => {
      let qtd = 0;
      for (const d of c.dezenas) {
        if (d % 2 === 0) qtd++;
      }
      return qtd;
    }),
  );
}

export function repetidasDoAnterior(concursos: readonly Concurso[]): Fatia[] {
  const intersecoes: number[] = [];
  for (let i = 0; i < concursos.length - 1; i++) {
    const atual = concursos[i];
    const anterior = new Set(concursos[i + 1].dezenas);
    let repetidas = 0;
    for (const d of atual.dezenas) {
      if (anterior.has(d)) repetidas++;
    }
    intersecoes.push(repetidas);
  }
  return fatias(intersecoes);
}

export function moldura(concursos: readonly Concurso[]): Fatia[] {
  for (const c of concursos) {
    if (c.loteria !== 'LOTOFACIL') {
      throw new Error('Estatística de moldura só existe para a Lotofácil.');
    }
  }
  return fatias(
    concursos.map((c) => {
      let qtd = 0;
      for (const d of c.dezenas) {
        if (MOLDURA_LOTOFACIL.has(d)) qtd++;
      }
      return qtd;
    }),
  );
}

export function combinacoesRepetidas(
  concursos: readonly Concurso[],
  tamanho: number,
): CombinacaoRepetida[] {
  const contagem = new Map<string, { dezenas: number[]; vezes: number }>();

  for (const c of concursos) {
    if (binomial(c.dezenas.length, tamanho) > MAX_COMBINACOES_POR_CONCURSO) {
      throw new Error(
        `Combinação C(${c.dezenas.length}, ${tamanho}) excede o limite de ${MAX_COMBINACOES_POR_CONCURSO} por concurso.`,
      );
    }
    for (const sub of combinacoes(c.dezenas, tamanho)) {
      const chave = sub.join(', ');
      const existente = contagem.get(chave);
      if (existente) {
        existente.vezes++;
      } else {
        contagem.set(chave, { dezenas: sub, vezes: 1 });
      }
    }
  }

  const resultado: { chave: string; item: CombinacaoRepetida }[] = [];
  for (const [chave, { dezenas, vezes }] of contagem.entries()) {
    if (vezes > 1) {
      resultado.push({ chave, item: { dezenas, vezes } });
    }
  }

  resultado.sort((a, b) => {
    const diff = b.item.vezes - a.item.vezes;
    if (diff !== 0) return diff;
    return a.chave < b.chave ? -1 : a.chave > b.chave ? 1 : 0;
  });

  return resultado.map((r) => r.item);
}

export function movimentacoes(
  loteria: LoteriaRef,
  concursos: readonly Concurso[],
  ultimos = 10,
): LinhaMovimentacao[] {
  const cfg = resolverLoteria(loteria);
  const janela = concursos.slice(0, ultimos).reverse();
  const conjuntos = janela.map((c) => new Set(c.dezenas));

  return cfg.volante.map((d) => {
    const saiuEm = conjuntos.map((s) => s.has(d));
    let total = 0;
    for (const saiu of saiuEm) {
      if (saiu) total++;
    }
    return { dezena: d, saiuEm, total };
  });
}

export const Estatisticas = Object.freeze({
  MOLDURA_LOTOFACIL,
  frequencias,
  maisSorteados,
  atrasos,
  pares,
  repetidasDoAnterior,
  moldura,
  combinacoesRepetidas,
  movimentacoes,
});
