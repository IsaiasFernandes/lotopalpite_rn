import { useEffect, useReducer, useRef } from 'react';

import type { Concurso, JogoSalvo, LoteriaId } from '@/core/domain';

import { HISTORICO, chaveDoHistorico, contarLote, TAMANHO_DO_LOTE } from './logica';

// Cache entre renders/telas: chave (jogo + último concurso + tamanho) -> contagem.
const cache = new Map<string, number>();

export function limparCacheDoBacktest() {
  cache.clear();
}

/**
 * Calcula "quantas vezes teria premiado" fora do render: um lote de concursos por
 * tick de timer, para nunca travar a thread JS (desdobramentos têm milhares de apostas).
 */
export function useBacktest(
  jogos: readonly JogoSalvo[],
  concursos: Partial<Record<LoteriaId, readonly Concurso[] | undefined>>,
): (jogo: JogoSalvo) => number | null {
  const [, atualizar] = useReducer((x: number) => x + 1, 0);
  const fila = useRef<{ chave: string; jogo: JogoSalvo; hist: readonly Concurso[]; pos: number; soma: number }[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viva = useRef(true);

  const historicoDe = (l: LoteriaId) => (concursos[l] ?? []).slice(0, HISTORICO);

  // Recalcula a fila sempre que jogos/concursos mudam.
  const assinatura = jogos.map((j) => chaveDoHistorico(j, historicoDe(j.loteria))).join('|');
  useEffect(() => {
    viva.current = true;
    const pendentes = jogos
      .map((jogo) => {
        const hist = historicoDe(jogo.loteria);
        return { chave: chaveDoHistorico(jogo, hist), jogo, hist, pos: 0, soma: 0 };
      })
      .filter((p) => !cache.has(p.chave));
    fila.current = pendentes;
    if (pendentes.length === 0) return;

    const passo = () => {
      timer.current = null;
      if (!viva.current) return;
      const atual = fila.current[0];
      if (!atual) return;
      atual.soma += contarLote(atual.jogo, atual.hist, atual.pos);
      atual.pos += TAMANHO_DO_LOTE;
      if (atual.pos >= atual.hist.length) {
        cache.set(atual.chave, atual.soma);
        fila.current.shift();
        atualizar();
      }
      if (fila.current.length > 0) timer.current = setTimeout(passo, 0);
    };
    timer.current = setTimeout(passo, 0);
    return () => {
      viva.current = false;
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assinatura]);

  return (jogo) => cache.get(chaveDoHistorico(jogo, historicoDe(jogo.loteria))) ?? null;
}
