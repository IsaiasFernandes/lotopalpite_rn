export {
  LOTERIAS,
  LOTERIA_IDS,
  TODAS_LOTERIAS,
  dezenaValida,
  doSlug,
  quantidadeValida,
  resolverLoteria,
  type LoteriaConfig,
  type LoteriaId,
  type LoteriaRef,
  type LoteriaSlug,
} from './model/loteria';

export {
  criarConcurso,
  validarConcurso,
  type Concurso,
  type NovoConcursoInput,
  type Premiacao,
  type ProximoConcurso,
} from './model/concurso';

export {
  criarJogoSalvo,
  estaPremiado,
  ultimoConcurso,
  valeParaConcurso,
  type Conferencia,
  type JogoSalvo,
  type NovoJogoSalvoInput,
  type OrigemDoJogo,
} from './model/jogo-salvo';

export {
  Combinatoria,
  binomial,
  binomialGrande,
  combinacoes,
} from './geracao/combinatoria';

export {
  Estatisticas,
  MOLDURA_LOTOFACIL,
  atrasos,
  combinacoesRepetidas,
  frequencias,
  maisSorteados,
  moldura,
  movimentacoes,
  pares,
  repetidasDoAnterior,
  type Atraso,
  type CombinacaoRepetida,
  type Fatia,
  type Frequencia,
  type LinhaMovimentacao,
} from './estatisticas/estatisticas';

export {
  Desdobramento,
  LIMITE_DE_JOGOS,
  jogos,
  resumir,
  type DesdobramentoResumo,
} from './geracao/desdobramento';

export {
  Fechador,
  Guloso,
  MAX_SUBCONJUNTOS,
  MAX_TRABALHO_POR_PASSO,
  TABELA_DE_FECHAMENTOS_VAZIA,
  Verificador,
  condicaoDaGarantia,
  type Garantia,
  type OrigemFechamento,
  type ResultadoFechamento,
  type TabelaDeFechamentos,
} from './geracao/fechamento';

export {
  GeradorDeJogos,
  MAX_JOGOS,
  TENTATIVAS_POR_JOGO,
  criarRng,
  gerarJogos,
  paridadeEquilibrada,
  type BaseGeracao,
  type FiltrosGeracao,
  type GeradorAleatorio,
  type JogoGerado,
} from './geracao/gerador-de-jogos';

export {
  Conferidor,
  acertos,
  conferir,
  conferirPeriodo,
  faixa,
  vezesQueTeriaPremiado,
} from './conferencia/conferidor';

export {
  type ConcursoRepository,
  type JogoRepository,
  type ResultadoSync,
} from './repository/repositorios';
