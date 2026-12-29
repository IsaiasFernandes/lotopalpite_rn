import { criarConcurso, criarJogoSalvo } from '@/core/domain';

import { TAMANHO_DO_LOTE, chaveDoHistorico, contarLote, montarItens, textoDaConferencia, textoDoHistorico } from '../logica';

const c = (numero: number, dezenas: number[]) =>
  criarConcurso({ loteria: 'MEGA_SENA', numero, data: '2024-01-01', dezenas, acumulou: false });

describe('meus jogos', () => {
  const jogo = criarJogoSalvo({ id: 1, loteria: 'MEGA_SENA', titulo: 't', origem: 'MANUAL', dezenas: [1, 2, 3, 4, 5, 6], primeiroConcurso: 2 });

  it('aguardando quando ainda não há concurso', () => {
    const [i] = montarItens([jogo], { MEGA_SENA: [c(1, [1, 2, 3, 4, 5, 6])] });
    expect(textoDaConferencia(i)).toBe('Aguardando o concurso 2');
    expect(i.conferido).toBeNull();
  });

  it('confere o concurso e conta o histórico', () => {
    const [i] = montarItens([jogo], { MEGA_SENA: [c(2, [1, 2, 3, 4, 9, 10]), c(1, [1, 2, 3, 4, 5, 6])] });
    expect(textoDaConferencia(i)).toBe('Concurso 2: 4 acertos, Quadra');
    expect(i.vezesNoHistorico).toBe(2);
    expect(textoDoHistorico(i)).toBe('Nos últimos 2 concursos, teria premiado 2 vezes.');
  });

  it('sem prêmio', () => {
    const [i] = montarItens([jogo], { MEGA_SENA: [c(2, [10, 20, 30, 40, 50, 60])] });
    expect(textoDaConferencia(i)).toBe('Concurso 2: 0 acertos, sem prêmio');
  });
});

describe('backtest em lotes', () => {
  const jogo = criarJogoSalvo({ id: 9, loteria: 'MEGA_SENA', titulo: 't', origem: 'MANUAL', dezenas: [1, 2, 3, 4, 5, 6], primeiroConcurso: 1 });
  const hist = Array.from({ length: 50 }, (_, i) => c(50 - i, i % 2 === 0 ? [1, 2, 3, 4, 5, 6] : [10, 20, 30, 40, 50, 60]));

  it('soma dos lotes é igual à contagem total', () => {
    let soma = 0;
    for (let i = 0; i < hist.length; i += TAMANHO_DO_LOTE) soma += contarLote(jogo, hist, i);
    expect(soma).toBe(25);
  });
  it('itens ficam null enquanto o backtest não terminou', () => {
    const [i] = montarItens([jogo], { MEGA_SENA: hist }, () => null);
    expect(i.vezesNoHistorico).toBeNull();
    expect(textoDoHistorico(i)).toBe('Conferindo os últimos 50 concursos…');
  });
  it('chave do cache muda com o último concurso', () => {
    expect(chaveDoHistorico(jogo, hist)).not.toBe(chaveDoHistorico(jogo, hist.slice(1)));
  });
});
