// Aleatoriedade injetável: os testes passam um gerador previsível.
export const shuffle = (arr, rng = Math.random) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const pickSome = (arr, n, rng = Math.random) => shuffle(arr, rng).slice(0, n);
export const pickOne = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];
// Gerador determinístico simples (mulberry32) para testes e reprodutibilidade.
export const seeded = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
