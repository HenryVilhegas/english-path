# ADR 0005 · Identidade visual "Interstate" e fontes locais

- **Status:** aceita
- **Contexto:** o visual anterior imitava o Duolingo e misturava o vermelho de outro projeto. A skill frontend-design (Anthropic) pede uma direção própria, ligada ao assunto, sem os padrões genéricos de páginas geradas.
- **Decisão:** o assunto é inglês americano real para um brasileiro. A metáfora é a estrada americana: a trilha é uma rota, cada unidade é uma saída com placa verde de rodovia, as lições são paradas. Detalhes em `docs/DESIGN.md`.
- **Fontes:** Overpass (inspirada na Highway Gothic das placas dos EUA) e Atkinson Hyperlegible (feita para leitura fácil), ambas SIL OFL, servidas de `app/fonts/` por causa da CSP e do modo offline.
- **Consequências:** tema claro por padrão e escuro automático; todas as cores vêm de `css/tokens.css`; os módulos antigos herdaram os tokens.
