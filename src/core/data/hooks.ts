import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import {
  LOTERIA_IDS,
  type Concurso,
  type JogoSalvo,
  type LoteriaId,
  type ResultadoSync,
} from '@/core/domain';

import { getConcursoRepository, getJogoRepository } from './container';
import { sincronizarLoterias, useSyncStatusStore } from './sync';

export const chavesDeQuery: {
  concursos(l: LoteriaId): unknown[];
  ultimo(l: LoteriaId): unknown[];
  jogos(l?: LoteriaId | null): unknown[];
} = {
  concursos(l: LoteriaId): unknown[] {
    return ['concursos', l];
  },
  ultimo(l: LoteriaId): unknown[] {
    return ['concursos', l, 'ultimo'];
  },
  jogos(l?: LoteriaId | null): unknown[] {
    return l != null ? ['jogos', l] : ['jogos'];
  },
};

export function useConcursos(
  loteria: LoteriaId,
  limite?: number | null,
): UseQueryResult<Concurso[]> {
  return useQuery<Concurso[]>({
    queryKey: [...chavesDeQuery.concursos(loteria), limite ?? 'todos'],
    queryFn: () => getConcursoRepository().observarConcursos(loteria, limite),
  });
}

export function useUltimoConcurso(loteria: LoteriaId): UseQueryResult<Concurso | null> {
  return useQuery<Concurso | null>({
    queryKey: chavesDeQuery.ultimo(loteria),
    queryFn: () => getConcursoRepository().observarUltimo(loteria),
  });
}

export function useJogosSalvos(loteria?: LoteriaId | null): UseQueryResult<JogoSalvo[]> {
  return useQuery<JogoSalvo[]>({
    queryKey: chavesDeQuery.jogos(loteria),
    queryFn: () => getJogoRepository().observarJogos(loteria),
  });
}

export function useSalvarJogo(): UseMutationResult<number, Error, JogoSalvo> {
  const queryClient = useQueryClient();
  return useMutation<number, Error, JogoSalvo>({
    mutationFn: (jogo) => getJogoRepository().salvar(jogo),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: chavesDeQuery.jogos() });
    },
  });
}

export function useRemoverJogo(): UseMutationResult<void, Error, number> {
  const queryClient = useQueryClient();
  return useMutation<void, Error, number>({
    mutationFn: (id) => getJogoRepository().remover(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: chavesDeQuery.jogos() });
    },
  });
}

export function useSincronizar(): UseMutationResult<ResultadoSync[], Error, LoteriaId | undefined> {
  const queryClient = useQueryClient();
  return useMutation<ResultadoSync[], Error, LoteriaId | undefined>({
    mutationFn: async (loteria) => {
      const alvo = loteria !== undefined ? [loteria] : LOTERIA_IDS;
      const resultados = await sincronizarLoterias(alvo);
      if (resultados.length > 0 && resultados.every((r) => r.tipo === 'FALHOU')) {
        throw new Error('Não foi possível atualizar os resultados');
      }
      return resultados;
    },
    onSuccess: async (_resultados, loteria) => {
      const alvo = loteria !== undefined ? [loteria] : LOTERIA_IDS;
      await Promise.all(
        alvo.flatMap((l) => [
          queryClient.invalidateQueries({ queryKey: chavesDeQuery.concursos(l) }),
          queryClient.invalidateQueries({ queryKey: chavesDeQuery.ultimo(l) }),
        ]),
      );
    },
  });
}

export function useStatusSync(): { sincronizando: boolean; ultimaSyncEpochMs: number | null } {
  const sincronizando = useSyncStatusStore((state) => state.ativos > 0);
  const ultimaSyncEpochMs = useSyncStatusStore((state) => state.ultimaSyncEpochMs);
  return { sincronizando, ultimaSyncEpochMs };
}
