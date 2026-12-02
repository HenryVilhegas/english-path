# ADR 0004 · Testes em três níveis e deploy condicionado ao CI

- **Status:** aceita
- **Decisão:**
  1. **Unitários** com `node:test` (sem dependências) para `js/core`.
  2. **Ponta a ponta** com Playwright: mini-aula, lição com erro explicado, verbete, lições 2 e 3, história, revisão espaçada, caderno, conversa, ajustes e módulos antigos, em celular e desktop, falhando com qualquer erro de JavaScript.
  3. **Acessibilidade** com axe-core (WCAG 2.0/2.1/2.2 A e AA) nas telas principais, em tema claro e escuro.
- O `pages.yml` só publica quando o workflow `CI` termina com sucesso no `main`.
- **Gancho de teste:** com `?e2e` na URL, `window.__trail.current()` expõe a sessão para o Playwright saber a resposta certa. Sem o parâmetro, nada é exposto.
