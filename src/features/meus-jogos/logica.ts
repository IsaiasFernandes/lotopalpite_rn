import {
  conferirPeriodo,
  vezesQueTeriaPremiado,
  type Concurso,
  type JogoSalvo,
  type LoteriaId,
} from '@/core/domain';

export const HISTORICO = 200;

export type ItemJogo = {
  jogo: JogoSalvo;
  conferido: Concurso | null;
  melhorAcerto: number;
  faixas: string[];
  /** null enquanto o backtest é calculado em segundo plano. */
  vezesNoHistorico: number | null;
  concursosNoHistorico: number;
};

/** `concursos[loteria]` vem do mais novo ao mais antigo (até HISTORICO itens). */
export function montarItens(
  jogos: readonly JogoSalvo[],
  concursos: Partial<Record<LoteriaId, readonly Concurso[]>>,
  vezes: (jogo: JogoSalvo) => number | null = (j) => vezesQueTeriaPremiado(j, (concursos[j.loteria] ?? []).slice(0, HISTORICO)),
): ItemJogo[] {
  return jogos.map((jogo) => {
    const historico = (concursos[jogo.loteria] ?? []).slice(0, HISTORICO);
    const conferencias = conferirPeriodo(jogo, historico);
    const ultima = conferencias[conferencias.length - 1];
    const conferido = ultima ? (historico.find((c) => c.numero === ultima.concurso) ?? null) : null;
    return {
      jogo,
      conferido,
      melhorAcerto: ultima?.melhorAcerto ?? 0,
      faixas: ultima ? [...ultima.faixasPremiadas] : [],
      vezesNoHistorico: vezes(jogo),
      concursosNoHistorico: historico.length,
    };
  });
}

export function textoDaConferencia(item: ItemJogo): string {
  if (!item.conferido) return `Aguardando o concurso ${item.jogo.primeiroConcurso}`;
  const base = `Concurso ${item.conferido.numero}: ${item.melhorAcerto} acertos`;
  if (item.faixas.length > 0) return `${base}, ${[...new Set(item.faixas)].join(', ')}`;
  return `${base}, sem prêmio`;
}

export function textoDoHistorico(item: ItemJogo): string {
  if (item.vezesNoHistorico === null) return `Conferindo os últimos ${item.concursosNoHistorico} concursos…`;
  return `Nos últimos ${item.concursosNoHistorico} concursos, teria premiado ${item.vezesNoHistorico} vezes.`;
}

/** Chave de cache do backtest: muda quando o jogo ou o histórico mudam. */
export function chaveDoHistorico(jogo: JogoSalvo, historico: readonly Concurso[]): string {
  return `${jogo.id}:${jogo.apostas.length}:${historico[0]?.numero ?? 0}:${historico.length}`;
}

export const TAMANHO_DO_LOTE = 20;

/** Conta, em lotes de concursos, quantas vezes o jogo teria premiado (retomável). */
export function contarLote(jogo: JogoSalvo, historico: readonly Concurso[], inicio: number): number {
  return vezesQueTeriaPremiado(jogo, historico.slice(inicio, inicio + TAMANHO_DO_LOTE));
}
