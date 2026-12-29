import {
  dezenaValida,
  resolverLoteria,
  type LoteriaId,
  type LoteriaRef,
} from '../model/loteria';
import { binomialGrande, combinacoes } from './combinatoria';

export const MAX_SUBCONJUNTOS = 200_000;
export const MAX_TRABALHO_POR_PASSO = 3_000_000;

export interface Garantia {
  readonly acertos: number;
}

export function condicaoDaGarantia(
  garantia: Garantia,
  loteria: LoteriaRef,
  escolhidas: number,
): string {
  const cfg = resolverLoteria(loteria);
  return (
    `Garante pelo menos uma aposta com ${garantia.acertos} acertos se ${garantia.acertos} das ${cfg.dezenasSorteadas} ` +
    `dezenas sorteadas estiverem entre as suas ${escolhidas}. Se menos estiverem, o fechamento pode ` +
    `não pagar nada. Ele não aumenta a chance de acertar.`
  );
}

export interface TabelaDeFechamentos {
  /** Returns 0-based index bets covering garantia for n chosen numbers, or null if absent. */
  buscar(loteria: LoteriaId, quantidadeDeDezenas: number, garantia: Garantia): number[][] | null;
}

export const TABELA_DE_FECHAMENTOS_VAZIA: TabelaDeFechamentos = Object.freeze({
  buscar: () => null,
});

export type OrigemFechamento = 'TABELA' | 'CALCULADO';

export type ResultadoFechamento =
  | {
      readonly tipo: 'PRONTO';
      readonly apostas: number[][];
      readonly garantia: Garantia;
      readonly origem: OrigemFechamento;
    }
  | {
      readonly tipo: 'INDISPONIVEL';
      readonly motivo: string;
    };

export const Verificador = Object.freeze({
  cobre(
    apostas: readonly (readonly number[])[],
    escolhidas: readonly number[],
    k: number,
  ): boolean {
    const conjuntos = apostas.map((a) => new Set(a));
    const ordenadas = [...escolhidas].sort((a, b) => a - b);
    for (const sub of combinacoes(ordenadas, k)) {
      const coberto = conjuntos.some((s) => sub.every((d) => s.has(d)));
      if (!coberto) return false;
    }
    return true;
  },
});

function mascara(posicoes: readonly number[]): number {
  let m = 0;
  for (const p of posicoes) {
    m |= 1 << p;
  }
  return m;
}

export const Guloso = Object.freeze({
  cobrir(n: number, tamanhoAposta: number, k: number): number[][] {
    const indices: number[] = [];
    for (let i = 0; i < n; i++) {
      indices.push(i);
    }

    const idDoSub = new Map<number, number>();
    let proximoId = 0;
    for (const sub of combinacoes(indices, k)) {
      idDoSub.set(mascara(sub), proximoId++);
    }

    const coberto = new Uint8Array(idDoSub.size);
    let faltam = idDoSub.size;

    const candidatos: { aposta: number[]; subs: Int32Array }[] = [];
    for (const aposta of combinacoes(indices, tamanhoAposta)) {
      const ids: number[] = [];
      for (const sub of combinacoes(aposta, k)) {
        const id = idDoSub.get(mascara(sub));
        if (id !== undefined) {
          ids.push(id);
        }
      }
      candidatos.push({ aposta, subs: Int32Array.from(ids) });
    }

    const escolhidas: number[][] = [];
    while (faltam > 0) {
      let melhor = -1;
      let ganhoMelhor = 0;
      for (let idx = 0; idx < candidatos.length; idx++) {
        const subs = candidatos[idx].subs;
        let ganho = 0;
        for (let j = 0; j < subs.length; j++) {
          if (coberto[subs[j]] === 0) ganho++;
        }
        if (ganho > ganhoMelhor) {
          ganhoMelhor = ganho;
          melhor = idx;
        }
      }
      if (melhor < 0) break;
      const selecionado = candidatos[melhor];
      for (let j = 0; j < selecionado.subs.length; j++) {
        const s = selecionado.subs[j];
        if (coberto[s] === 0) {
          coberto[s] = 1;
          faltam--;
        }
      }
      escolhidas.push(selecionado.aposta);
    }

    return escolhidas;
  },
});

export class Fechador {
  constructor(private readonly tabela: TabelaDeFechamentos = TABELA_DE_FECHAMENTOS_VAZIA) {}

  fechar(
    loteria: LoteriaRef,
    dezenas: readonly number[],
    garantia: Garantia,
  ): ResultadoFechamento {
    const cfg = resolverLoteria(loteria);
    const escolhidas = [...dezenas].sort((a, b) => a - b);
    const n = escolhidas.length;
    const t = cfg.minimoMarcadas;

    if (new Set(escolhidas).size !== n) {
      throw new Error('Dezenas repetidas');
    }
    for (const d of escolhidas) {
      if (!dezenaValida(cfg, d)) {
        throw new Error('Dezena fora do volante');
      }
    }

    if (n <= t) {
      return {
        tipo: 'INDISPONIVEL',
        motivo: `Marque mais de ${t} dezenas para montar um fechamento.`,
      };
    }

    if (garantia.acertos < 1 || garantia.acertos > Math.min(t, cfg.dezenasSorteadas)) {
      return {
        tipo: 'INDISPONIVEL',
        motivo: `Essa garantia não existe na ${cfg.nome}.`,
      };
    }

    const posicoes = this.tabela.buscar(cfg.id, n, garantia);
    if (posicoes !== null) {
      const indicesValidos = posicoes.every((aposta) =>
        aposta.every((idx) => Number.isInteger(idx) && idx >= 0 && idx < n),
      );
      if (indicesValidos) {
        const apostas = posicoes.map((aposta) => aposta.map((idx) => escolhidas[idx]));
        if (Verificador.cobre(apostas, escolhidas, garantia.acertos)) {
          return {
            tipo: 'PRONTO',
            apostas,
            garantia,
            origem: 'TABELA',
          };
        }
      }
    }

    if (n > 31) {
      return {
        tipo: 'INDISPONIVEL',
        motivo:
          'Esse fechamento é grande demais para calcular no celular. Precisa da tabela pronta.',
      };
    }

    const subconjuntos = binomialGrande(n, garantia.acertos);
    const trabalhoPorPasso = binomialGrande(n, t) * binomialGrande(t, garantia.acertos);
    if (
      subconjuntos > BigInt(MAX_SUBCONJUNTOS) ||
      trabalhoPorPasso > BigInt(MAX_TRABALHO_POR_PASSO)
    ) {
      return {
        tipo: 'INDISPONIVEL',
        motivo:
          'Esse fechamento é grande demais para calcular no celular. Precisa da tabela pronta.',
      };
    }

    const porPosicao = Guloso.cobrir(n, t, garantia.acertos);
    const apostas = porPosicao.map((aposta) => aposta.map((idx) => escolhidas[idx]));
    return {
      tipo: 'PRONTO',
      apostas,
      garantia,
      origem: 'CALCULADO',
    };
  }
}
