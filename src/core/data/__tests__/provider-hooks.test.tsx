import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook, waitFor } from '@testing-library/react-native';
import * as TaskManager from 'expo-task-manager';
import React from 'react';
import { Text } from 'react-native';

import { chavesDeQuery, DataProvider, useSincronizar } from '@/core/data';
import * as syncModule from '@/core/data/sync';
import { LOTERIA_IDS, type ResultadoSync } from '@/core/domain';

const mockUseMigrations = jest.fn(() => ({ success: true, error: undefined }));
const mockEstaVazio = jest.fn(async () => false);

jest.mock('drizzle-orm/expo-sqlite/migrator', () => ({
  useMigrations: () => mockUseMigrations(),
}));

jest.mock('@/core/database', () => ({
  getDb: jest.fn(() => ({})),
  migrations: { journal: { entries: [] }, migrations: {} },
  migrarBanco: jest.fn(async () => undefined),
  DrizzleConcursoDao: jest.fn(),
  DrizzleJogoSalvoDao: jest.fn(),
}));

jest.mock('@/core/data/container', () => ({
  getConcursoDao: () => ({ estaVazio: mockEstaVazio }),
  getConcursoRepository: jest.fn(),
  getJogoRepository: jest.fn(),
}));

jest.mock('expo-background-task', () => ({
  BackgroundTaskStatus: { Restricted: 1, Available: 2 },
  BackgroundTaskResult: { Success: 1, Failed: 2 },
  getStatusAsync: jest.fn(async () => 2),
  registerTaskAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-task-manager', () => {
  const definedTasks = new Set<string>();
  return {
    isAvailableAsync: jest.fn(async () => true),
    isTaskDefined: jest.fn((name: string) => definedTasks.has(name)),
    isTaskRegisteredAsync: jest.fn(async () => false),
    defineTask: jest.fn((name: string) => {
      definedTasks.add(name);
    }),
    unregisterTaskAsync: jest.fn(async (name: string) => {
      definedTasks.delete(name);
    }),
  };
});

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
  },
}));

function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
}

describe('Definição da tarefa em background via barrel @/core/data', () => {
  it('define a tarefa no TaskManager ao importar @/core/data', async () => {
    expect(TaskManager.isTaskDefined(syncModule.BACKGROUND_SYNC_TASK)).toBe(true);

    await TaskManager.unregisterTaskAsync(syncModule.BACKGROUND_SYNC_TASK);
    expect(TaskManager.isTaskDefined(syncModule.BACKGROUND_SYNC_TASK)).toBe(false);

    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('@/core/data');
    });

    expect(TaskManager.isTaskDefined(syncModule.BACKGROUND_SYNC_TASK)).toBe(true);
  });
});

describe('DataProvider (startup sync)', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.restoreAllMocks();
    mockUseMigrations.mockReturnValue({ success: true, error: undefined });
    mockEstaVazio.mockResolvedValue(false);
    queryClient = createQueryClient();
  });

  afterEach(() => {
    queryClient.clear();
  });

  it('dispara sincronizarLoterias de forma não bloqueante mesmo com banco populado e invalida queries', async () => {
    let resolverSync!: (res: ResultadoSync[]) => void;
    jest.spyOn(syncModule, 'carregarUltimaSyncPersistida').mockResolvedValueOnce(undefined);
    jest.spyOn(syncModule, 'registrarTarefaDeBackground').mockResolvedValueOnce(true);
    const syncSpy = jest.spyOn(syncModule, 'sincronizarLoterias').mockReturnValueOnce(
      new Promise<ResultadoSync[]>((resolve) => {
        resolverSync = resolve;
      }),
    );

    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');

    const { getByText, unmount } = await render(
      <QueryClientProvider client={queryClient}>
        <DataProvider>
          <Text>App pronto</Text>
        </DataProvider>
      </QueryClientProvider>,
    );

    // Renderização dos filhos não é bloqueada pelo sync de startup
    expect(getByText('App pronto')).toBeTruthy();

    await waitFor(() => {
      expect(syncSpy).toHaveBeenCalledTimes(1);
    });
    expect(syncSpy).toHaveBeenCalledWith(LOTERIA_IDS);
    expect(mockEstaVazio).not.toHaveBeenCalled();
    expect(invalidateSpy).not.toHaveBeenCalled();

    await act(async () => {
      resolverSync(LOTERIA_IDS.map(() => ({ tipo: 'OK', novos: 1 })));
    });

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledTimes(LOTERIA_IDS.length * 2);
    });

    for (const loteria of LOTERIA_IDS) {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: chavesDeQuery.concursos(loteria) });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: chavesDeQuery.ultimo(loteria) });
    }

    await unmount();
  });
});

describe('useSincronizar', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.restoreAllMocks();
    queryClient = createQueryClient();
  });

  afterEach(() => {
    queryClient.clear();
  });

  it('lança erro quando todas as loterias retornam FALHOU para expor isError na UI', async () => {
    jest
      .spyOn(syncModule, 'sincronizarLoterias')
      .mockResolvedValueOnce(
        LOTERIA_IDS.map(() => ({ tipo: 'FALHOU', motivo: new Error('offline') })),
      );

    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result, unmount } = await renderHook(() => useSincronizar(), { wrapper });

    await expect(result.current.mutateAsync(undefined)).rejects.toThrow(
      'Não foi possível atualizar os resultados',
    );

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(result.current.error?.message).toBe('Não foi possível atualizar os resultados');
    expect(invalidateSpy).not.toHaveBeenCalled();

    await unmount();
  });

  it('conclui com sucesso e invalida queries quando ao menos uma loteria retorna OK', async () => {
    const resultados: ResultadoSync[] = [
      { tipo: 'OK', novos: 2 },
      { tipo: 'FALHOU', motivo: new Error('timeout') },
      { tipo: 'FALHOU', motivo: new Error('timeout') },
      { tipo: 'FALHOU', motivo: new Error('timeout') },
    ];
    jest.spyOn(syncModule, 'sincronizarLoterias').mockResolvedValueOnce(resultados);

    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result, unmount } = await renderHook(() => useSincronizar(), { wrapper });

    const retorno = await result.current.mutateAsync(undefined);
    expect(retorno).toEqual(resultados);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(result.current.isError).toBe(false);
    expect(invalidateSpy).toHaveBeenCalledTimes(LOTERIA_IDS.length * 2);

    await unmount();
  });
});
