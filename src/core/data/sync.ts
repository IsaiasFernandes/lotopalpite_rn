import * as BackgroundTask from 'expo-background-task';
import Storage from 'expo-sqlite/kv-store';
import * as TaskManager from 'expo-task-manager';
import { create } from 'zustand';

import { migrarBanco } from '@/core/database';
import {
  LOTERIA_IDS,
  type ConcursoRepository,
  type LoteriaId,
  type ResultadoSync,
} from '@/core/domain';

import { getConcursoRepository } from './container';

export const BACKGROUND_SYNC_TASK = 'lotopalpite-sync-periodico';
export const INTERVALO_SYNC_MINUTOS = 12 * 60;
const ULTIMA_SYNC_STORAGE_KEY = 'lotopalpite:ultima_sync_epoch_ms';

interface SyncStatusState {
  ativos: number;
  ultimaSyncEpochMs: number | null;
  iniciar: () => void;
  finalizar: (teveSucesso: boolean, agoraEpochMs?: number) => void;
  definirUltimaSync: (epochMs: number | null) => void;
  resetar: () => void;
}

export const useSyncStatusStore = create<SyncStatusState>((set) => ({
  ativos: 0,
  ultimaSyncEpochMs: null,
  iniciar: () => set((state) => ({ ativos: state.ativos + 1 })),
  finalizar: (teveSucesso, agoraEpochMs) =>
    set((state) => ({
      ativos: Math.max(0, state.ativos - 1),
      ultimaSyncEpochMs: teveSucesso ? (agoraEpochMs ?? Date.now()) : state.ultimaSyncEpochMs,
    })),
  definirUltimaSync: (epochMs) => set({ ultimaSyncEpochMs: epochMs }),
  resetar: () => set({ ativos: 0, ultimaSyncEpochMs: null }),
}));

export async function carregarUltimaSyncPersistida(): Promise<void> {
  try {
    const salvo = await Storage.getItem(ULTIMA_SYNC_STORAGE_KEY);
    if (salvo != null) {
      const parsed = Number.parseInt(salvo, 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        useSyncStatusStore.getState().definirUltimaSync(parsed);
      }
    }
  } catch {
    // Storage indisponível no ambiente atual; mantém apenas em memória.
  }
}

async function persistirUltimaSync(epochMs: number): Promise<void> {
  try {
    await Storage.setItem(ULTIMA_SYNC_STORAGE_KEY, String(epochMs));
  } catch {
    // Ignora falha de persistência auxiliar.
  }
}

const syncEmAndamento = new Map<LoteriaId, Promise<ResultadoSync>>();

function sincronizarLoteriaEmAndamento(
  loteria: LoteriaId,
  repositorio: ConcursoRepository,
): Promise<ResultadoSync> {
  const emAndamento = syncEmAndamento.get(loteria);
  if (emAndamento) {
    return emAndamento;
  }

  const executando = (async (): Promise<ResultadoSync> => {
    try {
      return await repositorio.sincronizar(loteria);
    } catch (error) {
      return { tipo: 'FALHOU', motivo: error };
    }
  })();

  const promessa: Promise<ResultadoSync> = executando.finally(() => {
    if (syncEmAndamento.get(loteria) === promessa) {
      syncEmAndamento.delete(loteria);
    }
  });

  syncEmAndamento.set(loteria, promessa);
  return promessa;
}

export async function sincronizarLoterias(
  loterias: readonly LoteriaId[] = LOTERIA_IDS,
  repositorio: ConcursoRepository = getConcursoRepository(),
): Promise<ResultadoSync[]> {
  const store = useSyncStatusStore.getState();
  store.iniciar();

  const resultados: ResultadoSync[] = [];
  let teveSucesso = false;

  try {
    for (const loteria of loterias) {
      const res = await sincronizarLoteriaEmAndamento(loteria, repositorio);
      resultados.push(res);
      if (res.tipo === 'OK') {
        teveSucesso = true;
      }
    }
  } finally {
    const agora = teveSucesso ? Date.now() : undefined;
    useSyncStatusStore.getState().finalizar(teveSucesso, agora);
    if (agora != null) {
      void persistirUltimaSync(agora);
    }
  }

  return resultados;
}

export async function registrarTarefaDeBackground(): Promise<boolean> {
  try {
    const disponivel = await TaskManager.isAvailableAsync();
    if (!disponivel) return false;

    const status = await BackgroundTask.getStatusAsync();
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) {
      return false;
    }

    const jaRegistrada = await TaskManager.isTaskRegisteredAsync(BACKGROUND_SYNC_TASK);
    if (jaRegistrada) {
      return true;
    }

    await BackgroundTask.registerTaskAsync(BACKGROUND_SYNC_TASK, {
      minimumInterval: INTERVALO_SYNC_MINUTOS,
    });
    return true;
  } catch {
    return false;
  }
}

function definirTarefaDeBackground(): void {
  try {
    if (typeof TaskManager.defineTask !== 'function') return;
    if (typeof TaskManager.isTaskDefined === 'function' && TaskManager.isTaskDefined(BACKGROUND_SYNC_TASK)) {
      return;
    }

    TaskManager.defineTask(BACKGROUND_SYNC_TASK, async () => {
      try {
        await migrarBanco();
        const resultados = await sincronizarLoterias(LOTERIA_IDS);
        const tudoOk = resultados.every((r) => r.tipo === 'OK');
        return tudoOk
          ? BackgroundTask.BackgroundTaskResult.Success
          : BackgroundTask.BackgroundTaskResult.Failed;
      } catch {
        return BackgroundTask.BackgroundTaskResult.Failed;
      }
    });
  } catch {
    // Em ambientes sem suporte a TaskManager (ex.: web/testes), ignora registro global.
  }
}

// Registra o executor da tarefa no escopo global do módulo (exigido pelo expo-task-manager).
// Este módulo precisa permanecer importado a partir do barrel '@/core/data' no startup do app
// para que a tarefa esteja definida antes de qualquer execução em background.
definirTarefaDeBackground();
