import {
  DrizzleConcursoDao,
  DrizzleJogoSalvoDao,
  getDb,
  type ConcursoDao,
  type JogoSalvoDao,
} from '@/core/database';
import type { ConcursoRepository, JogoRepository } from '@/core/domain';
import { CaixaApiClient, type CaixaApi } from '@/core/network';

import { ConcursoRepositoryImpl, JogoRepositoryImpl } from './repositories';

let concursoDaoInstance: ConcursoDao | null = null;
let jogoSalvoDaoInstance: JogoSalvoDao | null = null;
let caixaApiInstance: CaixaApi | null = null;
let concursoRepoInstance: ConcursoRepository | null = null;
let jogoRepoInstance: JogoRepository | null = null;

export function getConcursoDao(): ConcursoDao {
  if (!concursoDaoInstance) {
    concursoDaoInstance = new DrizzleConcursoDao(getDb());
  }
  return concursoDaoInstance;
}

export function getJogoSalvoDao(): JogoSalvoDao {
  if (!jogoSalvoDaoInstance) {
    jogoSalvoDaoInstance = new DrizzleJogoSalvoDao(getDb());
  }
  return jogoSalvoDaoInstance;
}

export function getCaixaApi(): CaixaApi {
  if (!caixaApiInstance) {
    caixaApiInstance = new CaixaApiClient();
  }
  return caixaApiInstance;
}

export function getConcursoRepository(): ConcursoRepository {
  if (!concursoRepoInstance) {
    concursoRepoInstance = new ConcursoRepositoryImpl(getConcursoDao(), getCaixaApi());
  }
  return concursoRepoInstance;
}

export function getJogoRepository(): JogoRepository {
  if (!jogoRepoInstance) {
    jogoRepoInstance = new JogoRepositoryImpl(getJogoSalvoDao());
  }
  return jogoRepoInstance;
}
