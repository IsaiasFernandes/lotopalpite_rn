import type { Concurso } from '../model/concurso';
import type { JogoSalvo } from '../model/jogo-salvo';
import type { LoteriaId } from '../model/loteria';

export type ResultadoSync =
  | { readonly tipo: 'OK'; readonly novos: number }
  | { readonly tipo: 'FALHOU'; readonly motivo: unknown };

export interface ConcursoRepository {
  /** Newest to oldest. limite = null or omitted returns all rows. */
  observarConcursos(loteria: LoteriaId, limite?: number | null): Promise<Concurso[]>;
  observarUltimo(loteria: LoteriaId): Promise<Concurso | null>;
  /** Fetches missing draws from CaixaApi and upserts into SQLite. */
  sincronizar(loteria: LoteriaId): Promise<ResultadoSync>;
}

export interface JogoRepository {
  /** Ordered by criadoEmEpochMs DESC. loteria = null or omitted returns all lotteries. */
  observarJogos(loteria?: LoteriaId | null): Promise<JogoSalvo[]>;
  /** Inserts or replaces by id; returns row id. */
  salvar(jogo: JogoSalvo): Promise<number>;
  remover(id: number): Promise<void>;
}
