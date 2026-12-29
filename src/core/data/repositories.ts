import type { ConcursoDao, JogoSalvoDao, NovaConcursoRow } from '@/core/database';
import {
  LOTERIAS,
  type Concurso,
  type ConcursoRepository,
  type JogoRepository,
  type JogoSalvo,
  type LoteriaId,
  type ResultadoSync,
} from '@/core/domain';
import { dtoParaConcurso, type CaixaApi } from '@/core/network';

import { concursoParaRow, jogoParaRow, rowParaConcurso, rowParaJogo } from './mappers';

export const PRIMEIRO_SYNC = 100;
export const TAMANHO_LOTE_UPSERT = 50;

export class ConcursoRepositoryImpl implements ConcursoRepository {
  constructor(
    private readonly dao: ConcursoDao,
    private readonly api: CaixaApi,
  ) {}

  async observarConcursos(loteria: LoteriaId, limite?: number | null): Promise<Concurso[]> {
    const slug = LOTERIAS[loteria].slugApi;
    const rows = await this.dao.listar(slug, limite);
    return rows.map(rowParaConcurso);
  }

  async observarUltimo(loteria: LoteriaId): Promise<Concurso | null> {
    const slug = LOTERIAS[loteria].slugApi;
    const row = await this.dao.ultimo(slug);
    return row ? rowParaConcurso(row) : null;
  }

  async sincronizar(loteria: LoteriaId, signal?: AbortSignal): Promise<ResultadoSync> {
    const slug = LOTERIAS[loteria].slugApi;
    try {
      const ultimoDto = await this.api.ultimo(slug, signal);
      if (ultimoDto.numero == null || !Number.isInteger(ultimoDto.numero)) {
        throw new Error(`Resposta da API para "${slug}" não contém número de concurso válido.`);
      }

      const numeroUltimo = ultimoDto.numero;
      const temAte = await this.dao.maiorNumero(slug);
      const desde =
        temAte != null ? temAte + 1 : Math.max(1, numeroUltimo - PRIMEIRO_SYNC + 1);

      const novos: NovaConcursoRow[] = [];

      const ultimoConcurso = dtoParaConcurso(ultimoDto, loteria);
      if (ultimoConcurso != null) {
        novos.push(concursoParaRow(ultimoConcurso));
      }

      for (let n = desde; n < numeroUltimo; n++) {
        if (signal?.aborted) {
          throw new DOMException('Sincronização cancelada', 'AbortError');
        }
        const dto = await this.api.concurso(slug, n, signal);
        const concurso = dtoParaConcurso(dto, loteria);
        if (concurso != null) {
          novos.push(concursoParaRow(concurso));
        }
      }

      for (let i = 0; i < novos.length; i += TAMANHO_LOTE_UPSERT) {
        const lote = novos.slice(i, i + TAMANHO_LOTE_UPSERT);
        await this.dao.salvarEmLote(lote);
      }

      return { tipo: 'OK', novos: novos.length };
    } catch (error) {
      if (signal?.aborted) {
        throw error;
      }
      return { tipo: 'FALHOU', motivo: error };
    }
  }
}

export class JogoRepositoryImpl implements JogoRepository {
  constructor(private readonly dao: JogoSalvoDao) {}

  async observarJogos(loteria?: LoteriaId | null): Promise<JogoSalvo[]> {
    const slug = loteria != null ? LOTERIAS[loteria].slugApi : null;
    const rows = await this.dao.listar(slug);
    return rows.map(rowParaJogo);
  }

  async salvar(jogo: JogoSalvo): Promise<number> {
    return this.dao.salvar(jogoParaRow(jogo));
  }

  async remover(id: number): Promise<void> {
    await this.dao.remover(id);
  }
}
