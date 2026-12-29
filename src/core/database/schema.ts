import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const concursoTable = sqliteTable(
  'concurso',
  {
    loteria: text('loteria').notNull(),
    numero: integer('numero').notNull(),
    data: text('data').notNull(),
    dezenas: text('dezenas').notNull(),
    acumulou: integer('acumulou').notNull(),
    premiacoesJson: text('premiacoesJson').notNull(),
    proximoNumero: integer('proximoNumero'),
    proximaData: text('proximaData'),
    proximaEstimativaCentavos: integer('proximaEstimativaCentavos'),
  },
  (table) => [
    primaryKey({ columns: [table.loteria, table.numero] }),
    index('index_concurso_loteria').on(table.loteria),
  ],
);

export const jogoSalvoTable = sqliteTable(
  'jogo_salvo',
  {
    id: integer('id').primaryKey({ autoIncrement: true }).notNull(),
    loteria: text('loteria').notNull(),
    titulo: text('titulo').notNull(),
    origem: text('origem').notNull(),
    dezenas: text('dezenas').notNull(),
    apostas: text('apostas').notNull(),
    primeiroConcurso: integer('primeiroConcurso').notNull(),
    quantidadeDeConcursos: integer('quantidadeDeConcursos').notNull(),
    criadoEmEpochMs: integer('criadoEmEpochMs').notNull(),
  },
  (table) => [index('index_jogo_salvo_loteria').on(table.loteria)],
);

export type ConcursoRow = typeof concursoTable.$inferSelect;
export type NovaConcursoRow = typeof concursoTable.$inferInsert;
export type JogoSalvoRow = typeof jogoSalvoTable.$inferSelect;
export type NovoJogoSalvoRow = typeof jogoSalvoTable.$inferInsert;
