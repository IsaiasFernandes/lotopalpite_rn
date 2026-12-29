import { desc, eq, sql } from 'drizzle-orm';

import type { LoteriaSlug } from '@/core/domain';

import type { AppDatabase } from './client';
import {
  concursoTable,
  jogoSalvoTable,
  type ConcursoRow,
  type JogoSalvoRow,
  type NovaConcursoRow,
  type NovoJogoSalvoRow,
} from './schema';

export interface ConcursoDao {
  listar(loteriaSlug: LoteriaSlug, limite?: number | null): Promise<ConcursoRow[]>;
  ultimo(loteriaSlug: LoteriaSlug): Promise<ConcursoRow | null>;
  maiorNumero(loteriaSlug: LoteriaSlug): Promise<number | null>;
  salvarEmLote(concursos: readonly NovaConcursoRow[]): Promise<void>;
  estaVazio(): Promise<boolean>;
}

export interface JogoSalvoDao {
  listar(loteriaSlug?: LoteriaSlug | null): Promise<JogoSalvoRow[]>;
  salvar(jogo: NovoJogoSalvoRow): Promise<number>;
  remover(id: number): Promise<void>;
}

export class DrizzleConcursoDao implements ConcursoDao {
  constructor(private readonly db: AppDatabase) {}

  async listar(loteriaSlug: LoteriaSlug, limite?: number | null): Promise<ConcursoRow[]> {
    const query = this.db
      .select()
      .from(concursoTable)
      .where(eq(concursoTable.loteria, loteriaSlug))
      .orderBy(desc(concursoTable.numero));

    if (limite != null) {
      return query.limit(limite).all();
    }
    return query.all();
  }

  async ultimo(loteriaSlug: LoteriaSlug): Promise<ConcursoRow | null> {
    const row = this.db
      .select()
      .from(concursoTable)
      .where(eq(concursoTable.loteria, loteriaSlug))
      .orderBy(desc(concursoTable.numero))
      .limit(1)
      .get();
    return row ?? null;
  }

  async maiorNumero(loteriaSlug: LoteriaSlug): Promise<number | null> {
    const row = this.db
      .select({ maxNumero: sql<number | null>`MAX(${concursoTable.numero})` })
      .from(concursoTable)
      .where(eq(concursoTable.loteria, loteriaSlug))
      .get();
    return row?.maxNumero != null ? Number(row.maxNumero) : null;
  }

  async salvarEmLote(concursos: readonly NovaConcursoRow[]): Promise<void> {
    if (concursos.length === 0) return;

    this.db
      .insert(concursoTable)
      .values([...concursos])
      .onConflictDoUpdate({
        target: [concursoTable.loteria, concursoTable.numero],
        set: {
          data: sql`excluded.data`,
          dezenas: sql`excluded.dezenas`,
          acumulou: sql`excluded.acumulou`,
          premiacoesJson: sql`excluded.premiacoesJson`,
          proximoNumero: sql`excluded.proximoNumero`,
          proximaData: sql`excluded.proximaData`,
          proximaEstimativaCentavos: sql`excluded.proximaEstimativaCentavos`,
        },
      })
      .run();
  }

  async estaVazio(): Promise<boolean> {
    const row = this.db
      .select({ numero: concursoTable.numero })
      .from(concursoTable)
      .limit(1)
      .get();
    return row == null;
  }
}

export class DrizzleJogoSalvoDao implements JogoSalvoDao {
  constructor(private readonly db: AppDatabase) {}

  async listar(loteriaSlug?: LoteriaSlug | null): Promise<JogoSalvoRow[]> {
    const base = this.db.select().from(jogoSalvoTable);
    if (loteriaSlug != null) {
      return base
        .where(eq(jogoSalvoTable.loteria, loteriaSlug))
        .orderBy(desc(jogoSalvoTable.criadoEmEpochMs))
        .all();
    }
    return base.orderBy(desc(jogoSalvoTable.criadoEmEpochMs)).all();
  }

  async salvar(jogo: NovoJogoSalvoRow): Promise<number> {
    const campos = {
      loteria: jogo.loteria,
      titulo: jogo.titulo,
      origem: jogo.origem,
      dezenas: jogo.dezenas,
      apostas: jogo.apostas,
      primeiroConcurso: jogo.primeiroConcurso,
      quantidadeDeConcursos: jogo.quantidadeDeConcursos,
      criadoEmEpochMs: jogo.criadoEmEpochMs,
    };

    if (jogo.id != null && jogo.id > 0) {
      this.db
        .insert(jogoSalvoTable)
        .values({ id: jogo.id, ...campos })
        .onConflictDoUpdate({
          target: jogoSalvoTable.id,
          set: campos,
        })
        .run();
      return jogo.id;
    }

    const result = this.db.insert(jogoSalvoTable).values(campos).run();
    return Number(result.lastInsertRowId);
  }

  async remover(id: number): Promise<void> {
    this.db.delete(jogoSalvoTable).where(eq(jogoSalvoTable.id, id)).run();
  }
}
