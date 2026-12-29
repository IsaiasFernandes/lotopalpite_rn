import type {
  ConcursoRow,
  JogoSalvoRow,
  NovaConcursoRow,
  NovoJogoSalvoRow,
} from '@/core/database';
import {
  LOTERIAS,
  criarConcurso,
  doSlug,
  type Concurso,
  type JogoSalvo,
  type OrigemDoJogo,
  type Premiacao,
  type ProximoConcurso,
} from '@/core/domain';

interface PremiacaoSerializada {
  faixa: number;
  descricao: string;
  ganhadores: number;
  centavos: number;
}

const ORIGENS_VALIDAS = new Set<OrigemDoJogo>([
  'GERADOR',
  'FECHAMENTO',
  'DESDOBRAMENTO',
  'MANUAL',
]);

function parseDezenasCsv(csv: string): number[] {
  if (!csv.trim()) return [];
  return csv
    .split(',')
    .map((parte) => parte.trim())
    .filter((parte) => parte.length > 0)
    .map((parte) => Number.parseInt(parte, 10))
    .filter((n) => Number.isInteger(n));
}

function parsePremiacoesJson(raw: string): Premiacao[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const resultado: Premiacao[] = [];
    for (const item of parsed) {
      if (typeof item !== 'object' || item === null) continue;
      const obj = item as Partial<PremiacaoSerializada>;
      if (typeof obj.faixa !== 'number' || !Number.isFinite(obj.faixa)) continue;
      resultado.push({
        faixa: Math.trunc(obj.faixa),
        descricao: typeof obj.descricao === 'string' ? obj.descricao : '',
        ganhadores:
          typeof obj.ganhadores === 'number' && Number.isFinite(obj.ganhadores)
            ? Math.trunc(obj.ganhadores)
            : 0,
        valorEmCentavos:
          typeof obj.centavos === 'number' && Number.isFinite(obj.centavos)
            ? Math.round(obj.centavos)
            : 0,
      });
    }
    return resultado;
  } catch {
    return [];
  }
}

export function concursoParaRow(concurso: Concurso): NovaConcursoRow {
  const premiacoesSerializadas: PremiacaoSerializada[] = concurso.premiacoes.map((p) => ({
    faixa: p.faixa,
    descricao: p.descricao,
    ganhadores: p.ganhadores,
    centavos: p.valorEmCentavos,
  }));

  return {
    loteria: LOTERIAS[concurso.loteria].slugApi,
    numero: concurso.numero,
    data: concurso.data,
    dezenas: [...concurso.dezenas].sort((a, b) => a - b).join(','),
    acumulou: concurso.acumulou ? 1 : 0,
    premiacoesJson: JSON.stringify(premiacoesSerializadas),
    proximoNumero: concurso.proximo?.numero ?? null,
    proximaData: concurso.proximo?.data ?? null,
    proximaEstimativaCentavos: concurso.proximo?.estimativaEmCentavos ?? null,
  };
}

export function rowParaConcurso(row: ConcursoRow): Concurso {
  const cfg = doSlug(row.loteria);
  if (!cfg) {
    throw new Error(`Slug de loteria desconhecido no banco: "${row.loteria}"`);
  }

  const proximo: ProximoConcurso | null =
    row.proximoNumero != null
      ? {
          numero: row.proximoNumero,
          data: row.proximaData ?? null,
          estimativaEmCentavos: row.proximaEstimativaCentavos ?? null,
        }
      : null;

  return criarConcurso({
    loteria: cfg.id,
    numero: row.numero,
    data: row.data,
    dezenas: parseDezenasCsv(row.dezenas).sort((a, b) => a - b),
    acumulou: row.acumulou !== 0,
    premiacoes: parsePremiacoesJson(row.premiacoesJson),
    proximo,
  });
}

export function jogoParaRow(jogo: JogoSalvo): NovoJogoSalvoRow {
  const base: NovoJogoSalvoRow = {
    loteria: LOTERIAS[jogo.loteria].slugApi,
    titulo: jogo.titulo,
    origem: jogo.origem,
    dezenas: jogo.dezenas.join(','),
    apostas: jogo.apostas.map((aposta) => aposta.join(',')).join(';'),
    primeiroConcurso: jogo.primeiroConcurso,
    quantidadeDeConcursos: jogo.quantidadeDeConcursos,
    criadoEmEpochMs: jogo.criadoEmEpochMs,
  };

  if (jogo.id > 0) {
    return { ...base, id: jogo.id };
  }
  return base;
}

export function rowParaJogo(row: JogoSalvoRow): JogoSalvo {
  const cfg = doSlug(row.loteria);
  if (!cfg) {
    throw new Error(`Slug de loteria desconhecido no banco: "${row.loteria}"`);
  }

  const origem: OrigemDoJogo = ORIGENS_VALIDAS.has(row.origem as OrigemDoJogo)
    ? (row.origem as OrigemDoJogo)
    : 'MANUAL';

  const apostas = row.apostas.trim()
    ? row.apostas
        .split(';')
        .map((parte) => parseDezenasCsv(parte))
        .filter((aposta) => aposta.length > 0)
    : [];

  return {
    id: row.id,
    loteria: cfg.id,
    titulo: row.titulo,
    origem,
    dezenas: parseDezenasCsv(row.dezenas),
    apostas,
    primeiroConcurso: row.primeiroConcurso,
    quantidadeDeConcursos: row.quantidadeDeConcursos,
    criadoEmEpochMs: row.criadoEmEpochMs,
  };
}
