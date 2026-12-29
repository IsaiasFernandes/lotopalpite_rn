import { z } from 'zod';

export const RateioDtoSchema = z.object({
  faixa: z.number().nullish(),
  descricaoFaixa: z.string().nullish(),
  numeroDeGanhadores: z.number().nullish(),
  valorPremio: z.number().nullish(),
});

export const ConcursoDtoSchema = z.object({
  numero: z.number().nullish(),
  dataApuracao: z.string().nullish(),
  listaDezenas: z.array(z.string()).nullish(),
  acumulado: z.boolean().nullish(),
  listaRateioPremio: z.array(RateioDtoSchema).nullish(),
  numeroConcursoProximo: z.number().nullish(),
  dataProximoConcurso: z.string().nullish(),
  valorEstimadoProximoConcurso: z.number().nullish(),
});

export type RateioDto = z.infer<typeof RateioDtoSchema>;
export type ConcursoDto = z.infer<typeof ConcursoDtoSchema>;
