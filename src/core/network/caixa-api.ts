import type { LoteriaSlug } from '@/core/domain';

import { ConcursoDtoSchema, type ConcursoDto } from './schemas';

export const DEFAULT_CAIXA_BASE_URL =
  'https://servicebus2.caixa.gov.br/portaldeloterias/api/';

export const DEFAULT_TIMEOUT_MS = 20_000;

export const CAIXA_HEADERS = {
  Accept: 'application/json',
  'User-Agent': 'LotoPalpite-RN',
} as const;

export class CaixaApiError extends Error {
  readonly status: number;
  readonly url: string;

  constructor(message: string, status: number, url: string) {
    super(message);
    this.name = 'CaixaApiError';
    this.status = status;
    this.url = url;
  }
}

export interface CaixaApi {
  ultimo(slug: LoteriaSlug, signal?: AbortSignal): Promise<ConcursoDto>;
  concurso(slug: LoteriaSlug, numero: number, signal?: AbortSignal): Promise<ConcursoDto>;
}

export type FetchLike = (
  input: string,
  init?: RequestInit,
) => Promise<Pick<Response, 'ok' | 'status' | 'json'>>;

export interface CaixaApiClientOptions {
  baseUrl?: string;
  fetchFn?: FetchLike;
  timeoutMs?: number;
}

function normalizarBaseUrl(url: string): string {
  return url.endsWith('/') ? url : `${url}/`;
}

export class CaixaApiClient implements CaixaApi {
  private readonly baseUrl: string;
  private readonly fetchFn: FetchLike;
  private readonly timeoutMs: number;

  constructor(options: CaixaApiClientOptions = {}) {
    const envBaseUrl =
      typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_CAIXA_BASE_URL : undefined;
    this.baseUrl = normalizarBaseUrl(options.baseUrl ?? envBaseUrl ?? DEFAULT_CAIXA_BASE_URL);
    this.fetchFn = options.fetchFn ?? ((input, init) => fetch(input, init));
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  ultimo(slug: LoteriaSlug, signal?: AbortSignal): Promise<ConcursoDto> {
    return this.getJson(`${this.baseUrl}${slug}/`, signal);
  }

  concurso(slug: LoteriaSlug, numero: number, signal?: AbortSignal): Promise<ConcursoDto> {
    return this.getJson(`${this.baseUrl}${slug}/${numero}`, signal);
  }

  private async getJson(url: string, externalSignal?: AbortSignal): Promise<ConcursoDto> {
    const controller = new AbortController();
    let timedOut = false;

    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort();
      } else {
        externalSignal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, this.timeoutMs);

    try {
      const response = await this.fetchFn(url, {
        method: 'GET',
        headers: CAIXA_HEADERS,
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new CaixaApiError(
          `Erro HTTP ${response.status} ao consultar ${url}`,
          response.status,
          url,
        );
      }

      const json: unknown = await response.json();
      return ConcursoDtoSchema.parse(json);
    } catch (error) {
      if (timedOut && !externalSignal?.aborted) {
        throw new Error(`Tempo esgotado (${this.timeoutMs} ms) ao consultar ${url}`);
      }
      throw error;
    } finally {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }
  }
}
