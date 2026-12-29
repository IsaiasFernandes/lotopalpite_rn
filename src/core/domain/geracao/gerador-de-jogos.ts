import { frequencias } from '../estatisticas/estatisticas';
import type { Concurso } from '../model/concurso';
import { quantidadeValida, resolverLoteria, type LoteriaRef } from '../model/loteria';

export type BaseGeracao = 'SEM_FILTRO' | 'MAIS_SORTEADAS' | 'MENOS_SORTEADAS' | 'MISTURAR';

export interface FiltrosGeracao {
  readonly quantidadeDeJogos?: number;
  readonly dezenasPorJogo: number;
  readonly base?: BaseGeracao;
  /** Default: 50. Pass null to use full history. */
  readonly periodo?: number | null;
  readonly equilibrarParidade?: boolean;
  readonly evitarJaSorteadas?: boolean;
}

export interface JogoGerado {
  readonly dezenas: readonly number[];
  readonly pares: number;
  readonly impares: number;
  readonly soma: number;
}

/** Injectable PRNG returning a float in [0, 1). */
export type GeradorAleatorio = () => number;

export const MAX_JOGOS = 10;
export const TENTATIVAS_POR_JOGO = 200;

/** Deterministic Mulberry32 PRNG for reproducible tests/generations. */
export function criarRng(semente: number): GeradorAleatorio {
  let estado = semente >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function paridadeEquilibrada(jogo: readonly number[]): boolean {
  let pares = 0;
  for (const d of jogo) {
    if (d % 2 === 0) pares++;
  }
  const impares = jogo.length - pares;
  const folga = Math.max(1, Math.round(jogo.length * 0.2));
  return Math.abs(pares - impares) <= folga;
}

function sortear(pool: readonly number[], k: number, rng: GeradorAleatorio): number[] {
  const copia = [...pool];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    const tmp = copia[i];
    copia[i] = copia[j];
    copia[j] = tmp;
  }
  return copia.slice(0, k).sort((a, b) => a - b);
}

function criarJogoGerado(dezenas: readonly number[]): JogoGerado {
  let pares = 0;
  let soma = 0;
  for (const d of dezenas) {
    if (d % 2 === 0) pares++;
    soma += d;
  }
  return {
    dezenas,
    pares,
    impares: dezenas.length - pares,
    soma,
  };
}

export class GeradorDeJogos {
  constructor(private readonly rng: GeradorAleatorio = Math.random) {}

  gerar(
    loteria: LoteriaRef,
    historico: readonly Concurso[],
    filtros: FiltrosGeracao,
  ): JogoGerado[] {
    const cfg = resolverLoteria(loteria);
    const qtd = filtros.quantidadeDeJogos ?? 3;
    const d = filtros.dezenasPorJogo;
    const base: BaseGeracao = filtros.base ?? 'SEM_FILTRO';
    const periodo = filtros.periodo === undefined ? 50 : filtros.periodo;
    const equilibrarParidade = filtros.equilibrarParidade ?? true;
    const evitarJaSorteadas = filtros.evitarJaSorteadas ?? true;

    if (!Number.isInteger(qtd) || qtd < 1 || qtd > MAX_JOGOS) {
      throw new Error(`Quantidade de jogos deve estar entre 1 e ${MAX_JOGOS}.`);
    }
    if (!quantidadeValida(cfg, d)) {
      throw new Error(
        `Quantidade de dezenas inválida para ${cfg.nome}: ${d} (permitido ${cfg.minimoMarcadas}..${cfg.maximoMarcadas}).`,
      );
    }

    const janela = periodo !== null ? historico.slice(0, periodo) : historico;
    const ordenadas = frequencias(cfg, janela)
      .sort((a, b) => b.vezes - a.vezes || a.dezena - b.dezena)
      .map((f) => f.dezena);

    const metade = Math.floor((ordenadas.length + 1) / 2);
    const quentes = ordenadas.slice(0, metade);
    const frias = ordenadas.slice(ordenadas.length - metade);
    const friasSemSobreposicao = ordenadas.slice(metade);
    const jaSairam = new Set(historico.map((c) => c.dezenas.join(',')));

    const gerados = new Map<string, number[]>();
    let tentativas = 0;
    const maxTentativas = qtd * TENTATIVAS_POR_JOGO;

    while (gerados.size < qtd && tentativas < maxTentativas) {
      tentativas++;
      let candidato: number[];
      switch (base) {
        case 'SEM_FILTRO':
          candidato = sortear(cfg.volante, d, this.rng);
          break;
        case 'MAIS_SORTEADAS':
          candidato = sortear(quentes.length >= d ? quentes : cfg.volante, d, this.rng);
          break;
        case 'MENOS_SORTEADAS':
          candidato = sortear(frias.length >= d ? frias : cfg.volante, d, this.rng);
          break;
        case 'MISTURAR': {
          const q = Math.floor((d + 1) / 2);
          const qTake = Math.min(q, quentes.length);
          const fTake = d - qTake;
          candidato = [
            ...sortear(quentes, qTake, this.rng),
            ...sortear(friasSemSobreposicao, fTake, this.rng),
          ].sort((a, b) => a - b);
          break;
        }
      }

      if (equilibrarParidade && !paridadeEquilibrada(candidato)) continue;
      const chave = candidato.join(',');
      if (
        evitarJaSorteadas &&
        candidato.length === cfg.dezenasSorteadas &&
        jaSairam.has(chave)
      ) {
        continue;
      }
      if (!gerados.has(chave)) {
        gerados.set(chave, candidato);
      }
    }

    return Array.from(gerados.values()).map(criarJogoGerado);
  }
}

export function gerarJogos(
  loteria: LoteriaRef,
  historico: readonly Concurso[],
  filtros: FiltrosGeracao,
  rng: GeradorAleatorio = Math.random,
): JogoGerado[] {
  return new GeradorDeJogos(rng).gerar(loteria, historico, filtros);
}
