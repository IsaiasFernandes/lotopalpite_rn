Status: SUCCESS

# LotoPalpite — UI Porting Specification (React Native 1:1)

---

## 1. Design Tokens

### 1.1 App & Window Metadata
- **App name**: `LotoPalpite` (`app/src/main/res/values/strings.xml:3`)
- **Edge-to-edge**: Enabled (`MainActivity.kt:44`), transparent status bar, no native ActionBar (`themes.xml:3-5`).
- **Dynamic color**: Disabled; palette is fixed brand identity (`Tema.kt:50`).
- **Dark mode**: Follows system `isSystemInDarkTheme()` (`Tema.kt:49`).
- **App startup side-effect**: `LotoPalpiteApp.onCreate()` calls `SyncScheduler.agendar(this)` (`LotoPalpiteApp.kt:19`).

### 1.2 Theme Color Schemes (`core/designsystem/.../Tema.kt:18-34`)
| Token | Light Hex | Dark Hex |
|---|---|---|
| `primary` | `#0F5C7A` | `#7CC4E0` |
| `onPrimary` | `#FFFFFF` | `#062635` |
| `primaryContainer` | `#D7ECF4` | `#1B3A4A` |
| `onPrimaryContainer` | `#0B3E53` | `#D7ECF4` |
| `secondary` | `#A14A04` | `#F5B65A` |
| `onSecondary` | `#FFFFFF` | `#3A2200` |
| `background` | `#F7F8FA` | `#0B1218` |
| `onBackground` | `#111827` | `#E6EDF3` |
| `surface` | `#FFFFFF` | `#121C24` |
| `onSurface` | `#111827` | `#E6EDF3` |
| `onSurfaceVariant` | `#4B5563` | `#9AA8B4` |
| `outline` | `#D1D5DB` | `#2A3A46` |

### 1.3 Per-Lottery Colors (`core/designsystem/.../CoresDoJogo.kt:7-15`)
| Lottery | `forte` (strong, white text >= 4.5:1) | `claro` (light tint) | `escuro` (dark text/icon) |
|---|---|---|---|
| `MEGA_SENA` | `#1F7A4D` | `#DDF1E6` | `#0F3F27` |
| `QUINA` | `#3442A8` | `#E3E6FA` | `#1C2466` |
| `LOTOFACIL` | `#7E2A84` | `#F3E3F4` | `#4A154E` |
| `LOTOMANIA` | `#B34A08` | `#FCE9DA` | `#5E2603` |

### 1.4 Hardcoded Semantic / Accent Colors
| Usage | Background | Foreground / Text | Source |
|---|---|---|---|
| `Bola` (`ACERTO`) | `#F5B65A` | `#3A2200` | `Componentes.kt:30-31,41` |
| `Bola` (`APAGADA`) | `#EEF1F4` | `#4B5563` | `Componentes.kt:42` |
| `LinhaBarra` track / `Movimentacoes` inactive dot | `#EEF1F4` | — | `Estatisticas.kt:233,274` |
| `Atrasos` progress bar fill | `#A14A04` | — | `Estatisticas.kt:189` |
| `Movimentacoes` Lotomania heatmap (levels 0..4) | `0:#F3F4F6`, `1:#FCE9DA`, `2:#F6C9A3`, `3:#E38B4C`, `4:#B34A08` | `0..3:#2B1102`, `4:#FFFFFF` | `Estatisticas.kt:245,252` |
| `AvisoProbabilidade` banner | `#FFF4E0` | `#5C3300` | `Comuns.kt:88` |
| `AvisoCondicional` banner | `#FDECEC` | title `#7A1111`, body `#5B1010` | `Comuns.kt:95-97` |
| `MeusJogos` winning prize status text | — | `#1F7A4D` | `MeusJogos.kt:146` |
| `JogoAbas` unselected tab label | — | `#FFFFFF` @ 85% alpha | `Abas.kt:64` |
| Adaptive app icon background (`icone_fundo`) | `#0F5C7A` | — | `cores_icone.xml:3` |

### 1.5 Typography (`core/designsystem/.../Tema.kt:38-47`)
Runtime uses `FontFamily.Default` (comment specifies Space Grotesk for titles, Inter for body as planned fonts).
- `headlineMedium`: Bold, `24sp`
- `titleLarge`: Bold, `20sp`
- `titleMedium`: Bold, `16sp`
- `bodyMedium`: Regular, `14sp`, tabular numerals (`fontFeatureSettings = "tnum"`)
- `labelLarge`: SemiBold, `15sp`, tabular numerals (`fontFeatureSettings = "tnum"`)
- Other M3 defaults referenced: `titleSmall` (14sp Medium), `bodySmall` (12sp Regular), `labelMedium` (12sp Medium).

### 1.6 Shapes / Radii (`core/designsystem/.../Tema.kt:55-59`)
- `small`: `10dp`
- `medium`: `16dp`
- `large`: `20dp`
- Additional explicit radii: `IconeDoJogo` `14dp`, `Bola` / `Movimentacoes` dots `CircleShape` (50%), `LinhaBarra` pill `50%`, Lotomania heatmap cell `6dp`.

### 1.7 Formatting Helpers
- `formatarDezena(d: Int)`: zero-padded 2 digits (`"01"`, `"00"`, `"99"`) (`Componentes.kt:33`).
- `DATA_BR`: `dd/MM/yyyy` (`Hub.kt:52`).
- `milhar(n: Number)`: integer with `pt-BR` thousands separator (`1.234`) (`Comuns.kt:103`).

---

## 2. Shared Components

### 2.1 Design System (`core/designsystem/.../Componentes.kt`)
- **`Bola(dezena, loteria, estilo = NORMAL, tamanho = 38dp)`** (`Componentes.kt:36-50`):
  - Circular `tamanho × tamanho` container, centered bold text `formatarDezena(dezena)` at `fontSize = tamanho * 0.4` sp.
  - `EstiloBola`: `NORMAL` (`claro` / `escuro`), `CHEIA` (`forte` / `#FFFFFF`), `ACERTO` (`#F5B65A` / `#3A2200`), `APAGADA` (`#EEF1F4` / `#4B5563`).
  - Accessibility `contentDescription`: `"Dezena ${formatarDezena(dezena)}"`.
- **`LinhaDeBolas(dezenas, loteria, tamanho = tamanhoPadrao(loteria), estilo = { NORMAL })`** (`Componentes.kt:55-65`):
  - Wrapping horizontal flex (`FlowRow`), `horizontalGap = 5dp`, `verticalGap = 5dp`.
  - `tamanhoPadrao`: `LOTOMANIA -> 26dp`, `LOTOFACIL -> 30dp`, `MEGA_SENA / QUINA -> 36dp` (`Componentes.kt:67-71`).
- **`IconeDoJogo(loteria, tamanho = 48dp)`** (`Componentes.kt:74-81`):
  - `tamanho × tamanho` square, `borderRadius = 14dp`, bg `loteria.cores.forte`, centered vector icon sized `tamanho * 0.7`.
- **`AvisoSemVinculo`** (`Componentes.kt:85-93`):
  - `bodySmall`, `onSurfaceVariant`.
  - Exact text: `"O LotoPalpite não tem ligação com a Caixa. Os resultados vêm do portal público de loterias."`

### 2.2 Feature Jogo Shared (`feature/jogo/.../Comuns.kt`)
- **`Segmentos(opcoes, selecionado, onEscolher)`** (`Comuns.kt:33-44`):
  - Full-width M3 `SingleChoiceSegmentedButtonRow`, each segment `minHeight = 48dp`.
- **`Contador(rotulo, valor, onMenos, onMais)`** (`Comuns.kt:47-54`):
  - Full-width `Row` (center-vertical): `rotulo` (`flex: 1`, SemiBold), `48×48dp` `OutlinedButton` `"−"` (0 padding), `"$valor"` (Bold, `paddingHorizontal: 12dp`), `48×48dp` `OutlinedButton` `"+"` (0 padding).
- **`Volante(loteria, marcadas, onAlternar)`** (`Comuns.kt:58-84`):
  - Grid of selectable number tiles from `loteria.volante`: **5 columns** for `LOTOFACIL`, **6 columns** for all others (`MEGA_SENA`, `QUINA`, `LOTOMANIA`).
  - Row/col gap `4dp`; incomplete last row padded with empty `weight(1f)` spacers.
  - Each cell: `flex: 1`, `minHeight = 48dp`, radius `shapes.small` (`10dp`), border `1dp`.
    - Selected: bg `loteria.cores.forte`, border `loteria.cores.forte`, text `#FFFFFF`.
    - Unselected: bg `surface`, border `outline`, text `onSurface`.
  - Centered SemiBold `formatarDezena(d)`.
  - Accessibility: `role = Checkbox`, `stateDescription = "marcada" | "desmarcada"`.
- **`AvisoProbabilidade(texto)`** (`Comuns.kt:87-91`):
  - Surface bg `#FFF4E0`, text `#5C3300`, radius `shapes.medium` (`16dp`), padding `12dp`, `bodyMedium`.
- **`AvisoCondicional(texto)`** (`Comuns.kt:94-101`):
  - Surface bg `#FDECEC`, radius `shapes.medium` (`16dp`), padding `12dp`, `Column` gap `4dp`:
    - Title: `"A garantia é condicional"` (Bold, `#7A1111`)
    - Body: `texto` (`bodyMedium`, `#5B1010`).

---

## 3. Navigation (`app/.../MainActivity.kt`, `feature/jogo/.../Navegacao.kt`)

### 3.1 Shell & Bottom Navigation Bar (`MainActivity.kt:50-98`)
- Persistent M3 `Scaffold` with bottom `NavigationBar` visible on **all** routes (including nested `JogoHubRoute` and `JogoAbasRoute`).
- **3 Bottom Tabs (`Destino`)**:
  1. `INICIO` — route `InicioRoute`, label `"Início"`, icon `Icons.Filled.Home`
  2. `MEUS_JOGOS` — route `MeusJogosRoute`, label `"Meus jogos"`, icon `Icons.AutoMirrored.Filled.ListAlt`
  3. `AJUSTES` — route `AjustesRoute`, label `"Ajustes"`, icon `Icons.Filled.Settings`
- **Active tab logic (`selecionado`, `MainActivity.kt:87-90`)**: If current destination is not one of the 3 root tabs (i.e., inside `JogoHubRoute` or `JogoAbasRoute`), **`Início`** stays selected.
- **Tab switching (`irPara`, `MainActivity.kt:92-98`)**: `navigate(d.rota)` with `popUpTo(startDestination) { saveState = true }`, `launchSingleTop = true`, `restoreState = true`.
- **Start destination**: `InicioRoute`.

### 3.2 Route Table
| Route | Params | Transitions Out | Back Behavior |
|---|---|---|---|
| `InicioRoute` | none | Tap lottery card -> `JogoHubRoute(loteria.slugApi)`; Tap `"Ver jogos"` -> switch to `MeusJogosRoute` | System exit |
| `JogoHubRoute` | `loteria: String` (`slugApi`) | Tap shortcut card -> `JogoAbasRoute(loteria, aba.name)` | TopAppBar back & system back -> `popBackStack()` (to `InicioRoute`) |
| `JogoAbasRoute` | `loteria: String`, `aba: String = "RESULTADOS"` (`Aba.name`) | Snackbar `"Ver"` action -> switch to `MeusJogosRoute` | TopAppBar back & system back -> `popBackStack()` (to `JogoHubRoute`) |
| `MeusJogosRoute` | none | none | Tab root |
| `AjustesRoute` | none | Tap `"Atualizar resultados agora"` -> `SyncScheduler.sincronizarAgora(context)` | Tab root |

- `Aba` enum (`Navegacao.kt:17`): `RESULTADOS("Resultados")`, `ESTATISTICAS("Estatísticas")`, `MONTAR("Montar jogos")`.

---

## 4. Screens

### 4.1 Início (`feature/inicio/.../Inicio.kt`)
- **ViewModel (`InicioViewModel`) State (`InicioUi`, `Inicio.kt:54-69`)**:
  - `cartoes: List<CartaoJogo(loteria: Loteria, ultimoConcurso: Int?)>` (default: all 4 lotteries with `null`)
  - `jogosSalvos: Int` (default `0`)
  - `premiadosNoUltimo: Int` (default `0`)
  - Sources: `ConcursoRepository.observarUltimo(loteria)` (all 4) + `JogoRepository.observarJogos()`, checked with `Conferidor.conferir`.
- **Layout & Component Tree (`Inicio.kt:79-121`)**:
  - `LazyVerticalGrid`: **2 fixed columns**, `contentPadding = 16dp`, `horizontalGap = 12dp`, `verticalGap = 12dp`.
  - **Header (span 2)**: `Column(gap 4dp)`
    - `"Escolha um jogo"` (`headlineMedium`)
    - `"Resultados, estatísticas e ferramentas de cada loteria."` (`onSurfaceVariant`)
  - **Lottery Cards (4 items, 2×2 grid)**: `OutlinedCard` (clickable -> `onAbrirJogo(c.loteria)`), `Column(padding 14dp, gap 10dp)`:
    - `IconeDoJogo(c.loteria)` (`48dp`)
    - `c.loteria.nome` (`titleMedium`)
    - Rule text (`bodySmall`, `onSurfaceVariant`):
      - If `min == max`: `"Marque ${min} de ${total}, saem ${sorteadas}"`
      - Else: `"Marque de ${min} a ${max}, saem ${sorteadas} de ${total}"`
    - Latest draw (`labelMedium`, `c.loteria.cores.escuro`): `"Concurso $it"` or `"Sem resultados ainda"` (empty state).
  - **Saved Games Summary Card (span 2)**: `Card` (`containerColor = surface`), `Row(padding 16dp, center-vertical)`:
    - `Column(weight 1)`:
      - `"Seus jogos"` (`titleMedium`)
      - `"${ui.jogosSalvos} jogos salvos · ${ui.premiadosNoUltimo} com prêmio no último concurso"` (`bodySmall`)
    - `Spacer(6dp)` (horizontal padding 12dp total via `Modifier.padding(6.dp)`)
    - `Button(minHeight 48dp)` -> `"Ver jogos"` (triggers `onVerMeusJogos`).
  - **Footer (span 2)**: `AvisoSemVinculo`.
- **Loading/Error states**: No spinner or error state; renders immediately with initial defaults (`"Sem resultados ainda"`, `0`).

---

### 4.2 Jogo Hub (`feature/jogo/.../Hub.kt`)
- **ViewModel (`JogoHubViewModel`) State (`Hub.kt:55-59`)**:
  - `loteria: Loteria` (from `JogoHubRoute.loteria`)
  - `ultimo: StateFlow<Concurso?>` (initial `null`, from `ConcursoRepository.observarUltimo(loteria)`)
- **Layout & Component Tree (`Hub.kt:67-111`)**:
  - `Scaffold` with `TopAppBar`: bg `loteria.cores.forte`, title `loteria.nome` (`#FFFFFF`), back `IconButton` (`Icons.AutoMirrored.Filled.ArrowBack`, contentDescription `"Voltar"`, `#FFFFFF`) -> `onVoltar`.
  - Scrollable `Column(padding 16dp, gap 12dp)`:
    1. **Latest Result `OutlinedCard`** (`padding 16dp, gap 10dp`):
       - `"Último resultado"` (`titleMedium`)
       - If `ultimo == null`: `"Ainda sem resultados. Eles chegam na primeira sincronização."`
       - Else:
         - `"Concurso ${ultimo.numero} · ${ultimo.data (dd/MM/yyyy)}"` (`onSurfaceVariant`)
         - `LinhaDeBolas(ultimo.dezenas, loteria, estilo = CHEIA)`
         - `ultimo.acumulou ? "Acumulou" : "Teve ganhador na faixa principal"` (`onSurfaceVariant`)
    2. **3 Shortcut Cards (`Atalho`)**: `OutlinedCard(minHeight 72dp)`, `Row(padding 14dp, center-vertical, gap 14dp)`, icon tinted `loteria.cores.escuro`, `Column(titleMedium, bodySmall onSurfaceVariant)`:
       - `Icons.AutoMirrored.Filled.ListAlt` | `"Resultados"` | `"Todos os concursos, com filtros"` -> `onAbrir(Aba.RESULTADOS)`
       - `Icons.Filled.BarChart` | `"Estatísticas"` | `"Ranking, atraso, repetidas e movimentações"` -> `onAbrir(Aba.ESTATISTICAS)`
       - `Icons.Filled.AutoAwesome` | `"Montar jogos"` | `"Gerador, fechamento e desdobramento"` -> `onAbrir(Aba.MONTAR)`
    3. **How It Works `OutlinedCard`** (`padding 16dp, gap 8dp`):
       - `"Como funciona"` (`labelLarge`)
       - Long rule text (`Hub.kt:126-128`):
         - `LOTOMANIA`: `"Você marca 50 dezenas de 00 a 99 e são sorteadas 20. Acertar 0 também paga."`
         - Others: `"Você marca de ${min} a ${max} dezenas, de 01 a ${total}, e são sorteadas ${sorteadas}."`
       - `Row(gap 6dp)` of up to 4 `AssistChip`s (`onClick = {}` no-op), sorted by `faixas` key desc: label is `nome` if `k == 0 || nome.any(Char::isDigit)` else `"$nome: $k"`.

---

### 4.3 Jogo Abas Container (`feature/jogo/.../Abas.kt`)
- **State**: Local `aba: Aba` (`rememberSaveable`, initialized from `ResultadosViewModel.abaInicial`), `SnackbarHostState`.
- **Layout (`Abas.kt:42-79`)**:
  - `Scaffold` with `SnackbarHost` and `topBar`:
    - `TopAppBar`: bg `loteria.cores.forte`, title `loteria.nome` (`#FFFFFF`), back icon (`"Voltar"`, `#FFFFFF`) -> `onVoltar`.
    - `PrimaryTabRow`: bg `loteria.cores.forte`, content `#FFFFFF`, white `PrimaryIndicator` (`matchContentSize = true`).
    - 3 `Tab`s (`minHeight 48dp`, selected `#FFFFFF`, unselected `#FFFFFF` 85%): `"Resultados"`, `"Estatísticas"`, `"Montar jogos"`.
  - Body renders active tab (`ResultadosAba`, `EstatisticasAba`, or `MontarAba`).

---

### 4.4 Tab 1: Resultados (`feature/jogo/.../Resultados.kt`)
- **ViewModel (`ResultadosViewModel`) State (`Resultados.kt:46-83`)**:
  - `FiltrosResultados(periodo: Int? = 50, textoDezena: String = "", soAcumulados: Boolean = false, painelAberto: Boolean = false)` (`dezena = textoDezena.trim().toIntOrNull()`)
  - `ResultadosUi(loteria, filtros, concursos: List<Concurso>, totalNoPeriodo: Int)`
  - Actions: `mudarPeriodo(p)`, `mudarDezena(texto)` (digits only, max 2 chars), `alternarAcumulados()`, `alternarPainel()`.
- **Layout & Component Tree (`Resultados.kt:87-147`)**:
  - `LazyColumn(padding 16dp, gap 12dp)`:
    1. **Search/Filter Bar**: `Row(align Bottom, gap 8dp)`:
       - `OutlinedTextField(weight 1, singleLine, numeric keyboard)`: label `"Contém a dezena"`, value `textoDezena` -> `vm.mudarDezena`.
       - `OutlinedButton(minHeight 56dp)` -> `vm.alternarPainel`: `Icons.Filled.FilterList` + `"Filtros"` (`paddingStart 6dp`).
    2. **Collapsible Filter Panel** (shown when `painelAberto == true`): `OutlinedCard`, `Column(padding 14dp, gap 10dp)`:
       - `"Período"` (`labelLarge`)
       - `Segmentos`: `(10, "Últimos 10")`, `(50, "Últimos 50")`, `(null, "Todos")` -> `vm.mudarPeriodo`
       - `Row(minHeight 48dp, center-vertical)`: `"Só concursos que acumularam"` (`weight 1`) + `Switch` -> `vm.alternarAcumulados`.
    3. **Result Count Summary** (`bodySmall`, `onSurfaceVariant`):
       - `"${concursos.size} de ${totalNoPeriodo} concursos"` + optional `" com a dezena ${XX}"` + optional `", só acumulados"`.
    4. **Draw Cards** (`key = numero`): `OutlinedCard`, `Column(padding 14dp, gap 10dp)`:
       - `Row`: `"Concurso ${c.numero}"` (`weight 1`, `titleMedium`) + `c.data (dd/MM/yyyy)` (`onSurfaceVariant`).
       - `LinhaDeBolas(c.dezenas, loteria, estilo = { if (it == filtros.dezena) ACERTO else NORMAL })`.
       - `c.acumulou ? "Acumulou" : "Teve ganhador"` (`onSurfaceVariant`).
    5. **Empty State** (if `concursos.isEmpty()`): `"Nenhum concurso com esses filtros."` (`padding 16dp`).

---

### 4.5 Tab 2: Estatísticas (`feature/jogo/.../Estatisticas.kt`)
- **Available Views (`Visao`, `Estatisticas.kt:65-83`)**:
  - `MAIS_SORTEADOS` (`"Mais sorteados"`), `ATRASADAS` (`"Atrasadas"`), `PARES` (`"Pares e ímpares"`), `COMBINACOES` (`"Combinações repetidas"` — Mega-Sena & Quina only), `REPETIDAS_ANTERIOR` (`"Repetidas do anterior"` — Lotofácil & Lotomania only), `MOLDURA` (`"Moldura e centro"` — Lotofácil only), `MOVIMENTACOES` (`"Movimentações"`).
- **ViewModel (`EstatisticasViewModel`) State (`Estatisticas.kt:85-150`)**:
  - `EscolhasEstatistica(visao = MAIS_SORTEADOS, periodo: Int? = null, topN: Int = 10)`
  - `EstatisticasUi(loteria, escolhas, visoes, conteudo: ConteudoEstatistica)`
  - `ConteudoEstatistica`: `Vazio` | `Ranking(itens)` | `Atrasos(itens)` | `Distribuicao(titulo, descricao, linhas)` | `Combinacoes(linhas)` | `Movimentacoes(concursos, linhas)`.
  - Actions: `escolherVisao(v)`, `escolherPeriodo(p)`, `mudarTop(delta)` (clamped `1..10`).
- **Layout & Component Tree (`Estatisticas.kt:154-282`)**:
  - `LazyColumn(padding 16dp, gap 12dp)`:
    1. **View Selector**: M3 `ExposedDropdownMenuBox` with read-only `OutlinedTextField(label = "Ver", value = escolhas.visao.titulo)` + dropdown of `ui.visoes` -> `vm.escolherVisao`.
    2. **Period Segments** (hidden for `MOVIMENTACOES` and `ATRASADAS`): `Segmentos` with `(10, "Últimos 10")`, `(50, "Últimos 50")`, `(null, "Todos")` -> `vm.escolherPeriodo`.
    3. **Content by `ConteudoEstatistica`**:
       - `Vazio`: `"Ainda sem concursos no aparelho."`
       - `Ranking` (inside `Cartao` = `OutlinedCard`, padding `14dp`, gap `10dp`):
         - `Contador("Mais sorteados · top", topN, -1, +1)`
         - Per item (`LinhaBarra`): `"${i+1}º"` (`width 28dp`), `Bola(dezena, CHEIA, 32dp)`, bar (`height 10dp`, track `#EEF1F4`, fill `loteria.cores.forte`), `"${vezes} vezes"` (`width 96dp`).
       - `Atrasos` (`Cartao`, top 10):
         - `"Há mais tempo sem sair"` (`titleMedium`)
         - Per item (`LinhaBarra`): no left label, `Bola(dezena, NORMAL, 32dp)`, bar fill `#A14A04`, value: `0 -> "saiu no último"`, else `"há ${n} concursos"`.
       - `Distribuicao` (`Cartao`, top 6):
         - Title (`titleMedium`) + description (`bodySmall`, `onSurfaceVariant`):
           - Pares: `"Pares e ímpares"` / `"Como os concursos se dividiram entre dezenas pares e ímpares."`; row label `"${p} par(es), ${imp} ímpar(es)"`
           - Repetidas: `"Repetidas do concurso anterior"` / `"Quantas dezenas de um concurso voltaram a sair no seguinte."`; row label `"${v} repetida(s)"`
           - Moldura: `"Moldura e centro"` / `"A moldura são as 16 dezenas da borda do volante; o centro são as 9 de dentro."`; row label `"${v} na moldura, ${15-v} no centro"`
         - Per row (`LinhaBarra`): left label (`width 150dp`), no ball, bar fill `loteria.cores.forte`, `"${percentual.toInt()}%"`.
       - `Combinacoes` (`Column(gap 10dp)` of `Cartao`s):
         - Mega-Sena: `"Senas repetidas"`, `"Quinas repetidas"`, `"Quadras repetidas"`. Quina: `"Quinas repetidas"`, `"Quadras repetidas"`, `"Ternos repetidas"`.
         - Header `Row`: title (`weight 1`, `titleMedium`) + count (`22sp` Bold, `loteria.cores.forte`).
         - Subtitle (`bodySmall`): `"Exemplo: 01 02 ... saiu ${vezes} vezes."` or `"Nenhuma ${nome_singular_lower} completa saiu duas vezes no período."`
       - `Movimentacoes` (last 10 draws):
         - **Lotomania** (`Cartao`): `"Quantas vezes cada dezena saiu nos últimos 10 concursos."` (`bodySmall`) -> 10×10 grid (`gap 3dp`, cell `weight 1`, `height 30dp`, radius `6dp`, heatmap colors, `11sp` text) -> legend `"Claro: 0 vezes · escuro: 4 ou mais"` (`bodySmall`).
         - **Mega-Sena / Quina / Lotofácil** (`Cartao`): `"Cada linha é uma dezena e cada coluna um dos últimos 10 concursos."` (`bodySmall`) -> horizontally scrollable table:
           - Header: `"Dez."` (`40dp`, `11sp` Bold), 10 draw columns (`28dp`, last 3 digits, `10sp`), `"Total"` (`40dp`, `11sp` Bold).
           - Rows (`height 28dp`): `formatarDezena` (`40dp`, Bold, `cores.escuro`), 10 centered `14dp` circles (`cores.forte` if drawn else `#EEF1F4`), `"${total}"` (`40dp`).
    4. **Footer Disclaimer**: `"Isto descreve o que já saiu. Cada sorteio é independente."` (`bodySmall`, `onSurfaceVariant`).

---

### 4.6 Tab 3: Montar Jogos (`feature/jogo/.../Montar.kt`)
- **ViewModel (`MontarViewModel`) State (`Montar.kt:71-169`)**:
  - `Modo`: `GERADOR("Gerador")`, `FECHAMENTO("Fechamento")`, `DESDOBRAMENTO("Desdobrar")`.
  - `MontarUi(loteria, modo = GERADOR, filtros = Filtros(dezenasPorJogo = loteria.minimoMarcadas), filtrosAbertos = false, gerados = [], marcadas = emptySet(), garantia = first possible, calculando = false, fechamento = null, paraSalvar: ParaSalvar? = null, teimosinha = false)`.
  - `ParaSalvar(titulo, origem: OrigemDoJogo, dezenas, apostas)`.
  - `TEIMOSINHA = 8`.
  - `garantiasPossiveis`: Mega-Sena `[4, 5]`, Quina `[3, 4]`, Lotofácil `[11, 12, 13, 14]`, Lotomania `[16, 17]`.
  - `init` calls `gerar()` immediately.
  - One-shot `salvos` channel emits `"Jogo salvo em Meus jogos"` -> Snackbar with action `"Ver"` -> `onVerMeusJogos()`.
  - `confirmarSalvar()` saves `JogoSalvo` with `primeiroConcurso = (ultimo?.numero ?: 0) + 1`, `quantidadeDeConcursos = if (teimosinha) 8 else 1`.
- **Top Structure (`Montar.kt:173-204`)**:
  - `Column(fillMaxSize)`:
    - `Segmentos` (`padding 16dp`) for the 3 modes -> `vm.escolherModo`.
    - Active mode content (`weight 1`).
    - **Sticky Bottom Bar (only in `GERADOR` mode)**: `Surface(tonalElevation 2dp)` with full-width `Button(padding 16dp H / 10dp V, minHeight 52dp, bg loteria.cores.forte)`: `"Gerar novos jogos"` -> `vm.gerar()`.
- **Mode 1: `GERADOR` (`Montar.kt:207-240`)**:
  - `LazyColumn(padding H 16dp / V 4dp, gap 12dp)`:
    1. **Summary `OutlinedCard`**: `Row(padding 14dp, center-vertical)`:
       - `Column(weight 1)`: `"${f.quantidadeDeJogos} jogos de ${f.dezenasPorJogo} dezenas"` (Bold) + `resumoFiltros(f)` (`bodySmall`, `onSurfaceVariant`, e.g., `"Sem filtro"` or `"Mais sorteadas, últimos 50 · pares equilibrados · sem repetir sorteios"`).
       - `OutlinedButton(minHeight 48dp)`: `"Ajustar"` -> `vm.abrirFiltros(true)`.
    2. `AvisoProbabilidade`: `"Os filtros escolhem as dezenas a partir do histórico. Isso não muda a chance: toda combinação tem a mesma probabilidade de sair no próximo sorteio."`
    3. **Generated Game Cards**: `OutlinedCard`, `Column(padding 14dp, gap 10dp)`:
       - `"JOGO ${i + 1}"` (`labelMedium`)
       - `LinhaDeBolas(jogo.dezenas, loteria)`
       - `Row(center-vertical)`: `"${jogo.pares} pares · ${jogo.impares} ímpares · soma ${jogo.soma}"` (`weight 1`, `bodySmall`) + `OutlinedButton(minHeight 48dp)` `"Salvar"` -> `vm.pedirSalvar(ParaSalvar("Jogo ${i+1} do gerador", GERADOR, dezenas, listOf(dezenas)))`.
- **Mode 2: `FECHAMENTO` (`Montar.kt:299-352`)**:
  - Scrollable `Column(padding H 16dp, bottom 16dp, gap 12dp)`:
    1. `"Você escolhe mais dezenas e o app monta menos jogos do que o desdobramento completo, com uma garantia que só vale numa condição."`
    2. `"Suas dezenas: ${n} marcadas"` (SemiBold)
    3. `Volante(loteria, marcadas, vm::alternarDezena)` (toggling clears `fechamento`)
    4. `"Garantia desejada"` (`labelLarge`) + `Row(gap 8dp)` of `FilterChip(minHeight 48dp)` for `garantiasPossiveis` (label `l.faixas[k] ?: "$k acertos"`) -> `vm.escolherGarantia(k)` (clears `fechamento`).
    5. If `n > l.minimoMarcadas`: `"Desdobramento completo dessas dezenas: ${milhar(total)} jogos."` (`bodySmall`).
    6. Primary `Button(fullWidth, minHeight 52dp, enabled = n > minimoMarcadas && !calculando)`: `calculando ? "Calculando…" : "Montar fechamento"` -> `vm.calcularFechamento()`.
    7. **Result**:
       - `Indisponivel`: `Text(r.motivo)`
       - `Pronto`: `OutlinedCard(padding 14dp, gap 6dp)`:
         - `Row(align Bottom)`: `"${r.apostas.size}"` (`32sp` Bold, `cores.forte`) + `" jogos de ${l.minimoMarcadas} dezenas"`.
         - Origin caption (`bodySmall`): `TABELA -> "Da tabela de fechamentos."`, else `"Calculado no aparelho. Uma tabela pronta costuma usar menos jogos."`.
    8. `AvisoCondicional(ui.garantia.condicao(l, n))`
    9. `Button(fullWidth, minHeight 52dp, enabled = pronto != null)`: `"Salvar fechamento"` -> `vm.pedirSalvar(ParaSalvar("Fechamento de $n dezenas, ${faixa.lowercase()}", FECHAMENTO, marcadas.sorted(), apostas))`.
- **Mode 3: `DESDOBRAMENTO` (`Montar.kt:355-391`)**:
  - Scrollable `Column(padding H 16dp, bottom 16dp, gap 12dp)`:
    1. `"Desdobrar é marcar mais dezenas e jogar todas as combinações possíveis entre elas. Na Caixa, isso é o mesmo que a aposta múltipla."`
    2. `"Suas dezenas: ${n} marcadas"` (SemiBold)
    3. `Volante(loteria, marcadas, vm::alternarDezena)`
    4. If `n <= l.minimoMarcadas`: `"Marque mais de ${l.minimoMarcadas} dezenas para desdobrar."` (returns early).
    5. Else:
       - `OutlinedCard(padding 14dp, gap 6dp)`:
         - `Row(align Bottom)`: `milhar(resumo.totalDeJogos)` (`32sp` Bold, `cores.forte`) + `" jogos de ${l.minimoMarcadas} dezenas"`.
         - `"O custo é o preço da aposta simples vezes ${milhar(resumo.totalDeJogos)}."` (`bodySmall`)
         - First 5 preview games (`bodySmall`): `"${i+1}) 01 · 02 · ..."`
       - Explanation (`bodyMedium`): `"Se as ${l.dezenasSorteadas} dezenas sorteadas estiverem entre as suas ${n}, um dos jogos acerta o prêmio máximo e outros acertam faixas menores. Se não estiverem, todos podem errar juntos."`
       - `Button(fullWidth, minHeight 52dp, enabled = resumo.cabeNoLimite)`: `cabeNoLimite ? "Salvar desdobramento" : "Jogos demais para salvar"` -> `vm.pedirSalvar(ParaSalvar("Desdobramento de $n dezenas", DESDOBRAMENTO, marcadas.sorted(), jogos))`.
- **Modal Bottom Sheet 1: `FolhaFiltros`** (`Montar.kt:255-290`, shown when `filtrosAbertos == true`, dismiss -> `abrirFiltros(false)`):
  - Scrollable `Column(padding H 18dp, bottom 24dp, gap 12dp)`:
    - `"Ajustar o gerador"` (`titleLarge`)
    - `Contador("Quantos jogos", f.quantidadeDeJogos)` (`1..GeradorDeJogos.MAX_JOGOS`)
    - `Contador("Dezenas por jogo", f.dezenasPorJogo)` (`l.minimoMarcadas..l.maximoMarcadas`)
    - Hint (`bodySmall`): `min == max` -> `"Na ${l.nome} o jogo é sempre de ${min} dezenas."`; else `"Na ${l.nome} cada jogo pode ter de ${min} a ${max} dezenas."`
    - `"Base no histórico"` (`labelLarge`) + 2×2 grid (`gap 8dp`) of `FilterChip(weight 1, minHeight 48dp)`: `"Sem filtro"`, `"Mais sorteadas"`, `"Menos sorteadas"`, `"Misturar"`.
    - `"Período"` (`labelLarge`) + `Segmentos`: `(50, "Últimos 50")`, `(100, "Últimos 100")`, `(null, "Todos")`.
    - `Switch` row (`minHeight 48dp`): `"Equilibrar pares e ímpares"`
    - `Switch` row (`minHeight 48dp`): `"Evitar combinações que já saíram"`
    - `Button(fullWidth, minHeight 52dp)`: `"Aplicar e gerar"` -> `vm.gerar()` (closes sheet).
- **Modal Bottom Sheet 2: `FolhaSalvar`** (`Montar.kt:394-408`, shown when `paraSalvar != null`, dismiss -> `cancelarSalvar()`):
  - `Column(padding H 18dp, bottom 24dp, gap 14dp)`:
    - `"Salvar em Meus jogos"` (`titleLarge`)
    - `item.titulo` (`bodySmall`)
    - `LinhaDeBolas(item.dezenas, loteria)`
    - `"Conferir em"` (`labelLarge`)
    - `Row(gap 8dp)` of 2 `FilterChip(minHeight 48dp)`: `"Próximo concurso"` (selected when `!teimosinha`), `"Teimosinha: 8 concursos"` (selected when `teimosinha`) -> `vm.alternarTeimosinha()`.
    - `Row(gap 10dp)`: `OutlinedButton(weight 1, minHeight 52dp)` `"Cancelar"` -> `vm.cancelarSalvar()`, `Button(weight 1, minHeight 52dp)` `"Salvar"` -> `vm.confirmarSalvar()`.

---

### 4.7 Meus Jogos (`feature/meusjogos/.../MeusJogos.kt`)
- **ViewModel (`MeusJogosViewModel`) State (`MeusJogos.kt:61-95`)**:
  - `MeusJogosUi(filtro: Loteria? = null, itens: List<ItemJogo> = emptyList())`
  - `ItemJogo(jogo: JogoSalvo, conferido: Concurso?, melhorAcerto: Int, faixas: List<String>, vezesNoHistorico: Int, concursosNoHistorico: Int)`
  - Evaluates against last `HISTORICO = 200` draws per lottery.
  - Actions: `filtrar(l: Loteria?)`, `remover(id: Long)` -> `JogoRepository.remover(id)`.
- **Layout & Component Tree (`MeusJogos.kt:104-157`)**:
  - `LazyColumn(padding 16dp, gap 14dp)`:
    1. **Header**: `Column(gap 4dp)`:
       - `"Meus jogos"` (`headlineMedium`)
       - `"Ficam salvos só neste celular e são conferidos sozinhos a cada sorteio."` (`onSurfaceVariant`)
    2. **Lottery Filter Chips**: horizontally scrollable `Row(gap 6dp)` of `FilterChip(minHeight 48dp)`: `"Todos"` (`null`) + each `Loteria.nome` -> `onFiltrar`.
    3. **Saved Game Cards (`CartaoJogo`, `key = jogo.id`)**: `OutlinedCard`, `Column(padding 14dp, gap 10dp)`:
       - `Row(center-vertical)`:
         - `AssistChip(onClick = {})`: `l.nome`, bg `l.cores.claro`, text `l.cores.escuro`.
         - `j.titulo` (`weight 1`, `paddingStart 8dp`, `bodySmall`).
         - `TextButton(minHeight 48dp)`: `"Remover"` -> `onRemover(j.id)` (immediate delete, no confirmation dialog).
       - `LinhaDeBolas(j.dezenas, l, estilo = { if (it in sorteadas) ACERTO else APAGADA })`.
       - **Check Status (`titleSmall`, color `#1F7A4D` if `faixas.isNotEmpty()` else `onSurface`)**:
         - `conferido == null`: `"Aguardando o concurso ${j.primeiroConcurso}"`
         - `faixas.isNotEmpty()`: `"Concurso ${conf.numero}: ${melhorAcerto} acertos, ${faixas.distinct().joinToString()}"`
         - else: `"Concurso ${conf.numero}: ${melhorAcerto} acertos, sem prêmio"`
       - If `j.apostas.size > 1`: `"${j.apostas.size} apostas"` (`bodySmall`).
       - Historical backtest (`bodySmall`, `onSurfaceVariant`): `"Nos últimos ${concursosNoHistorico} concursos, teria premiado ${vezesNoHistorico} vezes."`
    4. **Empty State**: `"Nenhum jogo salvo aqui ainda. Use Montar jogos e toque em Salvar."` (`padding 8dp`).

---

### 4.8 Ajustes (`feature/ajustes/.../Ajustes.kt`)
- **State**: Local `aberto: String?` (`rememberSaveable`, values: `null`, `"prob"`, `"dados"`). No ViewModel.
- **Layout & Component Tree (`Ajustes.kt:36-67`)**:
  - Scrollable `Column(padding 16dp, gap 14dp)`:
    - `"Ajustes"` (`headlineMedium`)
    - `OutlinedCard(fullWidth)` containing 3 `ListItem(minHeight 64dp)` rows separated by `HorizontalDivider`:
      1. **Title**: `"Atualizar resultados agora"` | **Subtitle**: `"Busca os concursos novos das 4 loterias"` -> calls `onAtualizarAgora` (`SyncScheduler.sincronizarAgora`).
      2. **Title**: `"Sobre as probabilidades"` | **Subtitle**: `"Por que estatística não aumenta a chance"` -> toggles `aberto == "prob"`.
         - Expanded content (`padding 16dp`): `"Cada sorteio é independente e todas as combinações têm a mesma chance. Na Mega-Sena, uma aposta simples acerta a sena com chance de 1 em 50.063.860. As estatísticas do app descrevem o que já saiu; nenhuma dezena fica mais provável por estar atrasada ou por sair muito."`
      3. **Title**: `"De onde vêm os dados"` | **Subtitle**: `"Resultados públicos e aviso legal"` -> toggles `aberto == "dados"`.
         - Expanded content: `AvisoSemVinculo(padding 16dp)`.

---

## 5. Icons (Vector Path Data)

### 5.1 App Launcher Icon (`app/src/main/res/drawable/ic_launcher_foreground.xml:3-12`)
- **Adaptive Background**: solid `#0F5C7A` (`cores_icone.xml:3`)
- **Foreground**: `width="108"`, `height="108"`, `viewBox="0 0 108 108"`, group `translate(28, 28)`:
  - `#7CC4E0`: `M9,30h9v16h-9z`
  - `#D7ECF4`: `M21.5,20h9v26h-9z`
  - `#7CC4E0`: `M34,26h9v20h-9z`
  - `#F5B65A`: `M26,9m-6,0a6,6 0,1 1,12 0a6,6 0,1 1,-12 0`

### 5.2 Lottery Icons (all 4 share identical placeholder geometry)
Files: `core/designsystem/src/main/res/drawable/ic_loteria_{megasena,quina,lotofacil,lotomania}.xml:4-10`.
Rendered inside `IconeDoJogo` (`48×48dp`, `borderRadius 14dp`, bg `loteria.cores.forte`, icon `70%` = `33.6dp`).
- **Canvas**: `width="30"`, `height="30"`, `viewBox="0 0 30 30"`
- **Paths**:
  - `#FFFFFFFF`: `M10,11m-6,0a6,6 0,1 1,12 0a6,6 0,1 1,-12 0`
  - `#BFFFFFFF` (`rgba(255,255,255,0.75)`): `M20,11m-6,0a6,6 0,1 1,12 0a6,6 0,1 1,-12 0`
  - `#FFF5B65A`: `M15,20m-6,0a6,6 0,1 1,12 0a6,6 0,1 1,-12 0`

### 5.3 Material Icons Used
- `Home` (Bottom bar: Início)
- `ListAlt` (Bottom bar: Meus jogos; Hub: Resultados)
- `Settings` (Bottom bar: Ajustes)
- `ArrowBack` (Hub & Abas TopAppBar)
- `BarChart` (Hub: Estatísticas)
- `AutoAwesome` (Hub: Montar jogos)
- `FilterList` (Resultados: Filtros button)

---

## Key Findings & Open Risks
- **Lottery domain values needed from `core/domain`** (out of scope here): `Loteria.nome`, `slugApi`, `minimoMarcadas`, `maximoMarcadas`, `totalDezenas`, `dezenasSorteadas`, `volante`, `faixas`, `GeradorDeJogos.MAX_JOGOS`, and `Garantia.condicao(l, n)` strings.
- **No confirmation dialog on delete**: `MeusJogos` `"Remover"` immediately deletes the saved game (`MeusJogos.kt:135`).
- **No loading/error UI states**: All screens rely on reactive flows with empty defaults (`"Sem resultados ainda"`, `"Ainda sem concursos no aparelho."`); only `Montar -> Fechamento` has a `calculando` button state (`"Calculando…"`).
- **Placeholder icons**: All 4 `ic_loteria_*.xml` drawables are currently identical 3-ball vectors differentiated only by `IconeDoJogo`'s per-lottery background color (`CoresDoJogo.kt:18-24`).
