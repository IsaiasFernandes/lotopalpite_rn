import { darkColors, coresDasLoterias, premioGanhoEscuro, primeiroPlanoEscuro } from '../tokens';
import { LOTERIA_IDS } from '@/core/domain';

function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const razao = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

describe('contraste no tema escuro', () => {
  it.each(LOTERIA_IDS)('%s: primeiro plano >= 4.5:1 sobre surface e background', (id) => {
    for (const fundo of [darkColors.surface, darkColors.background]) {
      expect(razao(primeiroPlanoEscuro[id].forte, fundo)).toBeGreaterThanOrEqual(4.5);
      expect(razao(primeiroPlanoEscuro[id].escuro, fundo)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('prêmio ganho legível e cores originais eram insuficientes', () => {
    expect(razao(premioGanhoEscuro, darkColors.surface)).toBeGreaterThanOrEqual(4.5);
    expect(razao(coresDasLoterias.MEGA_SENA.escuro, darkColors.surface)).toBeLessThan(3);
  });
});
