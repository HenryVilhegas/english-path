# Design · "Interstate"

Plano feito com a skill **frontend-design** (Anthropic): primeiro o plano de tokens, depois a revisão contra o briefing, só então o código.

## Briefing

- **Quem usa:** brasileiro adulto, estudando no celular em sessões curtas, que quer o inglês falado nos EUA e não o de livro.
- **Tarefa principal da tela:** saber qual é a próxima parada e entrar nela em um toque.
- **Assunto:** inglês americano do dia a dia. O vocabulário visual vem da estrada americana: placas verdes de saída, escudos de rota, faixa amarela refletiva.

## Tokens

| Papel | Claro | Escuro |
|---|---|---|
| Fundo (`--paper`) | `#f3f5f8` | `#12171d` |
| Superfície | `#ffffff` | `#1a2129` |
| Texto | `#1b2430` | `#e7ecf2` |
| Placa (`--sign`) | `#0a6a47` verde de rodovia | `#0f7a53` |
| Refletivo (`--reflect`) | `#e0a100` XP, ofensiva, próxima parada | `#f2b829` |
| Certo / errado | `#1e7f3e` / `#c62828` | `#4cc27a` / `#ff7a70` |

Escudos de nível (A1–C1) usam cores escuras fixas com texto branco, para passar contraste nos dois temas.

**Tipografia.** Overpass (700/800) nos títulos, placas e botões; Atkinson Hyperlegible (400/700) no texto e nos exercícios. O zero cortado da Atkinson é proposital (distingue 0 de O).

## Layout

```
┌──────────────── HUD (fixo no topo) ────────────────┐
│ ❤️ 5  🔥 3  120 XP  Meta 10/20          🔊  ⚙️     │
│ ▓▓▓▓▓▓▓▓░░░░░░░░ (meta do dia, faixa refletiva)    │
│ [Praticar] [Revisar] [Conversar] [Caderno]         │
└────────────────────────────────────────────────────┘
┌──────────────────────────────────── Saída 12 ┐
│ [A2]                                          │  ← placa verde (o elemento marcante)
│ Contando o que aconteceu                      │
│ Past simple para contar histórias...          │
│ [Guia da unidade]                             │
└───────────────────────────────────────────────┘
  ┊  □ Mini-aula
  ┊  ● Lição 1 · Feita                           ← linha da estrada com faixa amarela
  ┊  ◉ Lição 2 · Próxima parada                  ← amarelo refletivo
  ┊  ○ Baú · Bloqueada
```

Alinhamento à esquerda, uma coluna, largura máxima de 760 px. Cada parada tem rótulo em texto (nada depende só de ícone ou cor).

## Princípios

1. **Um elemento marcante:** a placa de saída. O resto fica quieto: superfícies brancas, bordas finas, sem gradientes decorativos.
2. **Ensinar antes de cobrar:** mini-aula antes da lição 1; toda palavra em inglês pode ser tocada; todo erro vem com o motivo.
3. **Movimento só como resposta:** nada se mexe sozinho, exceto a fala nova entrando na história. `prefers-reduced-motion` desliga tudo.
4. **Piso de qualidade:** alvos de toque de 36–52 px, foco visível, contraste AA verificado por axe-core em claro e escuro, `lang="en"` em todo texto em inglês (leitor de tela pronuncia certo).

## Revisão contra os padrões genéricos

| Padrão genérico evitado | O que foi feito |
|---|---|
| Fundo creme + serifa + terracota | Fundo frio claro, verde de placa, amarelo refletivo |
| Fundo quase preto + um acento neon | Tema claro por padrão; escuro só pelo sistema |
| Cartões idênticos com a mesma sombra | Placas (destaque) x paradas (lista simples) com hierarquia clara |
| Rótulos em CAIXA ALTA acima de tudo | Sentence case em todos os rótulos |
| Numeração 01/02/03 decorativa | "Saída N" só porque as unidades são de fato uma sequência |
