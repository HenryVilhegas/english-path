# Como mexer no projeto

## Rodar

```bash
npm run serve            # http://localhost:8007  (ou dê dois cliques no iniciar.bat)
```

## Editar conteúdo

Nunca edite `app/data/*.json` à mão. O fluxo é:

| Quero... | Edite | |
|---|---|---|
| Frases centrais de uma unidade | `tools/course/u_*.py` | `S(en, pt, k, tip)` |
| Frases extras e histórias | `tools/course/x_*.py` | `M(...)` e `ST(...)` |
| Mini-aula | `tools/course/teach.py` | `T(uid, (título, explicação, exemplos, (errado, certo)))` |
| Conversas | `tools/course/talk.py` | `C(id, nível, unidade, ...)` |
| Verbete do dicionário | `tools/lexicon/gloss/*.txt` | `lema|classe|português|nota` |

Depois:

```bash
pip install wordfreq lemminflect cmudict
npm run content          # gera course.json, talk.json, lexicon.json e valida
npm test                 # o teste de cobertura avisa se faltar verbete para alguma palavra nova
```

## Testar antes de subir

```bash
npm ci && npx playwright install chromium
npm test && npm run test:e2e && npm run test:a11y
```

O CI roda os mesmos comandos; o site só é publicado se tudo passar.

## Padrões de código

- `js/core` não toca DOM nem `localStorage` (é o que deixa os testes simples).
- Todo texto de dados passa por `esc()`. Nada de `onclick` em HTML (a CSP bloqueia).
- Funções curtas e nomes do domínio (`scheduleUnit`, `recordSentence`), sem `utils.js`.
- Mudou um padrão de erro em `js/core/grammar.js`? Revise também `tools/course/validate.py`.
