# Protótipo S34: duas direções de design (D23)

Abrir: `direcao-a.html` e `direcao-b.html` (com `npm run dev`: `/docs/design/prototipo-s34/direcao-a.html`). Telas: Início, Pergunta, Perfil do dono (Theo com a mãe), Convidado (Bruno, Gestor), Avatar e bloco Desktop. Menu no topo; `#perfil`, `#convidado` etc. mostram uma tela só. Sem JS (só `:target`). Capturas 375 px e 1280 px em `docs/capturas/s34/`. Só dados fictícios; avatar = cor+iniciais ou figura (sem foto).

## A - Cartão social claro (Atkinson Hyperlegible)
- Cores (contraste): fundo `#f6f3ee`, texto `#161618` (16,3:1), suave `#4a4a4a` (8:1), laranja-texto `#a63e0a` (5,7 a 6,3:1), preto sobre laranja `#e8601c` (5,3:1), selo "Eu digo" `#7a2c04` sobre `#fdebd9` (8,3:1), selo "Família diz" `#1d4f7a` sobre `#e3eefa` (7,3:1), erro `#a4160a` sobre `#fdeceb` (6,8:1). Avatares: branco sobre 6 cores, 5,3 a 13,6:1.
- Raios 20 / 14 / 16 px (botão); sombra `0 8px 24px` a 7%; botões 56 px; espaço em rem (já existe).
- Capa pastel `#fbe2c8` com formas laranja e preta; laranja só como destaque. Destaques do "o que me ajuda" = chips com pictograma.
- Muda em `src/styles.css`: variáveis de cor, `--raio*`, `--sombra-*`, `--fonte`; novos `--cor-familia-*`. Telas: todas pelo tema; Perfil e Convidado ganham capa, avatar, "Sou assim:", cartões; Pergunta ganha cartão branco; Início ganha cartão-herói.
- Esforço: tema 25k; Perfil + Convidado 55k; Pergunta + Início 30k; avatar (campo no banco + escolha) 35k. Total ~145k.

## B - Vibrante amigável (Lexend)
- Cores: fundo `#fff6ea`, texto `#1c1410` (17:1), suave `#4d4038` (9,3:1), gradiente `#e8601c` a `#f7a928` (preto por cima: 5,3 a 9,2:1), selo "Eu digo" `#7a2c04` sobre `#ffe1bd` (7,7:1), "Família diz" `#4a2f9c` sobre `#ebe6fb` (7,9:1), branco sobre avatar roxo `#4a2f9c` 9,6:1.
- Raios 28 / 20 px, botões em pílula; sombra laranja `0 14px 32px` a 13%; opções com pictograma de 100 px; avatar de 120 px sobre a capa em gradiente.
- Destaques do "o que me ajuda" = bolhas de 96 px com anel em gradiente (2 colunas, rótulo de 16 px embaixo, sem rolagem lateral).
- Muda em `src/styles.css`: o mesmo que A, mais `--cor-capa` (gradiente), `--cor-ambar`, `--raio-botao: 999px`. Telas: as mesmas de A; Início vira herói em gradiente.
- Esforço: ~160k (bolhas e gradientes dão mais CSS; Lexend é larga: títulos quebram mais em 375 px).

## Regras conferidas nas duas
Texto >= 16 px; alvos >= 44 px; foco preto de 4 px com halo branco; sem animação; laranja-marca nunca como texto; selo de origem com texto e forma (círculo = "Eu digo", losango + borda tracejada = "Família diz"), nunca só cor; aviso de crise com ícone, texto e "Não use contenção física, ameaças ou castigo"; rodapés de ajuda e "Isto não é prontuário". Contrastes calculados com script (fórmula WCAG). Não testado: leitor de tela e modo "fonte grande" (18 px).
