# S50: barra de adaptação (desenho e tema)

Protótipo: `barra-adaptacao.html` (abrir pelo `npm run dev`, em `/docs/design/s50/barra-adaptacao.html`; `?tela=perfil` mostra a faixa de ações e as abas de baixo). Os botões ligam de verdade os atributos na raiz.
Capturas: `barra-390-*.png`, `barra-perfil-390-*.png`, `barra-1280-*.png`.

## Onde fica

Primeiro item da página, **depois** do link "Pular para o conteúdo" e **antes** do `<header class="topo">`. Não é sticky: rola com a página, então não rouba altura de quem lê, não encosta no cabeçalho fixo da pergunta (`top: 0`) e não mexe na faixa de ações do perfil nem nas abas de baixo (que ficam grudadas embaixo). Vale em todas as telas, inclusive `/v/:token`.

## Controles (todos com texto visível, alvo ≥ 44 px)

- `A-` (nome acessível "A-, diminuir o texto"), indicador "Texto normal | grande | maior" com 3 bolinhas, `A+`. No mínimo e no máximo o botão usa `aria-disabled="true"` (tracejado, continua focável).
- "Contraste alto" e "Fonte para dislexia": `<button aria-pressed>`; ligado = bloco creme, contorno laranja-lábio, visto na caixa, texto em negrito.

## Celular (≤ 640 px, o mesmo corte da barra de baixo)

Recolhida: só o botão "Adaptar tela" (`aria-expanded`, `aria-controls`), 44 px + folgas = 60 px de altura, com "N ajustes" ao lado quando algo está ligado. Aberta: três linhas (tamanho; contraste; dislexia). Tela larga: tudo numa linha só, sem botão. Quando fechada no celular o painel é `display: none` (sai da ordem de tabulação).

## Atributos na raiz (`document.documentElement`)

| Controle            | Atributo                                | Valores                         |
| ------------------- | --------------------------------------- | ------------------------------- |
| Tamanho             | `data-tamanho`                          | `normal` (100%), `grande` (112,5%), `maior` (125%) |
| Contraste alto      | `data-contraste`                        | `alto` (ligado); tirar o atributo para desligar |
| Fonte para dislexia | `data-dislexia`                         | `sim` (ligado); tirar o atributo para desligar  |

`data-tamanho` vence `data-fonte="grande"` (preset do questionário). Sem a escolha da pessoa, não ponha `data-tamanho`: vale o preset.
