# LotoPalpite RN: ferramentas, arquitetura e por quê

Este documento explica cada escolha do projeto, pensando em quem está aprendendo
React Native. Leia na ordem: primeiro o "mapa", depois as ferramentas, depois o
caminho de um dado do servidor até a tela.

---

## 1. O mapa do projeto

```
src/
  app/                  ← rotas (cada arquivo = uma tela navegável)
  features/             ← o que o usuário vê, separado por funcionalidade
    inicio/ jogo/ meus-jogos/ ajustes/
  core/
    domain/             ← regras das loterias (TypeScript puro, testável)
    data/               ← repositórios, sync, hooks de dados para as telas
    database/           ← SQLite com Drizzle (tabelas e migrações)
    network/            ← chamadas à API da Caixa, validadas com Zod
    designsystem/       ← cores, fontes, bolas de dezena, ícones, botões
drizzle/                ← migrações SQL geradas automaticamente
docs/                   ← specs, contrato de arquitetura e este guia
```

**Regra de ouro: dependências só apontam para baixo.**

```
app → features → core/data → core/database, core/network → core/domain
                        ↘ core/designsystem ↗
```

- `domain` não conhece React, Expo nem banco. É só lógica: "quantos acertos este
  jogo teve?", "quais dezenas estão mais atrasadas?". Por isso é fácil de testar
  e dá para reaproveitar até num servidor Node, se um dia precisar.
- `features` nunca fala com o banco ou a rede diretamente; usa os hooks de
  `core/data` (`useConcursos`, `useSalvarJogo`…). Se amanhã trocarmos SQLite por
  outra coisa, nenhuma tela muda.

Isso é a mesma **Clean Architecture** do app Kotlin original (que tinha módulos
Gradle `core:domain`, `core:data`, `feature:*`). Em RN as empresas costumam fazer
igual, só que com pastas em vez de módulos. O nome que você vai ver por aí é
**feature-based folders** (ou "feature-sliced").

---

## 2. As ferramentas, uma a uma

### Expo (SDK 58) — a plataforma
**O que é:** um conjunto de ferramentas e bibliotecas em cima do React Native.
**Por quê:** é o jeito recomendado pela própria equipe do React Native para
começar um app novo. Você não precisa abrir Android Studio nem Xcode para
desenvolver: roda no celular com o app **Expo Go** ou com um *development build*.
**No Kotlin era:** o Android Studio + Gradle + SDK do Android.
**Conceito importante — CNG (Continuous Native Generation):** as pastas `android/`
e `ios/` são *geradas* a partir do `app.json`. Você não edita código nativo à mão;
configura plugins no `app.json`.

### TypeScript (strict) — a linguagem
**Por quê:** JavaScript com tipos. Pega erros antes de rodar (como o compilador do
Kotlin fazia). `strict: true` no `tsconfig.json` liga todas as verificações.
Praticamente toda empresa que usa RN hoje usa TypeScript.
**Comando:** `npm run typecheck`.

### Expo Router — navegação
**O que é:** navegação baseada em arquivos (igual Next.js na web).
**Por quê:** a estrutura de pastas *é* o mapa de telas. Deep links (abrir o app
direto em `/jogo/megasena/resultados`) funcionam de graça.
**No Kotlin era:** Navigation Compose com `NavHost` e rotas.
**Como ler:**
- `src/app/_layout.tsx` — envolve o app todo (providers).
- `src/app/(tabs)/_layout.tsx` — a barra de baixo (Início, Meus jogos, Ajustes).
  Parênteses `(tabs)` = grupo que não aparece na URL.
- `src/app/(tabs)/jogo/[loteria]/[aba].tsx` — colchetes = parâmetro. A URL
  `/jogo/quina/estatisticas` vira `loteria="quina"`, `aba="estatisticas"`,
  lidos com `useLocalSearchParams()`.

Os arquivos de rota são finos: só pegam os parâmetros e renderizam a tela que
mora em `src/features/`. Assim as telas não ficam presas ao roteador.

### TanStack Query (React Query) — estado do servidor/banco
**O que é:** biblioteca para buscar, guardar em cache e atualizar dados.
**Por quê:** resolve sozinha loading, erro, cache, "recarregar quando algo
mudou". É o padrão de mercado para dados assíncronos em React e React Native.
**No Kotlin era:** `Flow` + `StateFlow` no ViewModel.
**Como funciona aqui** (`src/core/data/hooks.ts`):
```ts
const { data, isLoading, error } = useConcursos('MEGA_SENA');
```
Quando você salva um jogo (`useSalvarJogo`), a mutation **invalida** a chave
`chavesDeQuery.jogos()`, e toda tela que mostra jogos se atualiza sozinha.

### Zustand — estado de UI compartilhado
**O que é:** uma "store" global minúscula (sem boilerplate como Redux).
**Por quê:** para estado que não vem do banco mas é compartilhado entre vários
componentes. Ex.: as dezenas marcadas na aba **Montar jogos**
(`src/features/jogo/montar/store.ts`) e o status do sync.
**Regra prática:**
| Tipo de estado | Ferramenta |
|---|---|
| Veio do banco/API | TanStack Query |
| UI compartilhada entre componentes | Zustand |
| UI de um componente só | `useState` |

### expo-sqlite + Drizzle ORM — banco local
**O que é:** `expo-sqlite` é o SQLite no aparelho; Drizzle é um ORM em TypeScript
por cima dele.
**Por quê:** o app funciona offline (o histórico de concursos fica no aparelho).
Drizzle dá consultas tipadas: se você errar o nome de uma coluna, o TypeScript
avisa. É leve e virou o ORM preferido em projetos TS modernos.
**No Kotlin era:** Room (`@Entity`, `@Dao`).
**Arquivos:**
- `src/core/database/schema.ts` — as tabelas (`concurso`, `jogo_salvo`).
- `drizzle/` — migrações SQL geradas por `npm run db:generate` (drizzle-kit).
  Nunca edite à mão: mude o schema e gere de novo.
- `babel.config.js` + `metro.config.js` — permitem importar arquivos `.sql`
  no bundle (é assim que as migrações vão junto com o app).

### Zod — validação da API
**O que é:** descreve o formato esperado de um JSON e valida em tempo de execução.
**Por quê:** o TypeScript só confia no que você diz; a API da Caixa pode mudar
sem aviso. Zod confere de verdade e, se vier algo estranho, o sync falha de forma
controlada em vez de quebrar o app.
**No Kotlin era:** `kotlinx.serialization`.
**Arquivo:** `src/core/network/schemas.ts`. Os JSONs reais da Caixa estão em
`src/core/network/__tests__/fixtures/` para os testes.

### fetch — HTTP
**Por quê:** já vem no React Native; para uma API simples não precisa de Axios.
Usamos `AbortController` para timeout de 20 s (`src/core/network/caixa-api.ts`).
**No Kotlin era:** Retrofit + OkHttp.

### expo-background-task + expo-task-manager — sync em segundo plano
**Por quê:** atualizar resultados a cada 12 h mesmo com o app fechado.
**No Kotlin era:** WorkManager.
**Atenção:** a tarefa é definida no topo do módulo (`src/core/data/sync.ts`),
fora de componentes, porque o sistema pode acordá-la sem abrir telas. Não roda
no Expo Go do mesmo jeito que num build real; teste num development build.

### react-native-svg — ícones
Os ícones são caminhos vetoriais desenhados com `<Svg><Path d="…"/></Svg>`: o do
app usa os `pathData` do Android e o das loterias recria o trevo oficial da Caixa.

### StyleSheet + tokens — estilo
**Por quê:** o `StyleSheet` nativo do RN, sem biblioteca extra. As cores do tema
claro/escuro e de cada loteria ficam em `src/core/designsystem/tokens.ts`, e
`useTheme()` escolhe pelo tema do sistema.
**Alternativas que você vai ver em empresas:** NativeWind (Tailwind no RN),
Tamagui, Unistyles. Começar com StyleSheet ensina a base que todas usam.

### Jest + jest-expo + Testing Library — testes
- **Jest:** executor de testes. `npm test`.
- **jest-expo:** preset que configura o Jest para Expo/RN.
- **@testing-library/react-native:** testa componentes do ponto de vista do
  usuário ("existe um botão escrito *Gerar*?") em vez de detalhes internos.
Onde há testes: domínio (os 13 casos do app Kotlin e mais), rede (JSON real da
Caixa), dados (sync com fetch falso), lógica das telas e componentes.

### ESLint (eslint-config-expo) — qualidade
Aponta erros comuns (ex.: regra dos hooks). `npx @expo/agent-cli lint`.

### EAS (Expo Application Services) — build e publicação (próximo passo)
`eas build` gera o APK/AAB na nuvem; `eas submit` manda para a Play Store;
`eas update` envia correções JS direto para o celular do usuário, sem nova versão
na loja. Ainda não configurado.

---

## 3. O caminho de um dado: da Caixa até a tela

```
API da Caixa ──fetch──▶ network/caixa-api.ts
                         │  Zod valida (schemas.ts), mapper converte
                         ▼  "15/12/2026" → "2026-12-15", 1234.56 (reais) → 123456 centavos
                       data/repositories.ts  sincronizar()
                         │  grava com Drizzle
                         ▼
                       database (SQLite no aparelho)
                         ▲
                         │  observarConcursos()
                       data/hooks.ts  useConcursos('MEGA_SENA')   ← TanStack Query (cache)
                         ▲
                         │
                       features/jogo/resultados/ResultadosAba.tsx  ← desenha a lista
                         │  e usa domain/ para estatísticas e conferência
```

Quem dispara o sync: o `DataProvider` (primeira abertura, banco vazio → últimos
100 concursos de cada jogo), a tarefa em segundo plano (12 h) e o botão
"Atualizar resultados agora" em Ajustes.

---

## 4. Comandos do dia a dia

```bash
npm install            # instala dependências
npx expo start         # sobe o servidor; leia o QR code com o Expo Go
npm test               # testes
npm run typecheck      # erros de tipo
npx @expo/agent-cli lint
npm run db:generate    # depois de mudar src/core/database/schema.ts
npx @expo/agent-cli install <pacote>   # instala com versão compatível com o SDK
```

## 5. Sugestão de roteiro de estudo

1. `src/core/domain/` + seus testes: TypeScript puro, sem React.
2. `src/core/designsystem/components/`: componentes, props, `StyleSheet`.
3. `src/app/`: como o Expo Router vira navegação.
4. `src/features/inicio/InicioScreen.tsx`: uma tela simples com `FlatList`.
5. `src/core/data/hooks.ts`: TanStack Query na prática.
6. `src/features/jogo/montar/`: a tela mais complexa (Zustand + cálculo pesado
   fora do render).
