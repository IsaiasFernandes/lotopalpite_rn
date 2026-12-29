import type { LoteriaId } from './loteria';

export type OrigemDoJogo = 'GERADOR' | 'FECHAMENTO' | 'DESDOBRAMENTO' | 'MANUAL';

export interface JogoSalvo {
  /** Auto-generated on insert (0 for unsaved games). */
  readonly id: number;
  readonly loteria: LoteriaId;
  readonly titulo: string;
  readonly origem: OrigemDoJogo;
  readonly dezenas: readonly number[];
  readonly apostas: readonly (readonly number[])[];
  readonly primeiroConcurso: number;
  /** 1 for single draw; >1 for teimosinha. */
  readonly quantidadeDeConcursos: number;
  /** Creation timestamp in Unix epoch milliseconds. */
  readonly criadoEmEpochMs: number;
}

export interface NovoJogoSalvoInput {
  readonly id?: number;
  readonly loteria: LoteriaId;
  readonly titulo: string;
  readonly origem: OrigemDoJogo;
  readonly dezenas: readonly number[];
  readonly apostas?: readonly (readonly number[])[];
  readonly primeiroConcurso: number;
  readonly quantidadeDeConcursos?: number;
  readonly criadoEmEpochMs?: number;
}

export interface Conferencia {
  readonly concurso: number;
  readonly melhorAcerto: number;
  /** One entry per winning bet. */
  readonly faixasPremiadas: readonly string[];
  readonly premiado: boolean;
}

export function criarJogoSalvo(input: NovoJogoSalvoInput): JogoSalvo {
  const dezenas = [...input.dezenas];
  return {
    id: input.id ?? 0,
    loteria: input.loteria,
    titulo: input.titulo,
    origem: input.origem,
    dezenas,
    apostas: input.apostas ? input.apostas.map((a) => [...a]) : [dezenas],
    primeiroConcurso: input.primeiroConcurso,
    quantidadeDeConcursos: input.quantidadeDeConcursos ?? 1,
    criadoEmEpochMs: input.criadoEmEpochMs ?? Date.now(),
  };
}

export function ultimoConcurso(jogo: JogoSalvo): number {
  return jogo.primeiroConcurso + jogo.quantidadeDeConcursos - 1;
}

export function valeParaConcurso(jogo: JogoSalvo, numero: number): boolean {
  return numero >= jogo.primeiroConcurso && numero <= ultimoConcurso(jogo);
}

export function estaPremiado(conferencia: Conferencia): boolean {
  return conferencia.faixasPremiadas.length > 0;
}
