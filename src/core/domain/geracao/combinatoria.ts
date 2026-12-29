const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

export function binomialGrande(n: number, k: number): bigint {
  if (k < 0 || k > n) return 0n;
  const kk = Math.min(k, n - k);
  let r = 1n;
  for (let i = 1; i <= kk; i++) {
    r = (r * BigInt(n - kk + i)) / BigInt(i);
  }
  return r;
}

export function binomial(n: number, k: number): number {
  const resultado = binomialGrande(n, k);
  if (resultado > MAX_SAFE_BIGINT) {
    throw new RangeError(`Overflow em binomial(${n}, ${k}).`);
  }
  return Number(resultado);
}

export function* combinacoes<T>(itens: readonly T[], k: number): Generator<T[], void, undefined> {
  const n = itens.length;
  if (k < 0 || k > n) return;

  const idx: number[] = [];
  for (let i = 0; i < k; i++) {
    idx.push(i);
  }

  while (true) {
    yield idx.map((i) => itens[i]);
    let t = k - 1;
    while (t >= 0 && idx[t] === n - k + t) {
      t--;
    }
    if (t < 0) break;
    idx[t]++;
    for (let u = t + 1; u < k; u++) {
      idx[u] = idx[u - 1] + 1;
    }
  }
}

export const Combinatoria = Object.freeze({
  binomial,
  binomialGrande,
  combinacoes,
});
