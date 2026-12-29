import * as dataPublicApi from '@/core/data';
import {
  concursoParaRow,
  jogoParaRow,
  rowParaConcurso,
  rowParaJogo,
} from '@/core/data/mappers';
import {
  ConcursoRepositoryImpl,
  JogoRepositoryImpl,
  PRIMEIRO_SYNC,
  TAMANHO_LOTE_UPSERT,
} from '@/core/data/repositories';
import { sincronizarLoterias, useSyncStatusStore } from '@/core/data/sync';
import {
  migrations,
  type ConcursoDao,
  type ConcursoRow,
  type JogoSalvoDao,
  type JogoSalvoRow,
  type NovaConcursoRow,
  type NovoJogoSalvoRow,
} from '@/core/database';
import {
  criarConcurso,
  criarJogoSalvo,
  type LoteriaSlug,
} from '@/core/domain';
import { CaixaApiClient, type CaixaApi, type ConcursoDto, type FetchLike } from '@/core/network';

jest.mock('expo-background-task', () => ({
  BackgroundTaskStatus: { Restricted: 1, Available: 2 },
  BackgroundTaskResult: { Success: 1, Failed: 2 },
  getStatusAsync: jest.fn(async () => 2),
  registerTaskAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-task-manager', () => ({
  isAvailableAsync: jest.fn(async () => false),
  isTaskDefined: jest.fn(() => false),
  isTaskRegisteredAsync: jest.fn(async () => false),
  defineTask: jest.fn(),
}));

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
  },
}));

class FakeConcursoDao implements ConcursoDao {
  private readonly rows = new Map<string, ConcursoRow>();
  readonly lotesSalvos: number[] = [];

  private key(loteria: string, numero: number): string {
    return `${loteria}:${numero}`;
  }

  async listar(loteriaSlug: LoteriaSlug, limite?: number | null): Promise<ConcursoRow[]> {
    const filtrados = [...this.rows.values()]
      .filter((r) => r.loteria === loteriaSlug)
      .sort((a, b) => b.numero - a.numero);
    return limite != null ? filtrados.slice(0, limite) : filtrados;
  }

  async ultimo(loteriaSlug: LoteriaSlug): Promise<ConcursoRow | null> {
    const lista = await this.listar(loteriaSlug, 1);
    return lista[0] ?? null;
  }

  async maiorNumero(loteriaSlug: LoteriaSlug): Promise<number | null> {
    const u = await this.ultimo(loteriaSlug);
    return u ? u.numero : null;
  }

  async salvarEmLote(concursos: readonly NovaConcursoRow[]): Promise<void> {
    this.lotesSalvos.push(concursos.length);
    for (const c of concursos) {
      this.rows.set(this.key(c.loteria, c.numero), {
        loteria: c.loteria,
        numero: c.numero,
        data: c.data,
        dezenas: c.dezenas,
        acumulou: c.acumulou,
        premiacoesJson: c.premiacoesJson,
        proximoNumero: c.proximoNumero ?? null,
        proximaData: c.proximaData ?? null,
        proximaEstimativaCentavos: c.proximaEstimativaCentavos ?? null,
      });
    }
  }

  async estaVazio(): Promise<boolean> {
    return this.rows.size === 0;
  }
}

class FakeJogoSalvoDao implements JogoSalvoDao {
  private nextId = 1;
  private readonly rows = new Map<number, JogoSalvoRow>();

  async listar(loteriaSlug?: LoteriaSlug | null): Promise<JogoSalvoRow[]> {
    return [...this.rows.values()]
      .filter((r) => (loteriaSlug != null ? r.loteria === loteriaSlug : true))
      .sort((a, b) => b.criadoEmEpochMs - a.criadoEmEpochMs);
  }

  async salvar(jogo: NovoJogoSalvoRow): Promise<number> {
    const id = jogo.id != null && jogo.id > 0 ? jogo.id : this.nextId++;
    this.rows.set(id, {
      id,
      loteria: jogo.loteria,
      titulo: jogo.titulo,
      origem: jogo.origem,
      dezenas: jogo.dezenas,
      apostas: jogo.apostas,
      primeiroConcurso: jogo.primeiroConcurso,
      quantidadeDeConcursos: jogo.quantidadeDeConcursos,
      criadoEmEpochMs: jogo.criadoEmEpochMs,
    });
    return id;
  }

  async remover(id: number): Promise<void> {
    this.rows.delete(id);
  }
}

function makeMegaDto(numero: number, extra: Partial<ConcursoDto> = {}): ConcursoDto {
  return {
    numero,
    dataApuracao: '15/12/2026',
    listaDezenas: ['01', '05', '12', '20', '33', '60'],
    acumulado: numero % 2 === 0,
    listaRateioPremio: [
      { faixa: 1, descricaoFaixa: '6 acertos', numeroDeGanhadores: 1, valorPremio: 1000.5 },
    ],
    numeroConcursoProximo: numero + 1,
    dataProximoConcurso: '18/12/2026',
    valorEstimadoProximoConcurso: 5000000,
    ...extra,
  };
}

describe('Mappers DB <-> Domínio', () => {
  it('faz round-trip completo de Concurso preservando centavos, datas e proximo', () => {
    const original = criarConcurso({
      loteria: 'MEGA_SENA',
      numero: 2800,
      data: '2026-12-15',
      dezenas: [1, 5, 12, 20, 33, 60],
      acumulou: true,
      premiacoes: [
        { faixa: 1, descricao: 'Sena', ganhadores: 0, valorEmCentavos: 0 },
        { faixa: 2, descricao: 'Quina', ganhadores: 10, valorEmCentavos: 350025 },
      ],
      proximo: {
        numero: 2801,
        data: '2026-12-18',
        estimativaEmCentavos: 800000000,
      },
    });

    const row = concursoParaRow(original);
    expect(row.loteria).toBe('megasena');
    expect(row.dezenas).toBe('1,5,12,20,33,60');
    expect(row.acumulou).toBe(1);
    expect(JSON.parse(row.premiacoesJson)).toEqual([
      { faixa: 1, descricao: 'Sena', ganhadores: 0, centavos: 0 },
      { faixa: 2, descricao: 'Quina', ganhadores: 10, centavos: 350025 },
    ]);

    const restaurado = rowParaConcurso({
      ...row,
      proximoNumero: row.proximoNumero ?? null,
      proximaData: row.proximaData ?? null,
      proximaEstimativaCentavos: row.proximaEstimativaCentavos ?? null,
    });
    expect(restaurado).toEqual(original);
  });

  it('faz round-trip completo de JogoSalvo com múltiplas apostas', () => {
    const jogo = criarJogoSalvo({
      id: 0,
      loteria: 'QUINA',
      titulo: 'Desdobramento 6 dezenas',
      origem: 'DESDOBRAMENTO',
      dezenas: [1, 2, 3, 4, 5, 6],
      apostas: [
        [1, 2, 3, 4, 5],
        [1, 2, 3, 4, 6],
      ],
      primeiroConcurso: 6500,
      quantidadeDeConcursos: 3,
      criadoEmEpochMs: 1_700_000_000_000,
    });

    const row = jogoParaRow(jogo);
    expect(row.id).toBeUndefined();
    expect(row.loteria).toBe('quina');
    expect(row.apostas).toBe('1,2,3,4,5;1,2,3,4,6');

    const restaurado = rowParaJogo({ ...row, id: 7 });
    expect(restaurado).toEqual({ ...jogo, id: 7 });
  });
});

describe('ConcursoRepositoryImpl', () => {
  it('no primeiro sync busca os últimos 100 concursos e salva em lotes de 50', async () => {
    const dao = new FakeConcursoDao();
    const ultimoNumero = 2500;
    const urlsChamadas: string[] = [];

    const fetchMock = jest.fn<ReturnType<FetchLike>, Parameters<FetchLike>>(async (url) => {
      urlsChamadas.push(url);
      const match = /\/megasena\/(\d+)$/.exec(url);
      const num = match ? Number.parseInt(match[1], 10) : ultimoNumero;
      return {
        ok: true,
        status: 200,
        json: async () => makeMegaDto(num),
      };
    });

    const api = new CaixaApiClient({
      baseUrl: 'https://caixa.test/api/',
      fetchFn: fetchMock,
    });
    const repo = new ConcursoRepositoryImpl(dao, api);

    const res = await repo.sincronizar('MEGA_SENA');

    expect(res).toEqual({ tipo: 'OK', novos: PRIMEIRO_SYNC });
    expect(dao.lotesSalvos).toEqual([TAMANHO_LOTE_UPSERT, TAMANHO_LOTE_UPSERT]);
    expect(urlsChamadas).toHaveLength(100);
    expect(urlsChamadas[0]).toBe('https://caixa.test/api/megasena/');
    expect(urlsChamadas[1]).toBe('https://caixa.test/api/megasena/2401');
    expect(urlsChamadas[99]).toBe('https://caixa.test/api/megasena/2499');

    const todos = await repo.observarConcursos('MEGA_SENA');
    expect(todos).toHaveLength(100);
    expect(todos[0].numero).toBe(2500);
    expect(todos[99].numero).toBe(2401);

    const top5 = await repo.observarConcursos('MEGA_SENA', 5);
    expect(top5.map((c) => c.numero)).toEqual([2500, 2499, 2498, 2497, 2496]);

    const ultimo = await repo.observarUltimo('MEGA_SENA');
    expect(ultimo?.numero).toBe(2500);
  });

  it('em sync incremental busca apenas concursos acima do maiorNumero local', async () => {
    const dao = new FakeConcursoDao();
    const api: CaixaApi = {
      ultimo: jest.fn(async () => makeMegaDto(2503)),
      concurso: jest.fn(async (_slug, numero) => makeMegaDto(numero)),
    };
    const repo = new ConcursoRepositoryImpl(dao, api);

    // Popula inicialmente até 2500
    await dao.salvarEmLote([
      concursoParaRow(
        criarConcurso({
          loteria: 'MEGA_SENA',
          numero: 2500,
          data: '2026-12-01',
          dezenas: [1, 2, 3, 4, 5, 6],
          acumulou: false,
        }),
      ),
    ]);

    const res = await repo.sincronizar('MEGA_SENA');
    expect(res).toEqual({ tipo: 'OK', novos: 3 });
    expect(api.concurso).toHaveBeenCalledTimes(2);
    expect(api.concurso).toHaveBeenNthCalledWith(1, 'megasena', 2501, undefined);
    expect(api.concurso).toHaveBeenNthCalledWith(2, 'megasena', 2502, undefined);

    const todos = await repo.observarConcursos('MEGA_SENA');
    expect(todos.map((c) => c.numero)).toEqual([2503, 2502, 2501, 2500]);
  });

  it('retorna { tipo: FALHOU } sem lançar exceção em falhas de rede', async () => {
    const dao = new FakeConcursoDao();
    const fetchMock = jest.fn<ReturnType<FetchLike>, Parameters<FetchLike>>(async () => {
      throw new Error('Sem conexão');
    });
    const api = new CaixaApiClient({
      baseUrl: 'https://caixa.test/api/',
      fetchFn: fetchMock,
    });
    const repo = new ConcursoRepositoryImpl(dao, api);

    const res = await repo.sincronizar('LOTOFACIL');
    expect(res.tipo).toBe('FALHOU');
    if (res.tipo === 'FALHOU') {
      expect(res.motivo).toBeInstanceOf(Error);
    }
  });

  it('relança erro quando cancelado via AbortSignal externo', async () => {
    const dao = new FakeConcursoDao();
    const controller = new AbortController();
    const api: CaixaApi = {
      ultimo: jest.fn(async () => {
        controller.abort();
        throw new DOMException('Aborted', 'AbortError');
      }),
      concurso: jest.fn(),
    };
    const repo = new ConcursoRepositoryImpl(dao, api);

    await expect(repo.sincronizar('QUINA', controller.signal)).rejects.toThrow();
  });

  it('persiste lotes incrementais a cada 50 durante o loop e retorna OK parcial se falhar após progresso', async () => {
    const dao = new FakeConcursoDao();
    const ultimoNumero = 2500;
    let falharApos = 2460;

    const api: CaixaApi = {
      ultimo: jest.fn(async () => makeMegaDto(ultimoNumero)),
      concurso: jest.fn(async (_slug, numero) => {
        if (numero === falharApos) {
          throw new Error('Timeout no concurso 2460');
        }
        return makeMegaDto(numero);
      }),
    };
    const repo = new ConcursoRepositoryImpl(dao, api);

    const resParcial = await repo.sincronizar('MEGA_SENA');

    // 2401..2450 (50) foram gravados no loop + 2451..2459 (9) gravados ao interromper
    expect(resParcial).toEqual({ tipo: 'OK', novos: 59 });
    expect(dao.lotesSalvos).toEqual([TAMANHO_LOTE_UPSERT, 9]);
    expect(await dao.maiorNumero('megasena')).toBe(2459);

    // Próximo sync retoma exatamente do 2460 até 2500 sem lacunas
    falharApos = -1;
    const resRestante = await repo.sincronizar('MEGA_SENA');
    expect(resRestante).toEqual({ tipo: 'OK', novos: 41 });
    expect(await repo.observarConcursos('MEGA_SENA')).toHaveLength(100);
    expect(await dao.maiorNumero('megasena')).toBe(2500);
  });

  it('retorna FALHOU quando o primeiro concurso do loop falha sem nada persistido', async () => {
    const dao = new FakeConcursoDao();
    const api: CaixaApi = {
      ultimo: jest.fn(async () => makeMegaDto(2500)),
      concurso: jest.fn(async () => {
        throw new Error('Falha imediata');
      }),
    };
    const repo = new ConcursoRepositoryImpl(dao, api);

    const res = await repo.sincronizar('MEGA_SENA');
    expect(res.tipo).toBe('FALHOU');
    expect(dao.lotesSalvos).toEqual([]);
  });

  it('ignora um único concurso com payload malformado sem abortar o sync', async () => {
    const dao = new FakeConcursoDao();
    const fetchMock = jest.fn<ReturnType<FetchLike>, Parameters<FetchLike>>(async (url) => {
      if (url.endsWith('/megasena/')) {
        return { ok: true, status: 200, json: async () => makeMegaDto(2503) };
      }
      if (url.endsWith('/megasena/2502')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            numero: 'corrompido',
            dataApuracao: 123,
            listaDezenas: 'invalido',
          }),
        };
      }
      return { ok: true, status: 200, json: async () => makeMegaDto(2501) };
    });

    await dao.salvarEmLote([
      concursoParaRow(
        criarConcurso({
          loteria: 'MEGA_SENA',
          numero: 2500,
          data: '2026-12-01',
          dezenas: [1, 2, 3, 4, 5, 6],
          acumulou: false,
        }),
      ),
    ]);

    const api = new CaixaApiClient({ baseUrl: 'https://caixa.test/api/', fetchFn: fetchMock });
    const repo = new ConcursoRepositoryImpl(dao, api);

    const res = await repo.sincronizar('MEGA_SENA');
    expect(res).toEqual({ tipo: 'OK', novos: 2 });
    const salvos = await repo.observarConcursos('MEGA_SENA');
    expect(salvos.map((c) => c.numero)).toEqual([2503, 2501, 2500]);
  });
});

describe('JogoRepositoryImpl', () => {
  it('salva, atualiza por id, filtra por loteria ordenado por criadoEmEpochMs DESC e remove', async () => {
    const repo = new JogoRepositoryImpl(new FakeJogoSalvoDao());

    const id1 = await repo.salvar(
      criarJogoSalvo({
        loteria: 'MEGA_SENA',
        titulo: 'Antigo',
        origem: 'MANUAL',
        dezenas: [1, 2, 3, 4, 5, 6],
        primeiroConcurso: 2800,
        criadoEmEpochMs: 1000,
      }),
    );
    const id2 = await repo.salvar(
      criarJogoSalvo({
        loteria: 'QUINA',
        titulo: 'Mais novo',
        origem: 'GERADOR',
        dezenas: [1, 2, 3, 4, 5],
        primeiroConcurso: 6500,
        criadoEmEpochMs: 2000,
      }),
    );

    expect(id1).toBe(1);
    expect(id2).toBe(2);

    const todos = await repo.observarJogos();
    expect(todos.map((j) => j.titulo)).toEqual(['Mais novo', 'Antigo']);

    const apenasMega = await repo.observarJogos('MEGA_SENA');
    expect(apenasMega).toHaveLength(1);
    expect(apenasMega[0].id).toBe(id1);

    await repo.salvar({ ...apenasMega[0], titulo: 'Atualizado' });
    const atualizado = await repo.observarJogos('MEGA_SENA');
    expect(atualizado).toHaveLength(1);
    expect(atualizado[0].titulo).toBe('Atualizado');

    await repo.remover(id1);
    expect(await repo.observarJogos()).toHaveLength(1);
  });
});

describe('sincronizarLoterias e status de sync', () => {
  beforeEach(() => {
    useSyncStatusStore.getState().resetar();
  });

  it('atualiza sincronizando e ultimaSyncEpochMs quando há sucesso', async () => {
    const fakeRepo = {
      observarConcursos: jest.fn(),
      observarUltimo: jest.fn(),
      sincronizar: jest.fn(async () => ({ tipo: 'OK' as const, novos: 1 })),
    };

    const resultados = await sincronizarLoterias(['MEGA_SENA', 'QUINA'], fakeRepo);

    expect(resultados).toHaveLength(2);
    expect(useSyncStatusStore.getState().ativos).toBe(0);
    expect(useSyncStatusStore.getState().ultimaSyncEpochMs).not.toBeNull();
  });

  it('mantém ultimaSyncEpochMs null se todas as loterias falharem', async () => {
    const fakeRepo = {
      observarConcursos: jest.fn(),
      observarUltimo: jest.fn(),
      sincronizar: jest.fn(async () => ({ tipo: 'FALHOU' as const, motivo: new Error('offline') })),
    };

    const resultados = await sincronizarLoterias(['MEGA_SENA'], fakeRepo);

    expect(resultados[0].tipo).toBe('FALHOU');
    expect(useSyncStatusStore.getState().ativos).toBe(0);
    expect(useSyncStatusStore.getState().ultimaSyncEpochMs).toBeNull();
  });

  it('compartilha o sync em andamento entre chamadas concorrentes da mesma loteria', async () => {
    let resolver!: (res: { tipo: 'OK'; novos: number }) => void;
    const pendente = new Promise<{ tipo: 'OK'; novos: number }>((resolve) => {
      resolver = resolve;
    });

    const fakeRepo = {
      observarConcursos: jest.fn(),
      observarUltimo: jest.fn(),
      sincronizar: jest.fn(() => pendente),
    };

    const p1 = sincronizarLoterias(['MEGA_SENA'], fakeRepo);
    const p2 = sincronizarLoterias(['MEGA_SENA'], fakeRepo);

    expect(fakeRepo.sincronizar).toHaveBeenCalledTimes(1);
    expect(useSyncStatusStore.getState().ativos).toBe(2);

    resolver({ tipo: 'OK', novos: 4 });
    const [r1, r2] = await Promise.all([p1, p2]);

    expect(r1).toEqual([{ tipo: 'OK', novos: 4 }]);
    expect(r2).toEqual([{ tipo: 'OK', novos: 4 }]);
    expect(useSyncStatusStore.getState().ativos).toBe(0);

    // Após concluir, uma nova chamada dispara novo sync
    fakeRepo.sincronizar.mockResolvedValueOnce({ tipo: 'OK', novos: 1 });
    const r3 = await sincronizarLoterias(['MEGA_SENA'], fakeRepo);
    expect(fakeRepo.sincronizar).toHaveBeenCalledTimes(2);
    expect(r3).toEqual([{ tipo: 'OK', novos: 1 }]);
  });
});

describe('Contrato público de @/core/data e migrações Drizzle', () => {
  it('exporta exatamente os símbolos definidos em docs/CONTRATO.md', () => {
    expect(Object.keys(dataPublicApi).sort()).toEqual(
      [
        'DataProvider',
        'chavesDeQuery',
        'useConcursos',
        'useJogosSalvos',
        'useRemoverJogo',
        'useSalvarJogo',
        'useSincronizar',
        'useStatusSync',
        'useUltimoConcurso',
      ].sort(),
    );

    expect(dataPublicApi.chavesDeQuery.concursos('MEGA_SENA')).toEqual(['concursos', 'MEGA_SENA']);
    expect(dataPublicApi.chavesDeQuery.ultimo('MEGA_SENA')).toEqual([
      'concursos',
      'MEGA_SENA',
      'ultimo',
    ]);
    expect(dataPublicApi.chavesDeQuery.jogos()).toEqual(['jogos']);
    expect(dataPublicApi.chavesDeQuery.jogos('QUINA')).toEqual(['jogos', 'QUINA']);
  });

  it('embute o SQL da migração inicial via inline-import', () => {
    expect(migrations.journal.entries).toHaveLength(1);
    expect(migrations.migrations.m0000).toContain('CREATE TABLE `concurso`');
    expect(migrations.migrations.m0000).toContain('CREATE TABLE `jogo_salvo`');
  });
});

