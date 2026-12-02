# ADR 0001 · Módulos ES nativos, sem framework e sem build

- **Status:** aceita
- **Contexto:** a trilha cresceu num único `course.js` de ~1.000 linhas, com estado global e funções misturando lógica, DOM e armazenamento. O app é publicado no GitHub Pages, roda offline (PWA) e tem CSP `script-src 'self'`. O mantenedor é uma pessoa só.
- **Opções:**
  1. Manter o arquivo único. Custo zero agora, mas sem testes de lógica e cada mudança arrisca o resto.
  2. Migrar para React/Vite. Ecossistema maduro, mas exige build, reescreve também os módulos antigos e aumenta muito a superfície de manutenção.
  3. **Módulos ES nativos** (`<script type="module">`), separando domínio puro (`js/core`) de interface (`js/ui`).
- **Decisão:** opção 3. Navegadores atuais carregam módulos sem build; a CSP continua igual; o Service Worker cacheia os arquivos como antes.
- **Consequências:** a lógica ficou testável em Node sem dependências. Os scripts antigos convivem via `ui/platform.js` e `window.openPath`. São mais arquivos para o Service Worker listar (a lista fica em `sw.js`).
- **Como validar:** `npm test` cobre a lógica; `npm run test:e2e` percorre os fluxos reais.
