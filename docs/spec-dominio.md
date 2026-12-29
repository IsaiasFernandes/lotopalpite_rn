Status: SUCCESS

# LotoPalpite — TypeScript Porting Spec (Domain, Data, Database, Network)

---

## 1. Models (TypeScript Types)

Sources: `core/domain/src/main/kotlin/br/com/lotopalpite/core/domain/model/{Loteria.kt,Concurso.kt,JogoSalvo.kt}`, `estatisticas/Estatisticas.kt`, `geracao/{Desdobramento.kt,Fechamento.kt,GeradorDeJogos.kt}`, `repository/Repositorios.kt`.

```ts
// --- Loteria (Loteria.kt:9-76) ---
export type LoteriaId = 'MEGA_SENA' | 'QUINA' | 'LOTOFACIL' | 'LOTOMANIA';
export type LoteriaSlug = 'megasena' | 'quina' | 'lotofacil' | 'lotomania';

export interface LoteriaConfig {
  readonly id: LoteriaId;
  readonly slugApi: LoteriaSlug;
  readonly nome: string;
  readonly primeiraDezena: number;
  readonly totalDezenas: number;
  readonly dezenasSorteadas: number;
  readonly minimoMarcadas: number;
  readonly maximoMarcadas: number;
  /** Map of hit count -> prize tier name (Lotomania includes 0). */
  readonly faixas: Readonly<Record<number, string>>;
  // Derived helpers:
  readonly ultimaDezena: number; // primeiraDezena + totalDezenas - 1
  readonly volante: readonly number[]; // [primeiraDezena .. ultimaDezena]
  readonly menorFaixa: number; // min key > 0 in faixas
}
// Helpers:
// dezenaValida(l, d): d >= l.primeiraDezena && d <= l.ultimaDezena
// quantidadeValida(l, m): m >= l.minimoMarcadas && m <= l.maximoMarcadas
// doSlug(slug): LoteriaConfig | null

// --- Concurso (Concurso.kt:6-35) ---
export interface Premiacao {
  readonly faixa: number;
  readonly descricao: string;
  readonly ganhadores: number;
  readonly valorEmCentavos: number; // integer cents (Long in Kotlin)
}

export interface ProximoConcurso {
  readonly numero: number;
  readonly data: string | null; // ISO-8601 "YYYY-MM-DD"
  readonly estimativaEmCentavos: number | null;
}

export interface Concurso {
  readonly loteria: LoteriaId;
  readonly numero: number;
  readonly data: string; // ISO-8601 "YYYY-MM-DD"
  readonly dezenas: readonly number[]; // invariant: length === dezenasSorteadas && strictly/non-decreasing sorted
  readonly acumulou: boolean;
  readonly premiacoes: readonly Premiacao[]; // default: []
  readonly proximo: ProximoConcurso | null; // default: null
}

// --- JogoSalvo & Conferencia (JogoSalvo.kt:6-40) ---
export type OrigemDoJogo = 'GERADOR' | 'FECHAMENTO' | 'DESDOBRAMENTO' | 'MANUAL';

export interface JogoSalvo {
  readonly id: number; // default: 0 (auto-generated on insert)
  readonly loteria: LoteriaId;
  readonly titulo: string;
  readonly origem: OrigemDoJogo;
  readonly dezenas: readonly number[];
  readonly apostas: readonly (readonly number[])[]; // default: [dezenas]
  readonly primeiroConcurso: number;
  readonly quantidadeDeConcursos: number; // default: 1 (>1 = teimosinha)
  readonly criadoEmEpochMs: number; // Instant epoch millis
}
// Derived helpers on JogoSalvo:
// ultimoConcurso(j): j.primeiroConcurso + j.quantidadeDeConcursos - 1
// valeParaConcurso(j, numero): numero >= j.primeiroConcurso && numero <= ultimoConcurso(j)

export interface Conferencia {
  readonly concurso: number;
  readonly melhorAcerto: number;
  readonly faixasPremiadas: readonly string[]; // one entry per winning aposta
  // Derived: premiado = faixasPremiadas.length > 0
}

// --- Estatisticas (Estatisticas.kt:16-24) ---
export interface Frequencia { readonly dezena: number; readonly vezes: number; }
export interface Atraso { readonly dezena: number; readonly concursosSemSair: number; }
export interface Fatia {
  readonly valor: number;
  readonly concursos: number;
  readonly total: number;
  // Derived: percentual = total === 0 ? 0.0 : (concursos * 100.0) / total
}
export interface CombinacaoRepetida { readonly dezenas: readonly number[]; readonly vezes: number; }
export interface LinhaMovimentacao {
  readonly dezena: number;
  readonly saiuEm: readonly boolean[]; // oldest -> newest
  // Derived: total = saiuEm.filter(Boolean).length
}

// --- Geracao (Desdobramento.kt, Fechamento.kt, GeradorDeJogos.kt) ---
export interface DesdobramentoResumo {
  readonly dezenas: readonly number[]; // sorted ascending
  readonly tamanhoDoJogo: number;
  readonly totalDeJogos: bigint;
  // Derived: cabeNoLimite = totalDeJogos <= 5000n
}

export interface Garantia {
  readonly acertos: number;
}
// condicao(garantia, loteria, escolhidas): string (see §3.5)

export interface TabelaDeFechamentos {
  /** Returns 0-based index bets covering garantia for n chosen numbers, or null if absent. */
  buscar(loteria: LoteriaId, quantidadeDeDezenas: number, garantia: Garantia): number[][] | null;
}
// TabelaDeFechamentos.VAZIA = { buscar: () => null }

export type OrigemFechamento = 'TABELA' | 'CALCULADO';
export type ResultadoFechamento =
  | { readonly tipo: 'PRONTO'; readonly apostas: number[][]; readonly garantia: Garantia; readonly origem: OrigemFechamento }
  | { readonly tipo: 'INDISPONIVEL'; readonly motivo: string };

export type BaseGeracao = 'SEM_FILTRO' | 'MAIS_SORTEADAS' | 'MENOS_SORTEADAS' | 'MISTURAR';

export interface FiltrosGeracao {
  readonly quantidadeDeJogos?: number; // default: 3 (valid 1..10)
  readonly dezenasPorJogo: number;
  readonly base?: BaseGeracao; // default: 'SEM_FILTRO'
  readonly periodo?: number | null; // default: 50; null = all history
  readonly equilibrarParidade?: boolean; // default: true
  readonly evitarJaSorteadas?: boolean; // default: true
}

export interface JogoGerado {
  readonly dezenas: readonly number[]; // sorted ascending
  // Derived: pares = count(even), impares = dezenas.length - pares, soma = sum(dezenas)
}

// --- Sync Result (Repositorios.kt:18-21) ---
export type ResultadoSync =
  | { readonly tipo: 'OK'; readonly novos: number }
  | { readonly tipo: 'FALHOU'; readonly motivo: unknown };
```

---

## 2. Lottery Rules Table

Source: `core/domain/src/main/kotlin/br/com/lotopalpite/core/domain/model/Loteria.kt:18-75`.

| `id` | `slugApi` | `nome` | `primeiraDezena..ultimaDezena` (`totalDezenas`) | `dezenasSorteadas` | `minimoMarcadas..maximoMarcadas` | `menorFaixa` | `faixas` (`acertos -> label`) |
|---|---|---|---|---:|---:|---:|---|
| `MEGA_SENA` | `"megasena"` | `"Mega-Sena"` | `1..60` (60) | 6 | `6..20` | 4 | `6: "Sena"`, `5: "Quina"`, `4: "Quadra"` |
| `QUINA` | `"quina"` | `"Quina"` | `1..80` (80) | 5 | `5..15` | 2 | `5: "Quina"`, `4: "Quadra"`, `3: "Terno"`, `2: "Duque"` |
| `LOTOFACIL` | `"lotofacil"` | `"Lotofácil"` | `1..25` (25) | 15 | `15..20` | 11 | `11: "11 pontos"`, `12: "12 pontos"`, `13: "13 pontos"`, `14: "14 pontos"`, `15: "15 pontos"` |
| `LOTOMANIA` | `"lotomania"` | `"Lotomania"` | `0..99` (100) | 20 | `50..50` | 15 | `15..20: "${n} acertos"`, **`0: "0 acertos"`** |

- `menorFaixa` ignores `0` (`faixas.keys.filter(k => k > 0).min()`), so Lotomania's `menorFaixa` is `15`.
- `Concurso` constructor invariant (`Concurso.kt:15-20`): throws if `dezenas.length !== loteria.dezenasSorteadas` or `dezenas` is not sorted ascending.

---

## 3. Algorithms

### 3.1 Combinatoria (`core/domain/src/main/kotlin/br/com/lotopalpite/core/domain/geracao/Combinatoria.kt:5-38`)

- `binomial(n: number, k: number): number` (note: Kotlin uses 64-bit `Long` + `Math.multiplyExact`; in TS, compute with `BigInt` or check `Number.isSafeInteger` to avoid silent float precision loss):
  ```
  if k < 0 || k > n: return 0
  kk = min(k, n - k)
  r = 1
  for i = 1..kk: r = (r * (n - kk + i)) / i   // exact integer division; throw on overflow
  return r
  ```
- `binomialGrande(n: number, k: number): bigint`:
  - Same formula using `BigInt` (`0n`, `1n`, `BigInt(n - kk + i)`, `BigInt(i)`).
- `combinacoes<T>(itens: readonly T[], k: number): Generator<T[]>`:
  ```
  n = itens.length
  if k < 0 || k > n: return
  idx = [0, 1, ..., k - 1]
  loop:
    yield idx.map(i => itens[i])
    t = k - 1
    while t >= 0 && idx[t] == n - k + t: t--
    if t < 0: break
    idx[t]++
    for u = t + 1 .. k - 1: idx[u] = idx[u - 1] + 1
  ```
  Emits all k-combinations in lexicographic order lazily.

### 3.2 Estatisticas (`core/domain/src/main/kotlin/br/com/lotopalpite/core/domain/estatisticas/Estatisticas.kt:14-98`)

All functions assume `concursos` is ordered **newest to oldest** (`numero DESC`).

- **Internal helper `fatias(valores: number[]): Fatia[]`**:
  - Count occurrences of each distinct `valor` in `valores`.
  - Map to `{ valor, concursos: count, total: valores.length }` (`percentual = total === 0 ? 0 : count * 100 / total`).
  - Sort by `concursos DESC`.
- `frequencias(loteria, concursos): Frequencia[]`:
  - `contagem = Int32Array(loteria.totalDezenas)` initialized to 0.
  - For each `c` in `concursos`, for each `d` in `c.dezenas`: `contagem[d - loteria.primeiraDezena]++`.
  - Return `loteria.volante.map(d => ({ dezena: d, vezes: contagem[d - loteria.primeiraDezena] }))`.
- `maisSorteados(loteria, concursos, topN): Frequencia[]`:
  - Require `topN >= 1 && topN <= 10`.
  - `frequencias(loteria, concursos)` sorted by `vezes DESC, dezena ASC`, take first `topN`.
- `atrasos(loteria, concursos): Atraso[]`:
  - For each `d` in `loteria.volante`: find first index `idx` in `concursos` where `c.dezenas.includes(d)`; `concursosSemSair = idx < 0 ? concursos.length : idx`.
  - Sort by `concursosSemSair DESC, dezena ASC`.
- `pares(concursos): Fatia[]`:
  - `fatias(concursos.map(c => count(c.dezenas, d => d % 2 === 0)))`.
- `repetidasDoAnterior(concursos): Fatia[]`:
  - For `i = 0 .. concursos.length - 2` (`zipWithNext`): `atual = concursos[i]`, `anterior = concursos[i + 1]`; compute `|atual.dezenas ∩ anterior.dezenas|`.
  - Return `fatias(intersections)`.
- `MOLDURA_LOTOFACIL`: `Set([1, 2, 3, 4, 5, 6, 10, 11, 15, 16, 20, 21, 22, 23, 24, 25])` (16 border numbers of the 5x5 card; other 9 are center).
- `moldura(concursos): Fatia[]`:
  - Require all `c.loteria === 'LOTOFACIL'`.
  - Return `fatias(concursos.map(c => count(c.dezenas, d => MOLDURA_LOTOFACIL.has(d))))`.
- `combinacoesRepetidas(concursos, tamanho): CombinacaoRepetida[]`:
  - `contagem = Map<string, { dezenas: number[], vezes: number }>()`.
  - For each `c` in `concursos`:
    - Require `binomial(c.dezenas.length, tamanho) <= 10_000`.
    - For each `sub` in `combinacoes(c.dezenas, tamanho)`: increment `contagem[sub]`.
  - Filter entries with `vezes > 1`.
  - Sort by `vezes DESC`, then tie-break lexicographically by `dezenas.join(", ")` (`ASC`).
- `movimentacoes(loteria, concursos, ultimos = 10): LinhaMovimentacao[]`:
  - `janela = concursos.slice(0, ultimos).reverse()` (oldest -> newest).
  - Return `loteria.volante.map(d => ({ dezena: d, saiuEm: janela.map(c => c.dezenas.includes(d)) }))`.

### 3.3 GeradorDeJogos (`core/domain/src/main/kotlin/br/com/lotopalpite/core/domain/geracao/GeradorDeJogos.kt:18-85`)

Constants: `MAX_JOGOS = 10`, `TENTATIVAS_POR_JOGO = 200`. Accepts injectable PRNG `random`.

- `gerar(loteria, historico, filtros): JogoGerado[]`:
  ```
  qtd = filtros.quantidadeDeJogos ?? 3
  d = filtros.dezenasPorJogo
  base = filtros.base ?? 'SEM_FILTRO'
  periodo = filtros.periodo === undefined ? 50 : filtros.periodo   // null allowed
  equilibrarParidade = filtros.equilibrarParidade ?? true
  evitarJaSorteadas = filtros.evitarJaSorteadas ?? true

  require 1 <= qtd <= 10
  require loteria.quantidadeValida(d)

  janela = periodo != null ? historico.slice(0, periodo) : historico
  ordenadas = frequencias(loteria, janela)
      .sort(vezes DESC, dezena ASC)
      .map(f => f.dezena)
  metade = Math.floor((ordenadas.length + 1) / 2)
  quentes = ordenadas.slice(0, metade)
  frias = ordenadas.slice(ordenadas.length - metade)   // NOTE: overlaps middle elem when length is odd (Lotofácil: 13+13 from 25)
  friasSemSobreposicao = ordenadas.slice(metade)        // used by MISTURAR
  jaSairam = Set(historico.map(c => c.dezenas.join(',')))  // full historico, NOT janela

  gerados = OrderedSet<string -> number[]>()
  tentativas = 0
  maxTentativas = qtd * 200
  while gerados.size < qtd && tentativas < maxTentativas:
    tentativas++
    candidato = switch (base):
      'SEM_FILTRO':      sortear(loteria.volante, d)
      'MAIS_SORTEADAS':  sortear(quentes.length >= d ? quentes : loteria.volante, d)
      'MENOS_SORTEADAS': sortear(frias.length >= d ? frias : loteria.volante, d)
      'MISTURAR':
        q = Math.floor((d + 1) / 2)
        qTake = Math.min(q, quentes.length)
        [...sortear(quentes, qTake), ...sortear(friasSemSobreposicao, d - qTake)].sort(ASC)

    if equilibrarParidade && !paridadeEquilibrada(candidato): continue
    if evitarJaSorteadas && candidato.length === loteria.dezenasSorteadas && jaSairam.has(candidato.join(',')): continue
    gerados.add(candidato) // deduped by exact sorted array

  return Array.from(gerados).map(dezenas => ({ dezenas }))
  ```
- `sortear(pool, k)`: Fisher-Yates shuffle a copy of `pool` using `random`, take first `k`, sort ascending.
- `paridadeEquilibrada(jogo)`:
  ```
  pares = count(jogo, x => x % 2 === 0)
  impares = jogo.length - pares
  folga = Math.max(1, Math.round(jogo.length * 0.2))
  return Math.abs(pares - impares) <= folga
  ```

### 3.4 Desdobramento (`core/domain/src/main/kotlin/br/com/lotopalpite/core/domain/geracao/Desdobramento.kt:10-35`)

Constant: `LIMITE_DE_JOGOS = 5_000n`.

- `validar(loteria, dezenas)`:
  - Require no duplicates (`Set(dezenas).size === dezenas.length`).
  - Require all `loteria.dezenaValida(d)`.
  - Require `dezenas.length > loteria.minimoMarcadas`.
- `resumir(loteria, dezenas): DesdobramentoResumo`:
  - `validar(loteria, dezenas)`.
  - Return `{ dezenas: sorted(dezenas), tamanhoDoJogo: loteria.minimoMarcadas, totalDeJogos: binomialGrande(dezenas.length, loteria.minimoMarcadas) }`.
- `jogos(loteria, dezenas, limite = Number.MAX_SAFE_INTEGER): number[][]`:
  - `validar(loteria, dezenas)`.
  - Return first `limite` combinations from `combinacoes(sorted(dezenas), loteria.minimoMarcadas)`.

### 3.5 Fechamento (`core/domain/src/main/kotlin/br/com/lotopalpite/core/domain/geracao/Fechamento.kt:14-121`)

Constants: `MAX_SUBCONJUNTOS = 200_000`, `MAX_TRABALHO_POR_PASSO = 3_000_000`.

- `Garantia.condicao(loteria, escolhidas)`:
  ```
  "Garante pelo menos uma aposta com ${acertos} acertos se ${acertos} das ${loteria.dezenasSorteadas} " +
  "dezenas sorteadas estiverem entre as suas ${escolhidas}. Se menos estiverem, o fechamento pode " +
  "não pagar nada. Ele não aumenta a chance de acertar."
  ```
- `Verificador.cobre(apostas: number[][], escolhidas: number[], k: number): boolean`:
  - Convert each `aposta` to `Set<number>`.
  - For every `sub` in `combinacoes(sorted(escolhidas), k)`: require at least one set contains all elements of `sub`.
- `Fechador(tabela = TabelaDeFechamentos.VAZIA).fechar(loteria, dezenas, garantia): ResultadoFechamento`:
  ```
  escolhidas = sorted(dezenas)
  n = escolhidas.length
  t = loteria.minimoMarcadas
  require Set(escolhidas).size === n          // "Dezenas repetidas"
  require escolhidas.every(dezenaValida)      // "Dezena fora do volante"
  if n <= t:
    return Indisponivel("Marque mais de ${t} dezenas para montar um fechamento.")
  if garantia.acertos < 1 || garantia.acertos > min(t, loteria.dezenasSorteadas):
    return Indisponivel("Essa garantia não existe na ${loteria.nome}.")

  posicoes = tabela.buscar(loteria, n, garantia)
  if posicoes != null:
    apostas = posicoes.map(aposta => aposta.map(idx => escolhidas[idx]))
    if Verificador.cobre(apostas, escolhidas, garantia.acertos):
      return Pronto(apostas, garantia, 'TABELA')
    // If table entry fails verification, silently fall through to greedy

  subconjuntos = binomial(n, garantia.acertos)
  trabalhoPorPasso = binomial(n, t) * binomial(t, garantia.acertos)
  if n > 31 || subconjuntos > 200_000 || trabalhoPorPasso > 3_000_000:
    return Indisponivel("Esse fechamento é grande demais para calcular no celular. Precisa da tabela pronta.")

  porPosicao = Guloso.cobrir(n, t, garantia.acertos)
  apostas = porPosicao.map(aposta => aposta.map(idx => escolhidas[idx]))
  return Pronto(apostas, garantia, 'CALCULADO')
  ```
- `Guloso.cobrir(n, tamanhoAposta, k): number[][]`:
  ```
  indices = [0 .. n - 1]
  mascara(pos) = pos.reduce((m, p) => m | (1 << p), 0)   // safe because n <= 31
  idDoSub = Map<number, number>()
  i = 0; for sub of combinacoes(indices, k): idDoSub.set(mascara(sub), i++)
  coberto = Uint8Array(idDoSub.size) // 0 = false, 1 = true
  faltam = idDoSub.size

  candidatos = []
  for aposta of combinacoes(indices, tamanhoAposta):
    subs = Int32Array(from combinacoes(aposta, k) mapped to idDoSub.get(mascara(it)))
    candidatos.push({ aposta, subs })

  escolhidas = []
  while faltam > 0:
    melhor = -1; ganhoMelhor = 0
    for idx = 0 .. candidatos.length - 1:
      ganho = count(candidatos[idx].subs, s => !coberto[s])
      if ganho > ganhoMelhor: ganhoMelhor = ganho; melhor = idx   // strict > keeps first tie
    { aposta, subs } = candidatos[melhor]
    for s of subs: if !coberto[s]: coberto[s] = 1; faltam--
    escolhidas.push(aposta)
  return escolhidas
  ```

### 3.6 Conferidor (`core/domain/src/main/kotlin/br/com/lotopalpite/core/domain/conferencia/Conferidor.kt:8-40`)

- `acertos(aposta: readonly number[], sorteadas: readonly number[]): number`:
  - `count(aposta, d => sorteadas.includes(d))`.
- `faixa(loteria, acertos, marcadas): string | null`:
  - If `acertos === 0`: return `loteria === 'LOTOMANIA' && marcadas === 50 ? loteria.faixas[0] : null` (`"0 acertos"`).
  - Else: return `loteria.faixas[acertos] ?? null`.
- `conferir(jogo, concurso): Conferencia`:
  - Require `jogo.loteria === concurso.loteria`.
  - `porAposta = jogo.apostas.map(a => [acertos(a, concurso.dezenas), a.length])`.
  - Return `{ concurso: concurso.numero, melhorAcerto: max(porAposta.map(p => p[0])), faixasPremiadas: porAposta.map(([a, m]) => faixa(jogo.loteria, a, m)).filter(nonNull) }`.
- `conferirPeriodo(jogo, concursos): Conferencia[]`:
  - Filter `concursos` where `c.loteria === jogo.loteria && valeParaConcurso(jogo, c.numero)` (covers single draw or multi-draw teimosinha, e.g., `quantidadeDeConcursos = 8`).
  - Sort ascending by `c.numero`.
  - Map `c => conferir(jogo, c)`.
- `vezesQueTeriaPremiado(jogo, historico): number`:
  - Count `c` in `historico` where `c.loteria === jogo.loteria && conferir(jogo, c).faixasPremiadas.length > 0`.

---

## 4. Repository Interfaces

Sources: `core/domain/src/main/kotlin/br/com/lotopalpite/core/domain/repository/Repositorios.kt:8-29`, `core/data/src/main/kotlin/br/com/lotopalpite/core/data/{DataModule.kt,repository/ConcursoRepositoryImpl.kt,repository/JogoRepositoryImpl.kt}`.

```ts
// Reactive stream abstraction (Flow<T> in Kotlin -> Observable / subscription / React hook in RN)
export interface ObservableStream<T> {
  subscribe(listener: (value: T) => void): () => void;
}

export interface ConcursoRepository {
  /** Newest to oldest. limite = null returns all rows. */
  observarConcursos(loteria: LoteriaId, limite?: number | null): ObservableStream<Concurso[]>;
  observarUltimo(loteria: LoteriaId): ObservableStream<Concurso | null>;
  /** Fetches missing draws from CaixaApi and upserts into SQLite. */
  sincronizar(loteria: LoteriaId): Promise<ResultadoSync>;
}

export interface JogoRepository {
  /** Ordered by criadoEmEpochMs DESC. loteria = null returns all lotteries. */
  observarJogos(loteria?: LoteriaId | null): ObservableStream<JogoSalvo[]>;
  /** Inserts or replaces by id; returns row id. */
  salvar(jogo: JogoSalvo): Promise<number>;
  remover(id: number): Promise<void>;
}
```

- **Bindings** (`DataModule.kt:14-21`): Both repositories are singletons backed by `ConcursoRepositoryImpl(concursoDao, caixaApi)` and `JogoRepositoryImpl(jogoSalvoDao)`.

---

## 5. SQLite Schema & DAO Queries

Sources: `core/database/src/main/kotlin/br/com/lotopalpite/core/database/{Entidades.kt,Daos.kt,LotoPalpiteDatabase.kt}`, `core/data/src/main/kotlin/br/com/lotopalpite/core/data/mapper/Mappers.kt`.

Database file: `lotopalpite.db`, schema version `1` (`LotoPalpiteDatabase.kt:14,28`).

```sql
CREATE TABLE concurso (
  loteria TEXT NOT NULL,                 -- Loteria.slugApi ("megasena", "quina", "lotofacil", "lotomania")
  numero INTEGER NOT NULL,
  data TEXT NOT NULL,                    -- ISO-8601 "YYYY-MM-DD"
  dezenas TEXT NOT NULL,                 -- Sorted integers CSV, e.g. "1,5,12,20,33,60"
  acumulou INTEGER NOT NULL,             -- Boolean: 0 or 1
  premiacoesJson TEXT NOT NULL,          -- JSON array: [{"faixa":int,"descricao":str,"ganhadores":int,"centavos":int}]
  proximoNumero INTEGER,                 -- nullable
  proximaData TEXT,                      -- nullable ISO-8601 "YYYY-MM-DD"
  proximaEstimativaCentavos INTEGER,     -- nullable integer cents
  PRIMARY KEY (loteria, numero)
);
CREATE INDEX index_concurso_loteria ON concurso (loteria);

CREATE TABLE jogo_salvo (
  id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
  loteria TEXT NOT NULL,                 -- Loteria.slugApi
  titulo TEXT NOT NULL,
  origem TEXT NOT NULL,                  -- OrigemDoJogo enum name
  dezenas TEXT NOT NULL,                 -- Integers CSV, e.g. "1,2,3,4,5,6"
  apostas TEXT NOT NULL,                 -- Bets separated by ";", numbers by ",", e.g. "1,2,3;4,5,6"
  primeiroConcurso INTEGER NOT NULL,
  quantidadeDeConcursos INTEGER NOT NULL,
  criadoEmEpochMs INTEGER NOT NULL       -- Unix epoch ms
);
CREATE INDEX index_jogo_salvo_loteria ON jogo_salvo (loteria);
```

### DAO Queries (`Daos.kt:11-38`)
- `ConcursoDao.observar(loteria, limite)`: `SELECT * FROM concurso WHERE loteria = ? ORDER BY numero DESC LIMIT ?` (when `limite == null`, pass `Int.MAX_VALUE` / omit `LIMIT`).
- `ConcursoDao.observarUltimo(loteria)`: `SELECT * FROM concurso WHERE loteria = ? ORDER BY numero DESC LIMIT 1`.
- `ConcursoDao.maiorNumero(loteria)`: `SELECT MAX(numero) FROM concurso WHERE loteria = ?`.
- `ConcursoDao.salvar(concursos)`: `INSERT INTO concurso (...) VALUES (...) ON CONFLICT(loteria, numero) DO UPDATE SET ...` (`@Upsert`).
- `JogoSalvoDao.observarTodos()`: `SELECT * FROM jogo_salvo ORDER BY criadoEmEpochMs DESC`.
- `JogoSalvoDao.observarDaLoteria(loteria)`: `SELECT * FROM jogo_salvo WHERE loteria = ? ORDER BY criadoEmEpochMs DESC`.
- `JogoSalvoDao.salvar(jogo)`: `INSERT OR REPLACE INTO jogo_salvo (...) VALUES (...)` (returns `lastInsertRowid`).
- `JogoSalvoDao.remover(id)`: `DELETE FROM jogo_salvo WHERE id = ?`.

---

## 6. API & JSON Mapping

Sources: `core/network/src/main/kotlin/br/com/lotopalpite/core/network/{CaixaApi.kt,NetworkModule.kt}`, `core/data/src/main/kotlin/br/com/lotopalpite/core/data/mapper/Mappers.kt:20-56`.

### HTTP Client (`NetworkModule.kt:20-55`)
- **Base URL**: `BuildConfig.CAIXA_BASE_URL` (injected at build time; not hardcoded in source).
- **Timeouts**: connect `15_000 ms`, read `20_000 ms`.
- **Headers**: `Accept: application/json`, `User-Agent: LotoPalpite-Android` (adapt UA as needed on RN).
- **JSON parsing**: tolerate unknown keys, null/missing fields.

### Endpoints (`CaixaApi.kt:15-21`)
- Latest draw: `GET {CAIXA_BASE_URL}{slugApi}/`
- Specific draw: `GET {CAIXA_BASE_URL}{slugApi}/{numero}`

### Response DTO & Field Mapping (`CaixaApi.kt:24-43`, `Mappers.kt:26-52`)

All DTO fields are optional/nullable:

| JSON field (`ConcursoDto`) | JSON type | Target (`ConcursoEntity`) | Transformation / Validation |
|---|---|---|---|
| `numero` | `number?` | `numero` | **Required** — if null, discard entire DTO (`return null`). |
| `dataApuracao` | `string?` (`"dd/MM/yyyy"`) | `data` (`"YYYY-MM-DD"`) | **Required** — parse `dd/MM/yyyy`; if null or invalid, discard DTO. |
| `listaDezenas` | `string[]?` | `dezenas` (`"1,2,..."`) | **Required** — `trim()`, parse int (drop non-ints), sort ascending. If `length !== loteria.dezenasSorteadas` or any `!dezenaValida`, discard DTO. |
| `acumulado` | `boolean?` | `acumulou` | Default `false`. |
| `listaRateioPremio` | `RateioDto[]?` | `premiacoesJson` | Drop items with `faixa == null`. Map: `faixa`, `descricao = descricaoFaixa ?? ""`, `ganhadores = numeroDeGanhadores ?? 0`, `centavos = Math.round((valorPremio ?? 0) * 100)`. |
| `numeroConcursoProximo` | `number?` | `proximoNumero` | Pass through (`null` if absent). |
| `dataProximoConcurso` | `string?` (`"dd/MM/yyyy"`) | `proximaData` | Parse `dd/MM/yyyy` -> `"YYYY-MM-DD"`; `null` if absent/invalid. |
| `valorEstimadoProximoConcurso` | `number?` | `proximaEstimativaCentavos` | `Math.round(val * 100)`; `null` if absent. |

---

## 7. Sync Rules

Sources: `core/data/src/main/kotlin/br/com/lotopalpite/core/data/repository/ConcursoRepositoryImpl.kt:27-47`, `core/data/src/main/kotlin/br/com/lotopalpite/core/data/sync/Sync.kt:22-56`.

### Per-Lottery Sync (`ConcursoRepositoryImpl.sincronizar`)
1. `PRIMEIRO_SYNC = 100`.
2. Call `ultimo = api.ultimo(loteria.slugApi)`. Require `ultimo.numero != null` (throws otherwise).
3. Query `temAte = dao.maiorNumero(loteria.slugApi)`.
4. Compute `desde = temAte != null ? temAte + 1 : Math.max(1, numeroUltimo - PRIMEIRO_SYNC + 1)`.
5. Build `novos: ConcursoEntity[]`:
   - Map `ultimo.paraEntidade(loteria)`; if non-null, push.
   - Loop `for (n = desde; n < numeroUltimo; n++)` sequentially: fetch `api.concurso(loteria.slugApi, n)`, map `paraEntidade(loteria)`; if non-null, push.
6. Upsert `novos` into SQLite in batches of **50** (`chunked(50)`).
7. Return `{ tipo: 'OK', novos: novos.length }`.
8. On cancellation: rethrow. On any other error: return `{ tipo: 'FALHOU', motivo: error }`.

### Background Scheduling (`Sync.kt`)
- **Worker (`SyncWorker`)**: iterates all 4 `Loteria` entries sequentially calling `repositorio.sincronizar(loteria)`. Returns `success` if 0 failures, else `retry`.
- **Periodic (`"sync-periodico"`)**: every **12 hours**, policy `KEEP` (unique), constraint: network connected.
- **Immediate (`"sync-agora"`)**: one-time, policy `KEEP` (unique), constraint: network connected. Triggered inside `agendar()` (on app startup) and via `sincronizarAgora()`.

---

## 8. Test Cases (13 Cases)

Source: `core/domain/src/test/kotlin/br/com/lotopalpite/core/domain/DominioTest.kt:27-164`.

Helper fixtures:
- `concurso(loteria, numero, ...dezenas, acumulou = true)`: date `2026-12-15`, sorts `dezenas`.
- `historicoAleatorio(loteria, tamanho, semente = 7)`: generates `tamanho` draws with `numero = 1000 - i`, date `2026-01-01`, random draw of `dezenasSorteadas` from `volante` sorted ascending.

| # | Test Name (`DominioTest.kt`) | Inputs | Expected Outputs / Assertions |
|---|---|---|---|
| 1 | `regrasDosJogos` (`:39-47`) | Lottery configs + `doSlug("quina")` | `MEGA_SENA.volante.length === 60`; `LOTOMANIA.volante[0] === 0`, last `=== 99`; `LOTOFACIL.menorFaixa === 11`; `LOTOMANIA.menorFaixa === 15`; `doSlug("quina") === QUINA`. |
| 2 | `binomialBateComValoresConhecidos` (`:49-57`) | `binomial(60,6)`, `(7,6)`, `(8,6)`, `(12,6)`, `(25,15)`; `binomialGrande(55,50)`; `combinacoes([1..5], 3)` | `50_063_860`, `7`, `28`, `924`, `3_268_760`, `3_478_761n`, count `=== 10`. |
| 3 | `rankingEAtraso` (`:59-71`) | Mega-Sena draws: `#3:[1,2,3,4,5,6]`, `#2:[1,2,3,7,8,9]`, `#1:[1,10,11,12,13,14]` | `maisSorteados(..., 3)` -> dezenas `[1,2,3]`, first `.vezes === 3`. `atrasos(...)` -> first `.concursosSemSair === 3` (never drawn), dezena `10` has `.concursosSemSair === 2`. |
| 4 | `combinacoesRepetidasAchaQuadra` (`:73-81`) | Mega-Sena `#2:[5,10,20,30,41,42]`, `#1:[5,10,20,30,51,52]` | `combinacoesRepetidas(h, 4)` -> `[[5,10,20,30]]`; `combinacoesRepetidas(h, 6)` -> `[]`. |
| 5 | `repetidasDoAnteriorEMoldura` (`:83-90`) | `historicoAleatorio(LOTOFACIL, 30)` | `sum(repetidasDoAnterior(h).concursos) === 29`; `sum(moldura(h).concursos) === 30`; every `moldura` fatia has `valor` in `6..15`. |
| 6 | `movimentacoesDosUltimos10` (`:92-98`) | `historicoAleatorio(QUINA, 20)`, `ultimos = 10` | `linhas.length === 80`; `sum(linhas.total) === 50`; set of dezenas where `saiuEm[last] === true` equals `Set(h[0].dezenas)`. |
| 7 | `geradorRespeitaFiltros` (`:100-115`) | 1) Mega-Sena `h=200`, `Random(1)`, `{quantidadeDeJogos:5, dezenasPorJogo:6, base:'MAIS_SORTEADAS'}`. 2) Lotomania `h=50`, `{dezenasPorJogo:50}`. | 1) 5 unique games; every number in top-30 hot numbers of `h.slice(0,50)`; `Math.abs(pares - impares) <= 1`. 2) All generated games have length 50 and all numbers valid (`0..99`). |
| 8 | `desdobramentoGeraTodasAsCombinacoes` (`:117-123`) | Mega-Sena `[1..8]`; Lotomania `[0..54]` | `resumir(MEGA_SENA, [1..8]).totalDeJogos === 28n`; `jogos(...)` has 28 unique bets; `resumir(LOTOMANIA, [0..54]).cabeNoLimite === false`. |
| 9 | `fechamentoCalculadoCumpreAGarantia` (`:125-133`) | Mega-Sena `[3,8,12,17,21,25,33,38,44,49,52,58]`, `Garantia(4)`, empty table | `Pronto` with `origem === 'CALCULADO'`, `Verificador.cobre(apostas, dezenas, 4) === true`, `apostas.length < 924`. |
| 10 | `fechamentoLotofacil` (`:135-140`) | Lotofácil `[1..18]`, `Garantia(14)`, empty table | `Pronto`, `Verificador.cobre(apostas, [1..18], 14) === true`. |
| 11 | `fechamentoGrandeDemaisFicaIndisponivel` (`:142-145`) | Lotomania `[0..59]`, `Garantia(16)` | `Indisponivel` (`n = 60 > 31`). |
| 12 | `tabelaInvalidaNaoEUsada` (`:147-153`) | Mega-Sena `[1..8]`, `Garantia(4)`, mock table returning `[[0,1,2,3,4,5]]` | Table fails `Verificador.cobre`; falls back to `Pronto` with `origem === 'CALCULADO'` and `Verificador.cobre === true`. |
| 13 | `conferenciaEFaixas` (`:155-164`) | Mega-Sena `#3099:[28,30,33,43,51,57]`, saved game `[7,19,28,30,33,57]` (`primeiroConcurso=3099`). Teimosinha copy (`primeiroConcurso=3098, quantidadeDeConcursos=8`) checked against `[#3099, #3000]`. | `conferir` -> `melhorAcerto === 4`, `faixasPremiadas === ["Quadra"]`; `faixa(LOTOMANIA, 0, 50) === "0 acertos"`; `faixa(MEGA_SENA, 3, 6) === null`; `conferirPeriodo(teimosinha, [#3099, #3000]).length === 1`. |

---

## Open Questions / Risks
- **Base URL value**: `NetworkModule.kt:52` reads `BuildConfig.CAIXA_BASE_URL` from Gradle build config (out of scope); obtain the exact URL string from `core/network/build.gradle.kts` before configuring the RN HTTP client.
- **JS Number precision**: `Combinatoria.binomial` uses 64-bit `Long` in Kotlin (`Combinatoria.kt:8`), whereas JS `number` is 53-bit safe integer; use `BigInt` internally and guard `Number.isSafeInteger` (or return `bigint`) in TS.
- **Kotlin `Random(1)` vs JS PRNG**: Test #7 (`geradorRespeitaFiltros`) only asserts filter invariants (not exact numbers), so any seeded or standard PRNG passes it cleanly.
