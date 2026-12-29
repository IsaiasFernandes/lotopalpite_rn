import {
  CAIXA_HEADERS,
  CaixaApiClient,
  CaixaApiError,
  ConcursoDtoSchema,
  dtoParaConcurso,
  parseDataBrParaIso,
  type FetchLike,
} from '@/core/network';

import lotomaniaReal from './fixtures/lotomania-real.json';
import megasenaReal from './fixtures/megasena-real.json';

describe('parseDataBrParaIso', () => {
  it('converte data válida dd/MM/yyyy para ISO YYYY-MM-DD', () => {
    expect(parseDataBrParaIso('15/12/2026')).toBe('2026-12-15');
    expect(parseDataBrParaIso(' 01/02/2024 ')).toBe('2024-02-01');
    expect(parseDataBrParaIso('29/02/2024')).toBe('2024-02-29');
  });

  it('retorna null para datas ausentes, malformadas ou inexistentes', () => {
    expect(parseDataBrParaIso(null)).toBeNull();
    expect(parseDataBrParaIso(undefined)).toBeNull();
    expect(parseDataBrParaIso('')).toBeNull();
    expect(parseDataBrParaIso('2026-12-15')).toBeNull();
    expect(parseDataBrParaIso('31/02/2026')).toBeNull();
    expect(parseDataBrParaIso('29/02/2025')).toBeNull();
    expect(parseDataBrParaIso('15/13/2026')).toBeNull();
  });
});

describe('ConcursoDtoSchema e dtoParaConcurso', () => {
  it('valida payload realístico com campos desconhecidos e converte centavos/datas/dezenas', () => {
    const raw = {
      numero: 2800,
      dataApuracao: '15/12/2026',
      listaDezenas: [' 60 ', '01', '33', '05', '20', '12'],
      acumulado: true,
      listaRateioPremio: [
        {
          faixa: 1,
          descricaoFaixa: '6 acertos',
          numeroDeGanhadores: 0,
          valorPremio: 0,
          campoDesconhecido: 'ignorado',
        },
        {
          faixa: 2,
          descricaoFaixa: '5 acertos',
          numeroDeGanhadores: 42,
          valorPremio: 45123.45,
        },
        {
          faixa: null,
          descricaoFaixa: 'Inválida',
          numeroDeGanhadores: 1,
          valorPremio: 100,
        },
      ],
      numeroConcursoProximo: 2801,
      dataProximoConcurso: '18/12/2026',
      valorEstimadoProximoConcurso: 12000000.99,
      localSorteio: 'ESPAÇO DA SORTE',
      tipoJogo: 'MEGA_SENA',
    };

    const dto = ConcursoDtoSchema.parse(raw);
    const concurso = dtoParaConcurso(dto, 'MEGA_SENA');

    expect(concurso).toEqual({
      loteria: 'MEGA_SENA',
      numero: 2800,
      data: '2026-12-15',
      dezenas: [1, 5, 12, 20, 33, 60],
      acumulou: true,
      premiacoes: [
        { faixa: 1, descricao: '6 acertos', ganhadores: 0, valorEmCentavos: 0 },
        { faixa: 2, descricao: '5 acertos', ganhadores: 42, valorEmCentavos: 4512345 },
      ],
      proximo: {
        numero: 2801,
        data: '2026-12-18',
        estimativaEmCentavos: 1200000099,
      },
    });
  });

  it('aceita dezena 00 e 99 na Lotomania e aplica defaults para opcionais', () => {
    const dezenas = Array.from({ length: 20 }, (_, i) =>
      i === 19 ? '99' : String(i).padStart(2, '0'),
    );
    const dto = ConcursoDtoSchema.parse({
      numero: 2700,
      dataApuracao: '10/12/2026',
      listaDezenas: [...dezenas].reverse(),
      listaRateioPremio: [{ faixa: 1 }],
    });

    const concurso = dtoParaConcurso(dto, 'LOTOMANIA');
    expect(concurso).not.toBeNull();
    expect(concurso?.dezenas[0]).toBe(0);
    expect(concurso?.dezenas[19]).toBe(99);
    expect(concurso?.acumulou).toBe(false);
    expect(concurso?.proximo).toBeNull();
    expect(concurso?.premiacoes).toEqual([
      { faixa: 1, descricao: '', ganhadores: 0, valorEmCentavos: 0 },
    ]);
  });

  it('descarta DTO quando numero, dataApuracao ou dezenas são inválidos', () => {
    expect(
      dtoParaConcurso(
        { numero: null, dataApuracao: '15/12/2026', listaDezenas: ['01', '02', '03', '04', '05', '06'] },
        'MEGA_SENA',
      ),
    ).toBeNull();

    expect(
      dtoParaConcurso(
        { numero: 100, dataApuracao: '31/02/2026', listaDezenas: ['01', '02', '03', '04', '05', '06'] },
        'MEGA_SENA',
      ),
    ).toBeNull();

    expect(
      dtoParaConcurso(
        { numero: 100, dataApuracao: '15/12/2026', listaDezenas: ['01', '02', 'xx', '04', '05', '06'] },
        'MEGA_SENA',
      ),
    ).toBeNull();

    expect(
      dtoParaConcurso(
        { numero: 100, dataApuracao: '15/12/2026', listaDezenas: ['00', '02', '03', '04', '05', '06'] },
        'MEGA_SENA',
      ),
    ).toBeNull();

    expect(
      dtoParaConcurso(
        { numero: 100, dataApuracao: '15/12/2026', listaDezenas: ['01', '02', '03', '04', '05', '61'] },
        'MEGA_SENA',
      ),
    ).toBeNull();
  });

  it('trata proximo com data inválida ou estimativa ausente como campos null', () => {
    const concurso = dtoParaConcurso(
      {
        numero: 500,
        dataApuracao: '01/12/2026',
        listaDezenas: ['01', '02', '03', '04', '05'],
        numeroConcursoProximo: 501,
        dataProximoConcurso: '',
        valorEstimadoProximoConcurso: null,
      },
      'QUINA',
    );

    expect(concurso?.proximo).toEqual({
      numero: 501,
      data: null,
      estimativaEmCentavos: null,
    });
  });

  it('faz parse das fixtures reais da Caixa (Mega-Sena e Lotomania)', () => {
    const megaDto = ConcursoDtoSchema.parse(megasenaReal);
    const mega = dtoParaConcurso(megaDto, 'MEGA_SENA');

    expect(mega).toEqual({
      loteria: 'MEGA_SENA',
      numero: 3099,
      data: '2026-12-15',
      dezenas: [28, 30, 33, 43, 51, 57],
      acumulou: false,
      premiacoes: [
        { faixa: 1, descricao: '6 acertos', ganhadores: 1, valorEmCentavos: 1531703635 },
        { faixa: 2, descricao: '5 acertos', ganhadores: 18, valorEmCentavos: 5823121 },
        { faixa: 3, descricao: '4 acertos', ganhadores: 1883, valorEmCentavos: 79520 },
      ],
      proximo: {
        numero: 3100,
        data: '2027-01-01',
        estimativaEmCentavos: 100000000000,
      },
    });

    const lmDto = ConcursoDtoSchema.parse(lotomaniaReal);
    const lm = dtoParaConcurso(lmDto, 'LOTOMANIA');

    expect(lm).not.toBeNull();
    expect(lm?.numero).toBe(3016);
    expect(lm?.data).toBe('2026-12-28');
    expect(lm?.acumulou).toBe(true);
    expect(lm?.dezenas).toHaveLength(20);
    expect(lm?.dezenas[0]).toBe(0);
    expect(lm?.dezenas[19]).toBe(97);
    expect(lm?.premiacoes).toHaveLength(7);
    expect(lm?.proximo).toEqual({
      numero: 3017,
      data: '2026-12-30',
      estimativaEmCentavos: 920000000,
    });
  });

  it('tolera campos numéricos como string e dezenas numéricas', () => {
    const dto = ConcursoDtoSchema.parse({
      numero: '2800',
      dataApuracao: '15/12/2026',
      listaDezenas: [60, '01', 33, '05', 20, '12'],
      acumulado: 'true',
      listaRateioPremio: [
        {
          faixa: '1',
          descricaoFaixa: '6 acertos',
          numeroDeGanhadores: '2',
          valorPremio: '45123.45',
        },
      ],
      numeroConcursoProximo: '2801',
      dataProximoConcurso: '18/12/2026',
      valorEstimadoProximoConcurso: '12000000.99',
    });

    const concurso = dtoParaConcurso(dto, 'MEGA_SENA');
    expect(concurso).toEqual({
      loteria: 'MEGA_SENA',
      numero: 2800,
      data: '2026-12-15',
      dezenas: [1, 5, 12, 20, 33, 60],
      acumulou: true,
      premiacoes: [
        { faixa: 1, descricao: '6 acertos', ganhadores: 2, valorEmCentavos: 4512345 },
      ],
      proximo: {
        numero: 2801,
        data: '2026-12-18',
        estimativaEmCentavos: 1200000099,
      },
    });
  });

  it('não lança em concurso malformado e permite ao mapper retornar null', () => {
    const casosRuins: unknown[] = [
      null,
      'erro',
      {},
      {
        numero: 'nao-e-numero',
        dataApuracao: 12345,
        listaDezenas: 'invalido',
        acumulado: 99,
        listaRateioPremio: [null, 'invalido', { faixa: '' }],
        numeroConcursoProximo: '',
        valorEstimadoProximoConcurso: 'NaN',
      },
    ];

    for (const raw of casosRuins) {
      const dto = ConcursoDtoSchema.parse(raw);
      expect(dtoParaConcurso(dto, 'MEGA_SENA')).toBeNull();
    }
  });
});

describe('CaixaApiClient', () => {
  it('chama os endpoints corretos com os headers esperados', async () => {
    const fetchMock = jest.fn<ReturnType<FetchLike>, Parameters<FetchLike>>(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        numero: 2800,
        dataApuracao: '15/12/2026',
        listaDezenas: ['01', '02', '03', '04', '05', '06'],
      }),
    }));

    const client = new CaixaApiClient({
      baseUrl: 'https://api.exemplo.com/loterias',
      fetchFn: fetchMock,
    });

    const ultimo = await client.ultimo('megasena');
    expect(ultimo.numero).toBe(2800);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.exemplo.com/loterias/megasena/',
      expect.objectContaining({ method: 'GET', headers: CAIXA_HEADERS }),
    );

    await client.concurso('quina', 6500);
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.exemplo.com/loterias/quina/6500',
      expect.objectContaining({ method: 'GET', headers: CAIXA_HEADERS }),
    );
  });

  it('lança CaixaApiError em resposta HTTP não-2xx', async () => {
    const fetchMock = jest.fn<ReturnType<FetchLike>, Parameters<FetchLike>>(async () => ({
      ok: false,
      status: 503,
      json: async () => ({}),
    }));
    const client = new CaixaApiClient({
      baseUrl: 'https://api.exemplo.com/',
      fetchFn: fetchMock,
    });

    await expect(client.ultimo('lotofacil')).rejects.toThrow(CaixaApiError);
  });

  it('invoca global fetch sem vincular this à instância de CaixaApiClient', async () => {
    const originalFetch = globalThis.fetch;
    const client = new CaixaApiClient({ baseUrl: 'https://api.exemplo.com/' });

    const spyFetch = jest.fn(async function (this: unknown) {
      if (this === client) {
        throw new TypeError('Illegal invocation');
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          numero: 2800,
          dataApuracao: '15/12/2026',
          listaDezenas: ['01', '02', '03', '04', '05', '06'],
        }),
      } as unknown as Response;
    });

    globalThis.fetch = spyFetch as unknown as typeof fetch;
    try {
      const dto = await client.ultimo('megasena');
      expect(dto.numero).toBe(2800);
      expect(spyFetch).toHaveBeenCalledTimes(1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
