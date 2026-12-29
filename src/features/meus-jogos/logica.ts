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
  vezesNoHistorico: number;
  concursosNoHistorico: number;
};

/** `concursos[loteria]` vem do mais novo ao mais antigo (até HISTORICO itens). */
export function montarItens(
  jogos: readonly JogoSalvo[],
  concursos: Partial<Record<LoteriaId, readonly Concurso[]>>,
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
      vezesNoHistorico: vezesQueTeriaPremiado(jogo, historico),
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
  return `Nos últimos ${item.concursosNoHistorico} concursos, teria premiado ${item.vezesNoHistorico} vezes.`;
}
