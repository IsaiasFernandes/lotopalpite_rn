import {
  LOTERIAS,
  criarConcurso,
  dezenaValida,
  type Concurso,
  type LoteriaId,
  type Premiacao,
  type ProximoConcurso,
} from '@/core/domain';

import type { ConcursoDto } from './schemas';

const DATA_BR_REGEX = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const INTEIRO_REGEX = /^-?\d+$/;

/**
 * Converte data brasileira "dd/MM/yyyy" para ISO-8601 "YYYY-MM-DD".
 * Retorna null se ausente, fora do formato ou data inexistente no calendário.
 */
export function parseDataBrParaIso(valor: string | null | undefined): string | null {
  if (!valor) return null;
  const match = DATA_BR_REGEX.exec(valor.trim());
  if (!match) return null;

  const [, diaStr, mesStr, anoStr] = match;
  const dia = Number.parseInt(diaStr, 10);
  const mes = Number.parseInt(mesStr, 10);
  const ano = Number.parseInt(anoStr, 10);

  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;

  const data = new Date(Date.UTC(ano, mes - 1, dia));
  if (
    data.getUTCFullYear() !== ano ||
    data.getUTCMonth() !== mes - 1 ||
    data.getUTCDate() !== dia
  ) {
    return null;
  }

  return `${anoStr}-${mesStr}-${diaStr}`;
}

/**
 * Mapeia o DTO da API da Caixa para o modelo de domínio `Concurso`.
 * Retorna `null` se campos obrigatórios (`numero`, `dataApuracao`, `listaDezenas`)
 * estiverem ausentes ou inválidos para a loteria.
 */
export function dtoParaConcurso(dto: ConcursoDto, loteria: LoteriaId): Concurso | null {
  if (dto.numero == null || !Number.isInteger(dto.numero)) {
    return null;
  }

  const dataIso = parseDataBrParaIso(dto.dataApuracao);
  if (dataIso == null) {
    return null;
  }

  if (!dto.listaDezenas) {
    return null;
  }

  const cfg = LOTERIAS[loteria];
  const dezenas: number[] = [];
  for (const raw of dto.listaDezenas) {
    const trimmed = raw.trim();
    if (!INTEIRO_REGEX.test(trimmed)) {
      continue;
    }
    dezenas.push(Number.parseInt(trimmed, 10));
  }

  if (dezenas.length !== cfg.dezenasSorteadas) {
    return null;
  }

  for (const dezena of dezenas) {
    if (!dezenaValida(loteria, dezena)) {
      return null;
    }
  }

  dezenas.sort((a, b) => a - b);

  const premiacoes: Premiacao[] = [];
  for (const item of dto.listaRateioPremio ?? []) {
    if (item.faixa == null || !Number.isFinite(item.faixa)) {
      continue;
    }
    const valorPremio =
      item.valorPremio != null && Number.isFinite(item.valorPremio) ? item.valorPremio : 0;
    const ganhadores =
      item.numeroDeGanhadores != null && Number.isFinite(item.numeroDeGanhadores)
        ? Math.trunc(item.numeroDeGanhadores)
        : 0;

    premiacoes.push({
      faixa: Math.trunc(item.faixa),
      descricao: item.descricaoFaixa ?? '',
      ganhadores,
      valorEmCentavos: Math.round(valorPremio * 100),
    });
  }

  let proximo: ProximoConcurso | null = null;
  if (dto.numeroConcursoProximo != null && Number.isInteger(dto.numeroConcursoProximo)) {
    const estimativa =
      dto.valorEstimadoProximoConcurso != null && Number.isFinite(dto.valorEstimadoProximoConcurso)
        ? Math.round(dto.valorEstimadoProximoConcurso * 100)
        : null;
    proximo = {
      numero: dto.numeroConcursoProximo,
      data: parseDataBrParaIso(dto.dataProximoConcurso),
      estimativaEmCentavos: estimativa,
    };
  }

  return criarConcurso({
    loteria,
    numero: dto.numero,
    data: dataIso,
    dezenas,
    acumulou: dto.acumulado ?? false,
    premiacoes,
    proximo,
  });
}
