# S42 — Duas explorações "cara de app" (referência Duolingo, versão sóbria)

Protótipos, não entram no app. Abra `proposta-a.html` ou `proposta-b.html` direto no navegador: fonte e imagens vão embutidas em base64, nada é pedido à rede (a captura rodou com a rede bloqueada e nenhum pedido externo). O botão "Leitura fácil (18 px)" no topo liga o modo grande em todas as telas.

Telas: Início, Pergunta 5 de 27 (Bruno, 24), perfil do dono (Theo, 8, com a mãe), convidado `/v/:token` (professor). Textos tirados do app (`textos-*.ts`, `questionario-perfil.json`, fixtures). Dados fictícios.

## A ideia de cada uma

**A — "Duolingo sóbrio".** O mascote fala nas telas-chave (balão na pergunta, no Início, no guia do convidado, e um joinha no "Revisou tudo?").
Blocos de cor chapada (creme, areia, pêssego, azul da família) no lugar da caixa branca com sombra. Botões gordinhos com borda de baixo de 4 px que "afunda" ao apertar. Opções em grade 2×N, cartão com figura grande.
Fonte arredondada forte: **Nunito** 900 (título), 800 (botão e rótulo), 600 (corpo).

**B — "Adulto primeiro".** A mesma linguagem de app, mais contida: tela branca, seções separadas por faixa de 8 px e fio de 1 px, sem caixa e sem sombra.
Botão principal preto com borda de baixo laranja de 3 px (o moletom e a faixa do logo). Opções em lista, uma por linha, com a figura à esquerda e a marca à direita. "Como ler este perfil" fechado num botão que abre.
Mascote só no Início (e nos estados vazios, que não estão nestas 4 telas). Fonte **Lexend** 700 / 600 / 400, desenhada para fluência de leitura.

## Fontes

| Proposta | Fonte | Licença | Pesos usados | Como o app serve |
|---|---|---|---|---|
| A | Nunito (variável 200–1000) | SIL OFL 1.1 | 600, 800, 900 | `@fontsource-variable/nunito`, só o subconjunto latin (~40 KB) |
| B | Lexend (variável 100–900) | SIL OFL 1.1 | 400, 600, 700 | `@fontsource-variable/lexend`, só o subconjunto latin (~35 KB) |

Hoje o app usa Atkinson Hyperlegible pelo `@fontsource`; trocar é o mesmo caminho, sem Google Fonts por link.

## Contraste (fórmula WCAG; script `contraste.mjs` da sprint)

Texto: mínimo 4,5:1. Borda, marca de opção e anel de foco: mínimo 3:1. O laranja-marca `#e8601c` nunca é texto: só fundo de botão (com texto preto em cima), barra de progresso e enfeite.

### Proposta A

| Frente | Fundo | Razão | Mínimo | Passa |
|---|---|---|---|---|
| Texto `#161618` | Branco `#ffffff` | 18,1:1 | 4,5:1 | sim |
| Texto de apoio `#4a4a4a` | Branco `#ffffff` | 8,9:1 | 4,5:1 | sim |
| Texto `#161618` | Creme (herói, cabeça, opção marcada) `#fde6cc` | 14,9:1 | 4,5:1 | sim |
| Texto de apoio `#4a4a4a` | Creme `#fde6cc` | 7,3:1 | 4,5:1 | sim |
| Texto do botão principal `#161618` | Laranja-marca `#e8601c` | 5,3:1 | 4,5:1 | sim |
| Laranja-lábio ("Sou assim:", "Assim") `#a63e0a` | Branco `#ffffff` | 6,3:1 | 4,5:1 | sim |
| Texto `#161618` | Areia (item do perfil) `#f4eee6` | 15,7:1 | 4,5:1 | sim |
| Texto `#161618` | Pêssego (dica, guia) `#fbd8b9` | 13,4:1 | 4,5:1 | sim |
| Selo família `#1d4f7a` | Família fundo `#e3eefa` | 7,3:1 | 4,5:1 | sim |
| Texto `#161618` | Família fundo `#e3eefa` | 15,4:1 | 4,5:1 | sim |
| Branco (selo "Liberado para") `#ffffff` | Preto `#161618` | 18,1:1 | 4,5:1 | sim |
| Lábio do secundário, marca da opção `#7a6a58` | Branco `#ffffff` | 5,2:1 | 3:1 | sim |
| Ícone do olho no selo "Liberado para" `#f58a2a` | Preto `#161618` | 7,4:1 | 3:1 | sim |
| Marca da opção marcada `#a63e0a` | Creme `#fde6cc` | 5,2:1 | 3:1 | sim |
| Anel de foco `#161618` | Creme `#fde6cc` | 14,9:1 | 3:1 | sim |

### Proposta B

| Frente | Fundo | Razão | Mínimo | Passa |
|---|---|---|---|---|
| Texto `#161618` | Branco `#ffffff` | 18,1:1 | 4,5:1 | sim |
| Texto de apoio `#4a4a4a` | Branco `#ffffff` | 8,9:1 | 4,5:1 | sim |
| Branco (botão principal) `#ffffff` | Preto `#161618` | 18,1:1 | 4,5:1 | sim |
| Texto `#161618` | Opção marcada `#fdf1e4` | 16,2:1 | 4,5:1 | sim |
| Texto `#161618` | Pílula, faixa `#f3efe9` | 15,8:1 | 4,5:1 | sim |
| Texto de apoio `#4a4a4a` | Pílula, faixa `#f3efe9` | 7,7:1 | 4,5:1 | sim |
| Selo família `#1d4f7a` | Família fundo `#e3eefa` | 7,3:1 | 4,5:1 | sim |
| Texto `#161618` | Família fundo `#e3eefa` | 15,4:1 | 4,5:1 | sim |
| Contorno de botão, opção, "Como ler" `#7a6a58` | Branco `#ffffff` | 5,2:1 | 3:1 | sim |
| Ponto "Eu digo", ícone "Liberado" `#a63e0a` | Branco `#ffffff` | 6,3:1 | 3:1 | sim |
| Lábio laranja do botão preto `#e8601c` | Branco `#ffffff` | 3,4:1 | — | enfeite (o botão já se separa pelo preto) |
| Anel de foco `#161618` | Branco `#ffffff` | 18,1:1 | 3:1 | sim |

Conferido na captura (script): nenhum texto abaixo de 16 px e nenhum alvo abaixo de 44 px nas 8 telas.

## Como aplicar no app (para dividir em duas sprints paralelas)

### Sprint Designer: só `src/styles.css` (tokens) e fonte

- Trocar a fonte: instalar o `@fontsource-variable` escolhido, importar em `main.tsx` e mudar `--fonte`; criar `--peso-corpo`, `--peso-forte`, `--peso-titulo`.
- Cores novas como variáveis: A cria `--cor-areia`, `--cor-pessego`, `--cor-laranja-labio`; B cria `--cor-faixa`, `--cor-marcado`, `--cor-pilula`. As que já existem ficam.
- Sombra: `--sombra-cartao` vira `none` (as duas propostas tiram a sombra).
- Botão: novo token `--labio` (A 4 px, B 3 px) e a regra de `.botao`, `.botao-principal`, `.botao-secundario` em `src/ui/ui.css`, com o "afundar" ao apertar dentro de `prefers-reduced-motion: no-preference`. B: botão principal preto com texto branco.
- Raios: A `--raio-botao: 16px` (deixa de ser pílula); B `14px`.
- Barra de abas (`src/app/barra-inferior.css`): A, aba ativa em bloco creme com contorno laranja; B, ícone ativo em pílula creme com risco laranja embaixo.
- Barra de progresso (`src/ui/Progresso`): A 16 px arredondada; B 8 px.
- Cartão do perfil (`secao.css`, `perfil.css`): A, item em bloco areia sem borda; B, item separado por fio, seção separada por faixa. Selo da família em bloco azul (já existe a cor).
- Modo leitura fácil: só conferir; as duas já crescem em rem.

### Sprint Dev front-end: markup e componentes (`src/ui/` e telas)

- **Pergunta (`Wizard`, `GrupoOpcoes`, `Opcao`, `BotoesNavegacao`):** cabeçalho fixo com "Parar e continuar depois" (X) e barra; rodapé fixo com Voltar / Não sei / Pular e Continuar embaixo (hoje os botões rolam com a página). A: opções em grade de 2 colunas e o título dentro do balão do mascote pensativo. B: opções em lista com a marca à direita.
- **Perfil do dono (`PerfilPagina`, `CabecalhoPerfil`):** trocar a capa com onda por um cabeçalho compacto (avatar ao lado do nome) e um chip "Ainda não revisado"; barra de ações fixa acima das abas com "Está tudo certo" e "Compartilhar"; "Ver como" sobe para a barra do topo. A: mascote joinha com "Revisou tudo?" na barra.
- **Convidado (`ConvidadoPagina`):** "Liberado para [papel]" no cabeçalho; A, o guia "Como ler este perfil" vira balão do mascote relaxando com a legenda dos selos; B, ele vira `<details>` fechado.
- **Início (`Inicio.tsx`):** A, mascote com balão dentro do herói creme e as três frases em blocos coloridos; B, mascote pequeno ao lado do título, "Ver demonstração" como link sublinhado e as três frases em lista com fio.
- **Mascote (`src/ui/Mascote.tsx`):** aceitar a pose (`notebook`, `pensativo`, `joinha`, `relaxando`) e o tamanho; alt vazio quando é enfeite ao lado de um texto que já diz tudo.
- Atualizar os testes de componente que procuram classe ou ordem de botões, e refazer as capturas.

Estimativa: A pede mais markup (balões, grade, mascote em 4 lugares); B é quase só CSS mais a barra fixa e o rodapé fixo da pergunta, que valem para as duas.

## Arquivos

`proposta-a.html`, `proposta-b.html`, `a-inicio.png`, `a-pergunta.png`, `a-perfil.png`, `a-convidado.png`, `a-pergunta-leitura-facil.png` e o mesmo com `b-`. Capturas: Edge (Playwright), 390×844, escala 2.
