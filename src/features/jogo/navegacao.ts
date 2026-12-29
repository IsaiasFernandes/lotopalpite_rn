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
