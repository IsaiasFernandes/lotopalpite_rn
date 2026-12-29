export {
  DATABASE_NAME,
  getDb,
  getSqliteClient,
  migrarBanco,
  migrations,
  type AppDatabase,
} from './client';
export {
  DrizzleConcursoDao,
  DrizzleJogoSalvoDao,
  type ConcursoDao,
  type JogoSalvoDao,
} from './dao';
export {
  concursoTable,
  jogoSalvoTable,
  type ConcursoRow,
  type JogoSalvoRow,
  type NovaConcursoRow,
  type NovoJogoSalvoRow,
} from './schema';
