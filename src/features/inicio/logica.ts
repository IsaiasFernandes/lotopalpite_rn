import {
  conferir,
  valeParaConcurso,
  type Concurso,
  type JogoSalvo,
  type LoteriaConfig,
  type LoteriaId,
} from '@/core/domain';

/** Texto da regra no cartão da loteria (spec 4.1). */
export function textoDaRegra(l: LoteriaConfig): string {
  if (l.minimoMarcadas === l.maximoMarcadas) {
    return `Marque ${l.minimoMarcadas} de ${l.totalDezenas}, saem ${l.dezenasSorteadas}`;
  }
  return `Marque de ${l.minimoMarcadas} a ${l.maximoMarcadas}, saem ${l.dezenasSorteadas} de ${l.totalDezenas}`;
}

export function textoDoUltimo(numero: number | null | undefined): string {
  return numero == null ? 'Sem resultados ainda' : `Concurso ${numero}`;
}

export function textoJogosSalvos(salvos: number, premiados: number): string {
  return `${salvos} jogos salvos · ${premiados} com prêmio no último concurso`;
}

/** Quantos jogos foram premiados no último concurso da sua loteria. */
export function contarPremiadosNoUltimo(
  jogos: readonly JogoSalvo[],
  ultimos: Partial<Record<LoteriaId, Concurso | null | undefined>>,
): number {
  let total = 0;
  for (const j of jogos) {
    const ultimo = ultimos[j.loteria];
    if (ultimo && valeParaConcurso(j, ultimo.numero) && conferir(j, ultimo).premiado) total++;
  }
  return total;
}
