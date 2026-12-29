import { criarConcurso, criarJogoSalvo, LOTERIAS } from '@/core/domain';

import { contarPremiadosNoUltimo, textoDaRegra, textoDoUltimo } from '../logica';

describe('início', () => {
  it('texto da regra', () => {
    expect(textoDaRegra(LOTERIAS.LOTOMANIA)).toBe('Marque 50 de 100, saem 20');
    expect(textoDaRegra(LOTERIAS.MEGA_SENA)).toBe('Marque de 6 a 20, saem 6 de 60');
  });
  it('último concurso', () => {
    expect(textoDoUltimo(null)).toBe('Sem resultados ainda');
    expect(textoDoUltimo(2700)).toBe('Concurso 2700');
  });
  it('conta premiados só entre jogos válidos para o último concurso', () => {
    const ultimo = criarConcurso({ loteria: 'MEGA_SENA', numero: 10, data: '2024-01-01', dezenas: [1, 2, 3, 4, 5, 6], acumulou: false });
    const premiado = criarJogoSalvo({ id: 1, loteria: 'MEGA_SENA', titulo: 'a', origem: 'MANUAL', dezenas: [1, 2, 3, 4, 5, 6], primeiroConcurso: 10 });
    const futuro = criarJogoSalvo({ id: 2, loteria: 'MEGA_SENA', titulo: 'b', origem: 'MANUAL', dezenas: [1, 2, 3, 4, 5, 6], primeiroConcurso: 11 });
    const errado = criarJogoSalvo({ id: 3, loteria: 'MEGA_SENA', titulo: 'c', origem: 'MANUAL', dezenas: [10, 20, 30, 40, 50, 60], primeiroConcurso: 10 });
    expect(contarPremiadosNoUltimo([premiado, futuro, errado], { MEGA_SENA: ultimo })).toBe(1);
    expect(contarPremiadosNoUltimo([premiado], {})).toBe(0);
  });
});
