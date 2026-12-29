import { z } from 'zod';

function parseNumeroTolerante(val: unknown): number | null {
  if (val == null) return null;
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed === '') return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function parseStringTolerante(val: unknown): string | null {
  return typeof val === 'string' ? val : null;
}

function parseBooleanTolerante(val: unknown): boolean | null {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    const normalized = val.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }
  return null;
}

function parseListaDezenasTolerante(val: unknown): string[] | null {
  if (!Array.isArray(val)) return null;
  const dezenas: string[] = [];
  for (const item of val) {
    if (typeof item === 'string') {
      dezenas.push(item);
    } else if (typeof item === 'number' && Number.isFinite(item)) {
      dezenas.push(String(item));
    }
  }
  return dezenas;
}

function parseObjetoTolerante(val: unknown): Record<string, unknown> {
  if (val != null && typeof val === 'object' && !Array.isArray(val)) {
    return val as Record<string, unknown>;
  }
  return {};
}

const numeroTolerante = z.preprocess(parseNumeroTolerante, z.number().nullable()).optional();
const stringTolerante = z.preprocess(parseStringTolerante, z.string().nullable()).optional();
const booleanTolerante = z.preprocess(parseBooleanTolerante, z.boolean().nullable()).optional();

const RateioDtoObjectSchema = z.object({
  faixa: numeroTolerante,
  descricaoFaixa: stringTolerante,
  numeroDeGanhadores: numeroTolerante,
  valorPremio: numeroTolerante,
});

export const RateioDtoSchema = z.preprocess(parseObjetoTolerante, RateioDtoObjectSchema);

const ConcursoDtoObjectSchema = z.object({
  numero: numeroTolerante,
  dataApuracao: stringTolerante,
  listaDezenas: z
    .preprocess(parseListaDezenasTolerante, z.array(z.string()).nullable())
    .optional(),
  acumulado: booleanTolerante,
  listaRateioPremio: z
    .preprocess(
      (val) => (Array.isArray(val) ? val : null),
      z.array(RateioDtoSchema).nullable(),
    )
    .optional(),
  numeroConcursoProximo: numeroTolerante,
  dataProximoConcurso: stringTolerante,
  valorEstimadoProximoConcurso: numeroTolerante,
});

export const ConcursoDtoSchema = z.preprocess(parseObjetoTolerante, ConcursoDtoObjectSchema);

export type RateioDto = z.infer<typeof RateioDtoSchema>;
export type ConcursoDto = z.infer<typeof ConcursoDtoSchema>;
