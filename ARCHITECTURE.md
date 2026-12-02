# Arquitetura

English Path é uma PWA estática: HTML, CSS e JavaScript servidos pelo GitHub Pages, sem backend e sem etapa de build. O conteúdo é gerado por scripts Python e versionado como JSON. O progresso fica no `localStorage` do aparelho.

## Visão geral

```
tools/ (Python, roda na sua máquina ou no CI)        app/ (o que vai para o GitHub Pages)
┌─────────────────────────────────┐                 ┌───────────────────────────────────────────┐
│ course/  u_*.py  x_*.py         │  build.py       │ data/course.json   unidades, frases,       │
│          teach.py talk.py       │ ──────────────▶ │                    mini-aulas, histórias   │
│          validate.py            │                 │ data/talk.json     conversas guiadas       │
│ lexicon/ gloss/*.txt + CMUdict  │  build_lexicon  │ data/lexicon.json  dicionário (1.185)      │
│          + lemminflect          │ ──────────────▶ │                                            │
└─────────────────────────────────┘                 │ js/main.js ─▶ js/ui/*  (telas, DOM)        │
                                                    │                └▶ js/core/* (lógica pura)  │
                                                    │ app.js, speak.js, audio.js...  (módulos    │
                                                    │   antigos: estudo, flashcards, quiz)       │
                                                    │ css/tokens.css  css/trail.css  style.css   │
                                                    └───────────────────────────────────────────┘
```

## Camadas da trilha (`app/js`)

| Camada | Pasta | Regra |
|---|---|---|
| Domínio | `js/core/` | Funções puras. Não tocam DOM nem `localStorage`. Recebem dados e devolvem dados. Testadas em Node (`npm test`). |
| Interface | `js/ui/` | Renderizam telas e ligam eventos. Leem/gravam progresso só por `ui/store.js`. |
| Ponte | `js/ui/platform.js` | Único lugar que conhece os globais dos scripts antigos (`speak`, `showView`, `selectLevel`...). |
| Entrada | `js/main.js` | Liga os módulos e expõe `window.openPath` para `app.js` e `mobilenav.js`. |

### Módulos de domínio (`js/core`)

| Arquivo | Responsabilidade |
|---|---|
| `text.js` | Normalização, contrações, tolerância a erro de digitação. |
| `exercises.js` | Planos de lição, geração e correção dos 9 tipos de exercício. |
| `diagnose.js` | Explica por que uma resposta está errada (ordem, artigo, preposição, forma do verbo, auxiliar...). |
| `grammar.js` | Padrões de erro de brasileiros e checagem de respostas livres (Conversar). |
| `progress.js` | Esquema do progresso, migração, XP, ofensiva, desbloqueio. |
| `review.js` | Revisão espaçada das unidades (3/7/14/30/60 dias). |
| `vocab.js` | Caderno de vocabulário: status das palavras e as mais fracas. |
| `lexicon.js` | Palavras tocáveis: tokenização e busca de verbete por forma/lema. |
| `random.js`, `dates.js` | Aleatoriedade injetável e datas locais (para testes determinísticos). |

### Telas (`js/ui`)

`map.js` (rota e HUD) · `session.js` (motor de lição, prática, revisões) · `exercise-view.js` (render/interação de cada tipo) · `teach.js` (mini-aula) · `story.js` · `talk.js` · `guide.js` · `wordbook.js` · `wordpop.js` (verbete) · `settings.js` · `endscreen.js` · `report.js` · `store.js` · `sound.js` · `dom.js`.

## Fluxo de uma lição

1. `map.js` → `session.startLesson(unit, n)`; na primeira vez, `teach.showTeach` mostra a mini-aula.
2. `core/exercises.buildLesson` monta a fila a partir do plano (reconhecer → construir → produzir).
3. `exercise-view` renderiza; a pessoa responde; `core/exercises.grade` corrige.
4. Errou: `core/diagnose` explica o motivo, a questão volta no fim e um coração é gasto.
5. Toda frase respondida atualiza o caderno (`core/vocab.recordSentence` com os lemas de `core/lexicon`).
6. No fim: `core/progress.addXp`, desbloqueio e, na lição 3, a unidade entra na revisão espaçada.

## Dados e progresso

- **Progresso**: chave `english-course:v1` no `localStorage`, esquema versionado (`schema: 2`). `withDefaults` completa campos novos, então dados antigos continuam válidos. A trilha antiga (`english-study:path`) é migrada uma vez.
- **Conteúdo**: JSON gerado. Nunca edite `app/data/*.json` à mão; edite `tools/` e rode `npm run content` (veja CONTRIBUTING.md).

## Segurança

- CSP restritiva no `index.html` (`script-src 'self'`, sem inline). Por isso não há atributos `onclick` e as fontes são locais.
- Todo texto vindo de dados passa por `esc()` antes de entrar no HTML. As únicas exceções são campos de explicação escritos no próprio repositório (mini-aulas e enunciados), que contêm `<b>`/`<i>` intencionais.
- Sem dependências em produção. As de desenvolvimento (Playwright, axe-core) ficam fixadas no `package-lock.json`.

## Qualidade

| Verificação | Comando | Onde roda |
|---|---|---|
| Conteúdo (erros de inglês, nível CEFR, integridade) | `python3 tools/course/validate.py` | CI |
| Unitários (lógica pura) | `npm test` | CI |
| Ponta a ponta (celular e desktop) | `npm run test:e2e` | CI |
| Acessibilidade (axe-core, WCAG 2.2 AA, claro e escuro) | `npm run test:a11y` | CI |

O deploy no GitHub Pages só roda depois que o CI passa no `main`.

## Decisões registradas

Veja `docs/adr/`.
