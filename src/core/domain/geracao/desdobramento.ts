import { dezenaValida, resolverLoteria, type LoteriaConfig, type LoteriaRef } from '../model/loteria';
import { binomialGrande, combinacoes } from './combinatoria';

export const LIMITE_DE_JOGOS = 5_000n;

export interface DesdobramentoResumo {
  readonly dezenas: readonly number[];
  readonly tamanhoDoJogo: number;
  readonly totalDeJogos: bigint;
  readonly cabeNoLimite: boolean;
}

function validar(cfg: LoteriaConfig, dezenas: readonly number[]): void {
  if (new Set(dezenas).size !== dezenas.length) {
    throw new Error('Dezenas repetidas.');
  }
  for (const d of dezenas) {
    if (!dezenaValida(cfg, d)) {
      throw new Error(`Dezena fora do volante da ${cfg.nome}: ${d}.`);
    }
  }
  if (dezenas.length <= cfg.minimoMarcadas) {
    throw new Error(
      `Marque mais de ${cfg.minimoMarcadas} dezenas para montar um desdobramento.`,
    );
  }
}

export function resumir(loteria: LoteriaRef, dezenas: readonly number[]): DesdobramentoResumo {
  const cfg = resolverLoteria(loteria);
  validar(cfg, dezenas);
  const ordenadas = [...dezenas].sort((a, b) => a - b);
  const totalDeJogos = binomialGrande(ordenadas.length, cfg.minimoMarcadas);
  return {
    dezenas: ordenadas,
    tamanhoDoJogo: cfg.minimoMarcadas,
    totalDeJogos,
    cabeNoLimite: totalDeJogos <= LIMITE_DE_JOGOS,
  };
}

export function jogos(
  loteria: LoteriaRef,
  dezenas: readonly number[],
  limite = Number.MAX_SAFE_INTEGER,
): number[][] {
  const cfg = resolverLoteria(loteria);
  validar(cfg, dezenas);
  if (limite <= 0) return [];
  const ordenadas = [...dezenas].sort((a, b) => a - b);
  const resultado: number[][] = [];
  for (const combinacao of combinacoes(ordenadas, cfg.minimoMarcadas)) {
    resultado.push(combinacao);
    if (resultado.length >= limite) break;
  }
  return resultado;
}

export const Desdobramento = Object.freeze({
  LIMITE_DE_JOGOS,
  resumir,
  jogos,
});
