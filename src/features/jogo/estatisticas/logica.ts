import {
  Estatisticas,
  LOTERIAS,
  type Atraso,
  type CombinacaoRepetida,
  type Concurso,
  type Fatia,
  type Frequencia,
  type LinhaMovimentacao,
  type LoteriaId,
} from '@/core/domain';

export type Visao =
  | 'MAIS_SORTEADOS'
  | 'ATRASADAS'
  | 'PARES'
  | 'COMBINACOES'
  | 'REPETIDAS_ANTERIOR'
  | 'MOLDURA'
  | 'MOVIMENTACOES';

export const TITULOS_DAS_VISOES: Record<Visao, string> = {
  MAIS_SORTEADOS: 'Mais sorteados',
  ATRASADAS: 'Atrasadas',
  PARES: 'Pares e ímpares',
  COMBINACOES: 'Combinações repetidas',
  REPETIDAS_ANTERIOR: 'Repetidas do anterior',
  MOLDURA: 'Moldura e centro',
  MOVIMENTACOES: 'Movimentações',
};

export type EscolhasEstatistica = { visao: Visao; periodo: number | null };
export const ESCOLHAS_INICIAIS: EscolhasEstatistica = { visao: 'MAIS_SORTEADOS', periodo: null };
export const TOP_MAIS_SORTEADOS = 10;

export function visoesDisponiveis(loteria: LoteriaId): Visao[] {
  const v: Visao[] = ['MAIS_SORTEADOS', 'ATRASADAS', 'PARES'];
  if (loteria === 'MEGA_SENA' || loteria === 'QUINA') v.push('COMBINACOES');
  if (loteria === 'LOTOFACIL' || loteria === 'LOTOMANIA') v.push('REPETIDAS_ANTERIOR');
  if (loteria === 'LOTOFACIL') v.push('MOLDURA');
  v.push('MOVIMENTACOES');
  return v;
}

export function mostraPeriodo(v: Visao): boolean {
  return v !== 'MOVIMENTACOES' && v !== 'ATRASADAS';
}

/** Posição do slider para um `periodo` (null = todos), limitada ao que existe. */
export function valorDoPeriodo(periodo: number | null, total: number): number {
  return periodo === null ? total : Math.min(total, Math.max(1, periodo));
}

export function periodoDoValor(valor: number, total: number): number | null {
  return valor >= total ? null : Math.max(1, valor);
}

export function textoDosJogos(valor: number, total: number): string {
  if (valor >= total) return `Todos os ${total} jogos`;
  return valor === 1 ? 'Último 1 jogo' : `Últimos ${valor} jogos`;
}

export type LinhaDistribuicao = { rotulo: string; percentual: number };
export type CartaoCombinacao = { titulo: string; contagem: number; subtitulo: string };

export type ConteudoEstatistica =
  | { tipo: 'vazio' }
  | { tipo: 'ranking'; itens: Frequencia[] }
  | { tipo: 'atrasos'; itens: Atraso[] }
  | { tipo: 'distribuicao'; titulo: string; descricao: string; linhas: LinhaDistribuicao[] }
  | { tipo: 'combinacoes'; cartoes: CartaoCombinacao[] }
  | { tipo: 'movimentacoes'; concursos: number[]; linhas: LinhaMovimentacao[] };

const dd = (d: number) => String(d).padStart(2, '0');
const plural = (n: number, s: string, p: string) => (n === 1 ? s : p);

const COMBOS: Record<'MEGA_SENA' | 'QUINA', { tamanho: number; plural: string; singular: string }[]> = {
  MEGA_SENA: [
    { tamanho: 6, plural: 'Senas', singular: 'sena' },
    { tamanho: 5, plural: 'Quinas', singular: 'quina' },
    { tamanho: 4, plural: 'Quadras', singular: 'quadra' },
  ],
  QUINA: [
    { tamanho: 5, plural: 'Quinas', singular: 'quina' },
    { tamanho: 4, plural: 'Quadras', singular: 'quadra' },
    { tamanho: 3, plural: 'Ternos', singular: 'terno' },
  ],
};

function linhasDeFatias(fatias: Fatia[], rotulo: (valor: number) => string): LinhaDistribuicao[] {
  return fatias.slice(0, 6).map((f) => ({ rotulo: rotulo(f.valor), percentual: f.percentual }));
}

/** Cálculo pesado: chamar dentro de useMemo. `concursos` vem do mais novo ao mais antigo. */
export function calcularConteudo(
  loteria: LoteriaId,
  todos: readonly Concurso[],
  e: EscolhasEstatistica,
): ConteudoEstatistica {
  if (todos.length === 0) return { tipo: 'vazio' };
  const cfg = LOTERIAS[loteria];
  const recorte = e.periodo === null ? todos : todos.slice(0, e.periodo);
  switch (e.visao) {
    case 'MAIS_SORTEADOS':
      return { tipo: 'ranking', itens: Estatisticas.maisSorteados(loteria, recorte, TOP_MAIS_SORTEADOS) };
    case 'ATRASADAS':
      return { tipo: 'atrasos', itens: Estatisticas.atrasos(loteria, todos).slice(0, 10) };
    case 'PARES':
      return {
        tipo: 'distribuicao',
        titulo: 'Pares e ímpares',
        descricao: 'Como os concursos se dividiram entre dezenas pares e ímpares.',
        linhas: linhasDeFatias(
          Estatisticas.pares(recorte),
          (p) =>
            `${p} ${plural(p, 'par', 'pares')}, ${cfg.dezenasSorteadas - p} ${plural(cfg.dezenasSorteadas - p, 'ímpar', 'ímpares')}`,
        ),
      };
    case 'REPETIDAS_ANTERIOR':
      return {
        tipo: 'distribuicao',
        titulo: 'Repetidas do concurso anterior',
        descricao: 'Quantas dezenas de um concurso voltaram a sair no seguinte.',
        linhas: linhasDeFatias(Estatisticas.repetidasDoAnterior(recorte), (v) => `${v} ${plural(v, 'repetida', 'repetidas')}`),
      };
    case 'MOLDURA':
      return {
        tipo: 'distribuicao',
        titulo: 'Moldura e centro',
        descricao: 'A moldura são as 16 dezenas da borda do volante; o centro são as 9 de dentro.',
        linhas: linhasDeFatias(Estatisticas.moldura(recorte), (v) => `${v} na moldura, ${15 - v} no centro`),
      };
    case 'COMBINACOES': {
      if (loteria !== 'MEGA_SENA' && loteria !== 'QUINA') return { tipo: 'vazio' };
      const cartoes = COMBOS[loteria].map((c) => {
        const achadas: CombinacaoRepetida[] = Estatisticas.combinacoesRepetidas(recorte, c.tamanho);
        const primeira = achadas[0];
        return {
          titulo: `${c.plural} repetidas`,
          contagem: achadas.length,
          subtitulo: primeira
            ? `Exemplo: ${primeira.dezenas.map(dd).join(' ')} saiu ${primeira.vezes} vezes.`
            : `Nenhuma ${c.singular} completa saiu duas vezes no período.`,
        };
      });
      return { tipo: 'combinacoes', cartoes };
    }
    case 'MOVIMENTACOES': {
      const janela = todos.slice(0, 10).reverse();
      return {
        tipo: 'movimentacoes',
        concursos: janela.map((c) => c.numero),
        linhas: Estatisticas.movimentacoes(loteria, todos, 10),
      };
    }
  }
}

export function textoDeAtraso(n: number): string {
  return n === 0 ? 'saiu no último' : `há ${n} concursos`;
}

/** Nível 0..4 do mapa de calor da Lotomania. */
export function nivelDeCalor(total: number): number {
  return Math.min(4, Math.max(0, total));
}
