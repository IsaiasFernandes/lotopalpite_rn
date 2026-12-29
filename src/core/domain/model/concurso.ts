import { LOTERIAS, type LoteriaId } from './loteria';

export interface Premiacao {
  readonly faixa: number;
  readonly descricao: string;
  readonly ganhadores: number;
  /** Prize amount in integer cents. */
  readonly valorEmCentavos: number;
}

export interface ProximoConcurso {
  readonly numero: number;
  /** ISO-8601 date string ("YYYY-MM-DD"). */
  readonly data: string | null;
  /** Estimated prize in integer cents. */
  readonly estimativaEmCentavos: number | null;
}

export interface Concurso {
  readonly loteria: LoteriaId;
  readonly numero: number;
  /** ISO-8601 date string ("YYYY-MM-DD"). */
  readonly data: string;
  /** Sorted ascending; length equals loteria.dezenasSorteadas. */
  readonly dezenas: readonly number[];
  readonly acumulou: boolean;
  readonly premiacoes: readonly Premiacao[];
  readonly proximo: ProximoConcurso | null;
}

export interface NovoConcursoInput {
  readonly loteria: LoteriaId;
  readonly numero: number;
  readonly data: string;
  readonly dezenas: readonly number[];
  readonly acumulou: boolean;
  readonly premiacoes?: readonly Premiacao[];
  readonly proximo?: ProximoConcurso | null;
}

export function validarConcurso(concurso: Concurso): void {
  const cfg = LOTERIAS[concurso.loteria];
  if (concurso.dezenas.length !== cfg.dezenasSorteadas) {
    throw new Error(
      `Concurso ${concurso.numero} de ${cfg.nome} precisa ter ${cfg.dezenasSorteadas} dezenas, recebeu ${concurso.dezenas.length}.`,
    );
  }
  for (let i = 1; i < concurso.dezenas.length; i++) {
    if (concurso.dezenas[i] < concurso.dezenas[i - 1]) {
      throw new Error(`Dezenas do concurso ${concurso.numero} precisam estar ordenadas.`);
    }
  }
}

export function criarConcurso(input: NovoConcursoInput): Concurso {
  const concurso: Concurso = {
    loteria: input.loteria,
    numero: input.numero,
    data: input.data,
    dezenas: [...input.dezenas],
    acumulou: input.acumulou,
    premiacoes: input.premiacoes ?? [],
    proximo: input.proximo ?? null,
  };
  validarConcurso(concurso);
  return concurso;
}
