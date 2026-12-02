# English Path

[![CI](https://github.com/HenryVilhegas/english-path/actions/workflows/ci.yml/badge.svg)](https://github.com/HenryVilhegas/english-path/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/HenryVilhegas/english-path/actions/workflows/pages.yml/badge.svg)](https://github.com/HenryVilhegas/english-path/actions/workflows/pages.yml)
[![CodeQL](https://github.com/HenryVilhegas/english-path/actions/workflows/codeql.yml/badge.svg)](https://github.com/HenryVilhegas/english-path/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

App de estudo de inglês com trilha gamificada (estilo Duolingo), A1 a C1 + inglês de rua dos EUA, phrasal verbs e dicas de imersão. Explicações em português, frases em inglês com áudio. PWA instalável, funciona offline depois da primeira visita.

**App publicado:** https://henryvilhegas.github.io/english-path/

## Como usar
- **Direto no navegador**: acesse o link acima (celular ou computador).
- **Instalar no Android (Chrome)**: abra o link, toque nos três pontinhos → "Adicionar à tela inicial" ou "Instalar app".
- **Rodar localmente**: dê dois cliques em `iniciar.bat` e acesse `http://localhost:8007` (requer Python instalado).

## A trilha
A tela inicial é uma **rota**: 46 unidades (A1 → C1) como saídas de rodovia, intercalando gramática com inglês de verdade (gírias, phrasal verbs, idioms, falsos cognatos, mensagens, pronúncia e entonação). Cada unidade tem as paradas:

**Mini-aula → Lição 1 (reconhecer) → Lição 2 (construir) → Baú → História → Lição 3 (produzir) → Revisão da unidade**

- **Mini-aula**: 2 a 4 cartões que ensinam a regra e as expressões com exemplos e "errado x certo", antes de cobrar.
- **Toque na palavra**: qualquer palavra em inglês (exercícios, histórias, guia, conversas) abre o verbete: significado, classe, pronúncia IPA e "como se lê", relação com a forma base ("went = passado de go") e armadilhas de brasileiro (falsos cognatos, preposições). 1.185 verbetes, funcionam offline.
- **9 tipos de exercício**: montar frase (PT→EN e EN→PT), escutar e montar, escutar e escrever, ligar pares, falar (microfone), completar, escolher o significado e múltipla escolha.
- **Explicação do erro**: além da resposta certa, o motivo: ordem, artigo, preposição, forma do verbo, auxiliar, sujeito, grafia. O exercício volta no fim da lição.
- **Histórias** (46) com áudio por personagem, tradução sob demanda e perguntas de compreensão.
- **Conversar** (18 situações reais): resposta livre, escrita ou falada, com correção de erros comuns e respostas-modelo de nativo.
- **Caderno de vocabulário**: as palavras que você já viu, com status (nova, aprendendo, dominada), busca e revisão das mais fracas.
- **Revisão espaçada** das unidades (3, 7, 14, 30 e 60 dias), **corações**, **XP**, **meta diária** e **ofensiva**.
- **Ajustes**: escolha da voz em inglês (vozes neurais marcadas) e velocidade; frases reportadas (🚩) exportáveis.

### Conteúdo e validação
Conteúdo em `tools/course/` (`u_*.py` unidades, `x_*.py` frases extras + histórias, `talk.py` conversas). Para regenerar e validar:

```
python tools/course/build.py
python tools/course/validate.py      # pip install wordfreq (opcional, para checar vocabulário por nível)
```

O `validate.py` foi montado a partir de duas skills públicas de ensino de inglês:
- **tw93/waza – English Coaching** (`rules/english.md`): padrões de erro de aprendiz (preposição redundante, artigo errado, gerúndio x infinitivo, concordância, tempo verbal, decalque do português como *have 30 years*, *depend of*, *married with*, *explain me*...).
- **ECNU-ICALK/AutoSkill – CEFR Level Analysis**: calibração por nível (tamanho da frase, frequência das palavras em A1/A2, estruturas gramaticais que não deveriam aparecer antes do nível).
Também checa integridade (tradução, palavra-chave da lacuna, duplicatas, histórias). Resultado atual em `tools/course/validacao.txt`.

Os módulos antigos (Estudar, Flashcards, Quiz, Escrever, Escutar e falar, Simulado, Teste de Nível) continuam em **Praticar** e **Mais**.

## Módulos
- **0 · Teste de Nível**: quiz por seção. Seu nível é a maior seção com 75% ou mais de acertos.
- **A1, A2, B1, B2, C1**: gramática, vocabulário e frases por nível, organizados em trilha.
- **🗽 Inglês de Rua EUA**: gonna/wanna, gírias, small talk, pedidos, texting, falsos cognatos.
- **🔀 Phrasal Verbs e Idioms**: 9 seções — os essenciais, trabalho/viagem, idioms, get/take/make/do, preposições, e phrasal verbs organizados por partícula (up, out, on/off) com um guia definitivo de separáveis x inseparáveis.
- **💡 Dicas para Imersão**: pares mínimos (sons que o brasileiro confunde, como ship/sheep e three/tree), números/datas/horas falados como americano fala de verdade, e entonação de pergunta x afirmação.

Cada módulo tem: Estudar resumo, Estudar a fundo, Flashcards, Quiz, **Escutar e falar**, **Escrever em inglês** e Simulado.

## Recursos
- **Descobrir meu nível** (módulo 0): 60 questões (12 por nível, A1 a C1), sem feedback durante a prova. Mostra o acerto por nível e o nível estimado (maior com 75% ou mais).
- **Escutar e falar**: ouvir e escolher o significado, ditado (aceita I am/I'm, gonna/going to) e pronúncia por reconhecimento de voz (Chrome ou Edge, precisa de internet e microfone).
- 🔊 e 🐢 tocam a frase (voz en-US do navegador). A qualidade depende das vozes instaladas no sistema.
- **Pronúncia simplificada**: em flashcards e frases de exemplo, um texto pequeno entre aspas (ex.: <i>"UÓ-ter"</i>) mostra como ler a palavra/frase em "português de leitura", com a sílaba tônica em maiúscula. Não é fonética IPA, é uma aproximação para quem não estudou fonética. Use o 🔊 para ouvir o som real e a pronúncia simplificada como apoio visual.
- **Escrever em inglês**: você digita a frase e ela é corrigida por regex. Opção de falar a resposta certa.
- **Dica do dia** na tela inicial (`app/data/daily-tips.json`).
- **PWA offline**: um service worker (`app/sw.js`) guarda os arquivos e os dados em cache no primeiro acesso; depois disso, o app abre mesmo sem internet.

## Dados (`app/data/`)
Por módulo: `<id>.json` (flashcards e questões), `<id>-study.json`, `<id>-deep.json`, `<id>-terminal.json`.
O `topic` de cada card ou questão deve ser igual ao título de uma seção do `-deep.json`.
Bancos extras opcionais, carregados automaticamente se existirem: `<id>-extra.json` (mais flashcards/questões), `<id>-sections-extra.json` (mais seções de estudo, formato `{study:[...], deep:[...]}`) e `<id>-terminal-extra.json` (mais desafios de escrita).
Campo opcional `syl` em flashcards e no 3º campo de um item `say` (`"frase | tradução | PRONÚNCIA"`): pronúncia simplificada, sílaba tônica em MAIÚSCULAS.

## Arquitetura e qualidade
- PWA estática (HTML, CSS, JavaScript), sem framework e sem build. A trilha usa módulos ES: `app/js/core` (lógica pura, testada em Node) e `app/js/ui` (telas).
- Sem backend: o progresso fica no `localStorage` do aparelho. Nada é enviado a servidor algum.
- Testes no CI a cada push: validação do conteúdo, unitários, ponta a ponta com Playwright (celular e desktop) e acessibilidade com axe-core (WCAG 2.2 AA, tema claro e escuro). O GitHub Pages só publica se tudo passar.
- Documentação: [ARCHITECTURE.md](ARCHITECTURE.md), decisões em [docs/adr](docs/adr), design em [docs/DESIGN.md](docs/DESIGN.md), como contribuir em [CONTRIBUTING.md](CONTRIBUTING.md), histórico em [CHANGELOG.md](CHANGELOG.md).

### Skills usadas como referência
- **frontend-design** e **webapp-testing** (repositório oficial `anthropics/skills`): direção visual e testes com Playwright.
- **senior-architect** e **software-architecture** (`sickn33/antigravity-awesome-skills`): decisões registradas com alternativas, separação de camadas, funções e arquivos curtos.
- **wcag-audit-patterns**: auditoria de acessibilidade automática (axe-core) + checagens manuais (teclado, foco, `lang`).
- **English Coaching** (`tw93/waza`) e **CEFR Level Analysis** (`ECNU-ICALK/AutoSkill`): validação do conteúdo de inglês.

## Segurança
- Veja [SECURITY.md](SECURITY.md) para a política de divulgação de vulnerabilidades e o modelo de ameaça considerado.
- **CSP** (Content-Security-Policy) restritivo em `app/index.html`: só permite script/estilo/imagem/mídia da própria origem.
- Nenhuma dependência de terceiros (zero risco de supply-chain via pacote NPM).
- **CodeQL** roda em todo push/PR e semanalmente, analisando o JavaScript em busca de padrões de vulnerabilidade.
- **Dependabot** monitora as GitHub Actions usadas nos workflows.
- As GitHub Actions dos workflows são fixadas por hash de commit (não por tag mutável), seguindo a prática recomendada contra ataques de supply-chain em CI/CD.
- Entradas do usuário (campo de texto do modo "Escrever em inglês", transcrição de voz do modo "Falar") nunca são inseridas como HTML bruto: usam `textContent` ou passam por uma função de escape (`escHtml`) antes de qualquer `innerHTML`.

## Limites
O teste mede gramática e vocabulário. Não mede escuta nem fala de forma objetiva (o modo "Falar" dá uma pontuação aproximada, por comparação de palavras reconhecidas).
