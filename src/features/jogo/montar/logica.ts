import {
  LOTERIAS,
  MAX_JOGOS,
  type BaseGeracao,
  type LoteriaId,
} from '@/core/domain';

export type Modo = 'GERADOR' | 'FECHAMENTO' | 'DESDOBRAMENTO';
export const MODOS: { valor: Modo; rotulo: string }[] = [
  { valor: 'GERADOR', rotulo: 'Gerador' },
  { valor: 'FECHAMENTO', rotulo: 'Fechamento' },
  { valor: 'DESDOBRAMENTO', rotulo: 'Desdobrar' },
];

export const TEIMOSINHA = 8;

export type Filtros = {
  quantidadeDeJogos: number;
  dezenasPorJogo: number;
  base: BaseGeracao;
  periodo: number | null;
  equilibrarParidade: boolean;
  evitarJaSorteadas: boolean;
};

export function filtrosIniciais(loteria: LoteriaId): Filtros {
  return {
    quantidadeDeJogos: 3,
    dezenasPorJogo: LOTERIAS[loteria].minimoMarcadas,
    base: 'SEM_FILTRO',
    periodo: 50,
    equilibrarParidade: true,
    evitarJaSorteadas: true,
  };
}

export const GARANTIAS_POSSIVEIS: Record<LoteriaId, number[]> = {
  MEGA_SENA: [4, 5],
  QUINA: [3, 4],
  LOTOFACIL: [11, 12, 13, 14],
  LOTOMANIA: [16, 17],
};

export const BASES: { valor: BaseGeracao; rotulo: string }[] = [
  { valor: 'SEM_FILTRO', rotulo: 'Sem filtro' },
  { valor: 'MAIS_SORTEADAS', rotulo: 'Mais sorteadas' },
  { valor: 'MENOS_SORTEADAS', rotulo: 'Menos sorteadas' },
  { valor: 'MISTURAR', rotulo: 'Misturar' },
];

export function resumoFiltros(f: Filtros): string {
  const partes: string[] = [];
  if (f.base !== 'SEM_FILTRO') {
    const nome = BASES.find((b) => b.valor === f.base)?.rotulo ?? '';
    partes.push(`${nome}, ${f.periodo === null ? 'todos os concursos' : `últimos ${f.periodo}`}`);
  }
  if (f.equilibrarParidade) partes.push('pares equilibrados');
  if (f.evitarJaSorteadas) partes.push('sem repetir sorteios');
  return partes.length === 0 ? 'Sem filtro' : partes.join(' · ');
}

export function textoDicaDezenas(loteria: LoteriaId): string {
  const l = LOTERIAS[loteria];
  return l.minimoMarcadas === l.maximoMarcadas
    ? `Na ${l.nome} o jogo é sempre de ${l.minimoMarcadas} dezenas.`
    : `Na ${l.nome} cada jogo pode ter de ${l.minimoMarcadas} a ${l.maximoMarcadas} dezenas.`;
}

export function rotuloDaGarantia(loteria: LoteriaId, k: number): string {
  return LOTERIAS[loteria].faixas[k] ?? `${k} acertos`;
}

export const LIMITE_JOGOS = MAX_JOGOS;
