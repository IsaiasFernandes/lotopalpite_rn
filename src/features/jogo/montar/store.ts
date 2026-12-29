import { createStore } from 'zustand/vanilla';

import {
  LOTERIAS,
  type JogoGerado,
  type LoteriaId,
  type OrigemDoJogo,
  type ResultadoFechamento,
} from '@/core/domain';

import {
  GARANTIAS_POSSIVEIS,
  LIMITE_JOGOS,
  filtrosIniciais,
  type Filtros,
  type Modo,
} from './logica';

export type ParaSalvar = {
  titulo: string;
  origem: OrigemDoJogo;
  dezenas: number[];
  apostas: number[][];
};

export type MontarState = {
  loteria: LoteriaId;
  modo: Modo;
  filtros: Filtros;
  filtrosAbertos: boolean;
  gerados: JogoGerado[];
  marcadas: number[];
  garantia: number;
  calculando: boolean;
  fechamento: ResultadoFechamento | null;
  paraSalvar: ParaSalvar | null;
  teimosinha: boolean;
  /** A geração inicial já rodou (com o histórico carregado). */
  iniciou: boolean;
  erroGerar: boolean;
  escolherModo: (m: Modo) => void;
  abrirFiltros: (aberto: boolean) => void;
  mudarFiltros: (parcial: Partial<Filtros>) => void;
  mudarQuantidade: (delta: number) => void;
  mudarDezenasPorJogo: (delta: number) => void;
  definirGerados: (g: JogoGerado[], erro?: boolean) => void;
  marcarIniciou: () => void;
  alternarDezena: (d: number) => void;
  escolherGarantia: (k: number) => void;
  definirCalculando: (c: boolean) => void;
  definirFechamento: (r: ResultadoFechamento | null) => void;
  pedirSalvar: (p: ParaSalvar) => void;
  cancelarSalvar: () => void;
  alternarTeimosinha: () => void;
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function criarMontarStore(loteria: LoteriaId) {
  const cfg = LOTERIAS[loteria];
  return createStore<MontarState>()((set) => ({
    loteria,
    modo: 'GERADOR',
    filtros: filtrosIniciais(loteria),
    filtrosAbertos: false,
    gerados: [],
    marcadas: [],
    garantia: GARANTIAS_POSSIVEIS[loteria][0],
    calculando: false,
    fechamento: null,
    paraSalvar: null,
    teimosinha: false,
    iniciou: false,
    erroGerar: false,
    escolherModo: (modo) => set({ modo }),
    abrirFiltros: (filtrosAbertos) => set({ filtrosAbertos }),
    mudarFiltros: (parcial) => set((s) => ({ filtros: { ...s.filtros, ...parcial } })),
    mudarQuantidade: (delta) =>
      set((s) => ({
        filtros: { ...s.filtros, quantidadeDeJogos: clamp(s.filtros.quantidadeDeJogos + delta, 1, LIMITE_JOGOS) },
      })),
    mudarDezenasPorJogo: (delta) =>
      set((s) => ({
        filtros: {
          ...s.filtros,
          dezenasPorJogo: clamp(s.filtros.dezenasPorJogo + delta, cfg.minimoMarcadas, cfg.maximoMarcadas),
        },
      })),
    definirGerados: (gerados, erro = false) => set({ gerados, erroGerar: erro }),
    marcarIniciou: () => set({ iniciou: true }),
    alternarDezena: (d) =>
      set((s) => ({
        marcadas: s.marcadas.includes(d) ? s.marcadas.filter((x) => x !== d) : [...s.marcadas, d].sort((a, b) => a - b),
        fechamento: null,
      })),
    escolherGarantia: (garantia) => set({ garantia, fechamento: null }),
    definirCalculando: (calculando) => set({ calculando }),
    definirFechamento: (fechamento) => set({ fechamento }),
    pedirSalvar: (paraSalvar) => set({ paraSalvar, teimosinha: false }),
    cancelarSalvar: () => set({ paraSalvar: null }),
    alternarTeimosinha: () => set((s) => ({ teimosinha: !s.teimosinha })),
  }));
}

export type MontarStore = ReturnType<typeof criarMontarStore>;

// Um store por loteria, fora da árvore React: sobrevive à troca de abas (que desmonta o Montar).
const stores = new Map<LoteriaId, MontarStore>();

export function obterMontarStore(loteria: LoteriaId): MontarStore {
  let s = stores.get(loteria);
  if (!s) {
    s = criarMontarStore(loteria);
    stores.set(loteria, s);
  }
  return s;
}

export function limparMontarStores(): void {
  stores.clear();
}
