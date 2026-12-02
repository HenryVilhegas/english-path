// Normalização e comparação de respostas em inglês. Sem DOM: testável em Node.
const CONTRACTIONS = {
  "i'm": "i am", "you're": "you are", "he's": "he is", "she's": "she is", "it's": "it is", "we're": "we are", "they're": "they are",
  "i've": "i have", "you've": "you have", "we've": "we have", "they've": "they have",
  "i'll": "i will", "you'll": "you will", "he'll": "he will", "she'll": "she will", "it'll": "it will", "we'll": "we will", "they'll": "they will",
  "i'd": "i would", "you'd": "you would", "he'd": "he would", "she'd": "she would", "we'd": "we would", "they'd": "they would",
  "don't": "do not", "doesn't": "does not", "didn't": "did not", "can't": "can not", "cannot": "can not", "won't": "will not",
  "isn't": "is not", "aren't": "are not", "wasn't": "was not", "weren't": "were not", "haven't": "have not", "hasn't": "has not",
  "hadn't": "had not", "wouldn't": "would not", "couldn't": "could not", "shouldn't": "should not", "mustn't": "must not",
  "let's": "let us", "that's": "that is", "what's": "what is", "there's": "there is", "here's": "here is", "who's": "who is",
  "where's": "where is", "how's": "how is", "name's": "name is",
  "dunno": "do not know", "gonna": "going to", "wanna": "want to", "gotta": "got to", "kinda": "kind of", "lemme": "let me", "gimme": "give me",
};
const CONTR_RE = new RegExp(`\\b(${Object.keys(CONTRACTIONS).map((k) => k.replace("'", "'")).join("|")})\\b`, "gi");

export const expandContractions = (s) => String(s).replace(/[‘’`´]/g, "'").replace(CONTR_RE, (m) => CONTRACTIONS[m.toLowerCase()]);

/** Blocos (tiles) de uma frase: sem pontuação, separados por espaço. */
export const tilesOf = (s) => String(s).replace(/[.,!?;:"“”]/g, "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);

/** Forma canônica para comparar: minúsculas, contrações expandidas, só letras/números. */
export const norm = (s) => expandContractions(String(s).toLowerCase())
  .replace(/[^a-z0-9à-ú' ]+/g, " ").replace(/\s+/g, " ").trim();

export const words = (s) => norm(s).split(" ").filter(Boolean);

export const levenshtein = (a, b) => {
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
};

/** Resposta digitada: exata (normalizada) ou com pequeno erro de digitação (tolerância cresce com o tamanho). */
export const checkTyped = (input, answers) => {
  const got = norm(input);
  if (!got) return { ok: false };
  if (answers.some((a) => norm(a) === got)) return { ok: true };
  for (const a of answers) {
    const want = norm(a);
    const tol = want.length > 30 ? 2 : want.length > 8 ? 1 : 0;
    if (tol && levenshtein(want, got) <= tol) return { ok: true, typo: a };
  }
  return { ok: false };
};
