# Contrato de arquitetura (para todos os agentes)

Réplica em React Native (Expo SDK 58, TypeScript strict) do app Android em
`/home/isaias/Documentos/lotopalpite`. Specs: `docs/spec-dominio.md` e `docs/spec-ui.md`.
Textos da UI em português, iguais ao original. Alias `@/` = `src/`.

## Camadas (dependências só apontam para baixo)

```
src/app/                 rotas do Expo Router (só telas finas: importam de features/)
src/features/<f>/        telas, componentes e hooks de cada feature
                         inicio | jogo | meus-jogos | ajustes
src/core/designsystem/   tokens (cores claro/escuro, cores por loteria, tipografia, raios),
                         useTheme(), componentes compartilhados, ícones SVG
src/core/data/           repositórios (implementam interfaces do domínio), hooks TanStack
                         Query (queries/mutations), sync + tarefa em background
src/core/database/       Drizzle ORM sobre expo-sqlite: schema, cliente, migrações
src/core/network/        cliente da API da Caixa com fetch + validação Zod
src/core/domain/         TypeScript puro, sem React/Expo: modelos, regras dos 4 jogos,
                         estatísticas, gerador, desdobramento, fechamento, conferência
```

Regras:
- `core/domain` não importa nada de fora dele.
- `features/*` importa `core/domain`, `core/designsystem` e os hooks de `core/data`
  (nunca `core/database` ou `core/network` diretamente).
- Estado de servidor/banco: TanStack Query. Estado de UI que cruza telas
  (ex.: dezenas marcadas no Montar): Zustand. Estado local: useState.
- Testes: Jest (`jest-expo`), arquivos `__tests__/*.test.ts(x)` junto do código.
- Antes de entregar: `npm run typecheck` e `npm test` sem erros.
- Pacotes novos só com `npx @expo/agent-cli install <pkg>`.

## API pública de `@/core/data` (contrato entre dados e telas)

```ts
// src/core/data/index.ts exporta exatamente:
export function DataProvider(props: { children: React.ReactNode }): JSX.Element;
//  roda as migrações Drizzle (mostra splash/loading até terminar), dispara o
//  primeiro sync se o banco estiver vazio e registra a tarefa de background (12 h).
export function useConcursos(loteria: LoteriaId, limite?: number | null): UseQueryResult<Concurso[]>; // mais novo primeiro
export function useUltimoConcurso(loteria: LoteriaId): UseQueryResult<Concurso | null>;
export function useJogosSalvos(loteria?: LoteriaId | null): UseQueryResult<JogoSalvo[]>;
export function useSalvarJogo(): UseMutationResult<number, Error, JogoSalvo>;
export function useRemoverJogo(): UseMutationResult<void, Error, number>;
export function useSincronizar(): UseMutationResult<ResultadoSync[], Error, LoteriaId | undefined>; // undefined = todas
export function useStatusSync(): { sincronizando: boolean; ultimaSyncEpochMs: number | null };
export const chavesDeQuery: { concursos(l: LoteriaId): unknown[]; ultimo(l: LoteriaId): unknown[]; jogos(l?: LoteriaId | null): unknown[] };
```
Mutations invalidam as queries afetadas. Conferência dos jogos é calculada na tela
com o `Conferidor` do domínio a partir de `useConcursos`.
