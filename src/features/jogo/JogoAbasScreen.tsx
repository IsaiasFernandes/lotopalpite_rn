import { TelaPlaceholder } from '@/core/designsystem';

export type Aba = 'resultados' | 'estatisticas' | 'montar';

export const TITULOS_DAS_ABAS: Record<Aba, string> = {
  resultados: 'Resultados',
  estatisticas: 'Estatísticas',
  montar: 'Montar jogos',
};

export function abaValida(valor: string | undefined): Aba {
  return valor === 'estatisticas' || valor === 'montar' ? valor : 'resultados';
}

export function JogoAbasScreen({ loteria, aba }: { loteria: string; aba: Aba }) {
  return <TelaPlaceholder titulo={TITULOS_DAS_ABAS[aba]} detalhe={loteria} />;
}
