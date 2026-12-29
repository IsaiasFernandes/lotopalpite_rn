import type { Concurso } from '../model/concurso';
import {
  valeParaConcurso,
  type Conferencia,
  type JogoSalvo,
} from '../model/jogo-salvo';
import { resolverLoteria, type LoteriaRef } from '../model/loteria';

export function acertos(
  aposta: readonly number[],
  sorteadas: readonly number[],
): number {
  const conjuntoSorteadas = new Set(sorteadas);
  let total = 0;
  for (const d of aposta) {
    if (conjuntoSorteadas.has(d)) total++;
  }
  return total;
}

export function faixa(
  loteria: LoteriaRef,
  quantidadeDeAcertos: number,
  marcadas: number,
): string | null {
  const cfg = resolverLoteria(loteria);
  if (quantidadeDeAcertos === 0) {
    return cfg.id === 'LOTOMANIA' && marcadas === 50 ? (cfg.faixas[0] ?? null) : null;
  }
  return cfg.faixas[quantidadeDeAcertos] ?? null;
}

export function conferir(jogo: JogoSalvo, concurso: Concurso): Conferencia {
  if (jogo.loteria !== concurso.loteria) {
    throw new Error(
      `Loteria do jogo (${jogo.loteria}) difere do concurso (${concurso.loteria}).`,
    );
  }

  let melhorAcerto = 0;
  const faixasPremiadas: string[] = [];

  for (const aposta of jogo.apostas) {
    const qtdAcertos = acertos(aposta, concurso.dezenas);
    if (qtdAcertos > melhorAcerto) {
      melhorAcerto = qtdAcertos;
    }
    const premiacao = faixa(jogo.loteria, qtdAcertos, aposta.length);
    if (premiacao !== null) {
      faixasPremiadas.push(premiacao);
    }
  }

  return {
    concurso: concurso.numero,
    melhorAcerto,
    faixasPremiadas,
    premiado: faixasPremiadas.length > 0,
  };
}

export function conferirPeriodo(
  jogo: JogoSalvo,
  concursos: readonly Concurso[],
): Conferencia[] {
  return concursos
    .filter((c) => c.loteria === jogo.loteria && valeParaConcurso(jogo, c.numero))
    .sort((a, b) => a.numero - b.numero)
    .map((c) => conferir(jogo, c));
}

export function vezesQueTeriaPremiado(
  jogo: JogoSalvo,
  historico: readonly Concurso[],
): number {
  let total = 0;
  for (const c of historico) {
    if (c.loteria === jogo.loteria && conferir(jogo, c).premiado) {
      total++;
    }
  }
  return total;
}

export const Conferidor = Object.freeze({
  acertos,
  faixa,
  conferir,
  conferirPeriodo,
  vezesQueTeriaPremiado,
});
