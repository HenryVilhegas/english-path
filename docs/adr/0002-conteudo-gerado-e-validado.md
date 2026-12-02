# ADR 0002 · Conteúdo escrito em Python, gerado em JSON e validado no CI

- **Status:** aceita
- **Contexto:** são 1.153 frases, 46 mini-aulas, 46 histórias, 18 conversas e 1.185 verbetes. Editar JSON à mão gera erros silenciosos (palavra-chave que não está na frase, pergunta com resposta inválida).
- **Decisão:** o conteúdo vive em `tools/course/*.py` e `tools/lexicon/gloss/*.txt`. `build.py` e `build_lexicon.py` geram os JSON com asserts (ex.: `k` precisa estar na frase). `validate.py` aplica as regras das skills English Coaching (tw93/waza) e CEFR Level Analysis (ECNU-ICALK/AutoSkill) e roda no CI.
- **Consequências:** os padrões de erro existem em Python (`validate.py`) e em JavaScript (`js/core/grammar.js`), porque um valida o conteúdo e o outro corrige a pessoa em tempo real. Ao mudar um, revise o outro. O teste unitário "todas as palavras das frases têm verbete" garante que o dicionário acompanha o conteúdo.
