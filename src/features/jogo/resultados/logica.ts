import type { Concurso } from '@/core/domain';

export type FiltrosResultados = {
  periodo: number | null;
  textoDezena: string;
  soAcumulados: boolean;
  painelAberto: boolean;
};

export const FILTROS_INICIAIS: FiltrosResultados = {
  periodo: 50,
  textoDezena: '',
  soAcumulados: false,
  painelAberto: false,
};

/** Só dígitos, no máximo 2 caracteres. */
export function sanitizarDezena(texto: string): string {
  return texto.replace(/\D/g, '').slice(0, 2);
}

export function dezenaDoTexto(texto: string): number | null {
  const t = texto.trim();
  return /^\d+$/.test(t) ? Number(t) : null;
}

/** `concursos` vem do mais novo para o mais antigo. */
export function aplicarFiltros(concursos: readonly Concurso[], f: FiltrosResultados) {
  const noPeriodo = f.periodo === null ? concursos : concursos.slice(0, f.periodo);
  const dezena = dezenaDoTexto(f.textoDezena);
  const lista = noPeriodo.filter(
    (c) => (dezena === null || c.dezenas.includes(dezena)) && (!f.soAcumulados || c.acumulou),
  );
  return { concursos: lista, totalNoPeriodo: noPeriodo.length, dezena };
}

export function resumoDosResultados(
  exibidos: number,
  totalNoPeriodo: number,
  dezena: number | null,
  soAcumulados: boolean,
): string {
  let t = `${exibidos} de ${totalNoPeriodo} concursos`;
  if (dezena !== null) t += ` com a dezena ${String(dezena).padStart(2, '0')}`;
  if (soAcumulados) t += ', só acumulados';
  return t;
}

/** "2024-05-31" -> "31/05/2024". */
export function dataBR(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split('-');
  return a && m && d ? `${d}/${m}/${a}` : iso;
}
