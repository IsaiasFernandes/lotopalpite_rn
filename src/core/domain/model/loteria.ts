export type LoteriaId = 'MEGA_SENA' | 'QUINA' | 'LOTOFACIL' | 'LOTOMANIA';
export type LoteriaSlug = 'megasena' | 'quina' | 'lotofacil' | 'lotomania';

export interface LoteriaConfig {
  readonly id: LoteriaId;
  readonly slugApi: LoteriaSlug;
  readonly nome: string;
  readonly primeiraDezena: number;
  readonly totalDezenas: number;
  readonly dezenasSorteadas: number;
  readonly minimoMarcadas: number;
  readonly maximoMarcadas: number;
  /** Map of hit count -> prize tier name (Lotomania includes 0). */
  readonly faixas: Readonly<Record<number, string>>;
  readonly ultimaDezena: number;
  readonly volante: readonly number[];
  readonly menorFaixa: number;
}

export type LoteriaRef = LoteriaId | LoteriaConfig;

interface LoteriaBase {
  readonly id: LoteriaId;
  readonly slugApi: LoteriaSlug;
  readonly nome: string;
  readonly primeiraDezena: number;
  readonly totalDezenas: number;
  readonly dezenasSorteadas: number;
  readonly minimoMarcadas: number;
  readonly maximoMarcadas: number;
  readonly faixas: Readonly<Record<number, string>>;
}

function criarLoteria(base: LoteriaBase): LoteriaConfig {
  const ultimaDezena = base.primeiraDezena + base.totalDezenas - 1;
  const volante: number[] = [];
  for (let d = base.primeiraDezena; d <= ultimaDezena; d++) {
    volante.push(d);
  }
  const chavesPositivas = Object.keys(base.faixas)
    .map(Number)
    .filter((k) => k > 0);
  const menorFaixa = Math.min(...chavesPositivas);

  return Object.freeze({
    ...base,
    faixas: Object.freeze({ ...base.faixas }),
    ultimaDezena,
    volante: Object.freeze(volante),
    menorFaixa,
  });
}

export const LOTERIAS: Readonly<Record<LoteriaId, LoteriaConfig>> = Object.freeze({
  MEGA_SENA: criarLoteria({
    id: 'MEGA_SENA',
    slugApi: 'megasena',
    nome: 'Mega-Sena',
    primeiraDezena: 1,
    totalDezenas: 60,
    dezenasSorteadas: 6,
    minimoMarcadas: 6,
    maximoMarcadas: 20,
    faixas: {
      6: 'Sena',
      5: 'Quina',
      4: 'Quadra',
    },
  }),
  QUINA: criarLoteria({
    id: 'QUINA',
    slugApi: 'quina',
    nome: 'Quina',
    primeiraDezena: 1,
    totalDezenas: 80,
    dezenasSorteadas: 5,
    minimoMarcadas: 5,
    maximoMarcadas: 15,
    faixas: {
      5: 'Quina',
      4: 'Quadra',
      3: 'Terno',
      2: 'Duque',
    },
  }),
  LOTOFACIL: criarLoteria({
    id: 'LOTOFACIL',
    slugApi: 'lotofacil',
    nome: 'Lotofácil',
    primeiraDezena: 1,
    totalDezenas: 25,
    dezenasSorteadas: 15,
    minimoMarcadas: 15,
    maximoMarcadas: 20,
    faixas: {
      11: '11 pontos',
      12: '12 pontos',
      13: '13 pontos',
      14: '14 pontos',
      15: '15 pontos',
    },
  }),
  LOTOMANIA: criarLoteria({
    id: 'LOTOMANIA',
    slugApi: 'lotomania',
    nome: 'Lotomania',
    primeiraDezena: 0,
    totalDezenas: 100,
    dezenasSorteadas: 20,
    minimoMarcadas: 50,
    maximoMarcadas: 50,
    faixas: {
      0: '0 acertos',
      15: '15 acertos',
      16: '16 acertos',
      17: '17 acertos',
      18: '18 acertos',
      19: '19 acertos',
      20: '20 acertos',
    },
  }),
});

export const LOTERIA_IDS: readonly LoteriaId[] = Object.freeze([
  'MEGA_SENA',
  'QUINA',
  'LOTOFACIL',
  'LOTOMANIA',
]);

export const TODAS_LOTERIAS: readonly LoteriaConfig[] = Object.freeze(
  LOTERIA_IDS.map((id) => LOTERIAS[id]),
);

const POR_SLUG: Readonly<Record<string, LoteriaConfig>> = Object.freeze(
  TODAS_LOTERIAS.reduce<Record<string, LoteriaConfig>>((acc, cfg) => {
    acc[cfg.slugApi] = cfg;
    return acc;
  }, {}),
);

export function resolverLoteria(loteria: LoteriaRef): LoteriaConfig {
  return typeof loteria === 'string' ? LOTERIAS[loteria] : loteria;
}

export function doSlug(slug: string): LoteriaConfig | null {
  return POR_SLUG[slug] ?? null;
}

export function dezenaValida(loteria: LoteriaRef, dezena: number): boolean {
  const cfg = resolverLoteria(loteria);
  return Number.isInteger(dezena) && dezena >= cfg.primeiraDezena && dezena <= cfg.ultimaDezena;
}

export function quantidadeValida(loteria: LoteriaRef, marcadas: number): boolean {
  const cfg = resolverLoteria(loteria);
  return (
    Number.isInteger(marcadas) &&
    marcadas >= cfg.minimoMarcadas &&
    marcadas <= cfg.maximoMarcadas
  );
}
