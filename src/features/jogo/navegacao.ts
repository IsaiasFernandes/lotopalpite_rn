import type { Href } from 'expo-router';

export type Aba = 'resultados' | 'estatisticas' | 'montar';

export const TITULOS_DAS_ABAS: Record<Aba, string> = {
  resultados: 'Resultados',
  estatisticas: 'Estatísticas',
  montar: 'Montar jogos',
};

export const ABAS: Aba[] = ['resultados', 'estatisticas', 'montar'];

export function abaValida(valor: string | undefined): Aba {
  return valor === 'estatisticas' || valor === 'montar' ? valor : 'resultados';
}

export function rotaDaAba(slug: string, aba: Aba): Href {
  return `/jogo/${slug}/${aba}` as Href;
}

type EstadoDeRotas = { routes: { key: string; name: string; state?: unknown; params?: unknown }[] } & Record<string, unknown>;

/**
 * Devolve o estado das tabs sem o estado interno da pilha "jogo" (rotas velhas),
 * para que a próxima navegação a uma loteria comece uma pilha nova.
 * Retorna o mesmo objeto se não houver nada a limpar.
 */
export function estadoSemPilhaDeJogo<T extends EstadoDeRotas>(state: T): T {
  const jogo = state.routes.find((r) => r.name === 'jogo');
  if (!jogo || jogo.state === undefined) return state;
  return {
    ...state,
    routes: state.routes.map((r) => (r.name === 'jogo' ? { key: r.key, name: r.name } : r)),
  };
}

type NavegacaoDasTabs = {
  getState(): unknown;
  reset(state: never): void;
};

/** Descarta a pilha de jogo antes de entrar numa loteria a partir do Início. */
export function resetarPilhaDeJogo(navigation: NavegacaoDasTabs): void {
  try {
    const state = navigation.getState() as EstadoDeRotas | undefined;
    if (!state || !Array.isArray(state.routes)) return;
    const novo = estadoSemPilhaDeJogo(state);
    if (novo !== state) navigation.reset(novo as never);
  } catch {
    // Melhor esforço: na pior hipótese a pilha antiga permanece.
  }
}
