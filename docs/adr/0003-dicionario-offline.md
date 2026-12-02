# ADR 0003 · Dicionário próprio e offline para "toque na palavra"

- **Status:** aceita
- **Contexto:** a pessoa precisa entender cada palavra das frases, com pronúncia e armadilhas de quem fala português. APIs de dicionário exigem rede, chave e mudam com o tempo; o app precisa funcionar offline e sob CSP `connect-src 'self'`.
- **Decisão:** gerar `data/lexicon.json` (~112 KB) só com as palavras que o curso usa:
  - **lema e relação** ("went → passado de go") com `lemminflect`;
  - **pronúncia** IPA e "como se lê" aproximado a partir do **CMUdict** (domínio público);
  - **significado e nota** escritos à mão em `tools/lexicon/gloss/*.txt`, com foco em falsos cognatos, preposições e pronúncia.
- **Consequências:** cobertura de 100% das palavras do curso (testado). Uma frase nova com palavra nova quebra o teste até o verbete ser escrito, o que é intencional. A pronúncia aproximada é uma ajuda e vem rotulada como tal.
