// Side-effect import obrigatório no barrel para registrar a tarefa do TaskManager no startup
// (imports nomeados em hooks/provider podem ser lazy com babel-preset-expo).
import './sync';

export {
  chavesDeQuery,
  useConcursos,
  useJogosSalvos,
  useRemoverJogo,
  useSalvarJogo,
  useSincronizar,
  useStatusSync,
  useUltimoConcurso,
} from './hooks';
export { DataProvider } from './provider';
