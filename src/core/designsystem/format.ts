export function formatarDezena(d: number): string {
  return String(d).padStart(2, '0');
}

/** Inteiro com separador de milhar pt-BR (1.234). */
export function milhar(n: number | bigint): string {
  return (typeof n === 'bigint' ? n : Math.trunc(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** dd/MM/yyyy a partir de Date. */
export function formatarDataBR(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}
