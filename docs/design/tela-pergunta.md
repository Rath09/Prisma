# Tela de pergunta: padrão para a S06 (componentes) e a S08 (wizard)

Crianças de 8 anos e pessoas com dislexia vão usar. Regra de ouro: **uma pergunta por tela, tudo sempre no mesmo lugar**.

- Tema, variáveis e modos: `src/styles.css` (não mexa nele nas sprints de componente).
- CSS de referência com todos os nomes de classe abaixo: `docs/design/tela-pergunta.css` (copie para `src/ui/ui.css`; não importe de `docs/`).
- Exemplo para abrir (com `npm run dev`): `/docs/design/exemplo-tela-pergunta.html`. Modos pela URL: `?fonte=grande&figuras=todas&leitura=figuras&estado=erro&tipo=checkbox`.

## Ordem da tela (de cima para baixo, sempre)

1. `.progresso`: texto "Pergunta X de N" (`.progresso-texto`, sempre visível, é o que o leitor de tela lê) + barra decorativa (`.progresso-trilha` com `aria-hidden`).
2. `h1.pergunta-titulo`: a pergunta. Um `h1` por tela; receba o foco ao trocar de pergunta (`tabIndex={-1}`).
3. `.pergunta-apoio`: dica curta (opcional).
4. `.botao.botao-secundario.pergunta-ouvir`: "Ouvir a pergunta", logo abaixo do título, nunca flutuando. Some se não houver voz pt-BR.
5. `.pergunta-aviso` (`role="alert"`): só quando há erro. Ícone + texto, nunca só cor.
6. `fieldset.opcoes` (com `legend.so-leitor`) com `.opcao` dentro: as respostas.
7. `.pergunta-salvo` (`role="status"`): "Suas respostas são salvas sozinhas."
8. `.pergunta-acoes`: **área fixa de navegação**, sempre no fim, sempre nesta ordem: Voltar, Não sei, Pular, Continuar.

Largura: `.pergunta` usa `max-width: var(--leitura-largura)` (40 rem; 38 rem no modo grande, cerca de 65 caracteres por linha). Nada de coluna dupla de texto.

## Opção (rádio ou checkbox como cartão)

```html
<div class="opcao">
  <input class="opcao-entrada" type="radio" name="p3" id="p3-a" />
  <label class="opcao-cartao" for="p3-a">
    <span class="opcao-marca" aria-hidden="true"></span>
    <span class="opcao-figura" aria-hidden="true"><img src="..." alt="" /></span>
    <span class="opcao-texto">Fico bem</span>
  </label>
</div>
```

- O `input` é nativo (teclado, setas, espaço, leitor de tela de graça) e fica só invisível, nunca `display: none`. O cartão é o `label`: o cartão inteiro é a área de toque.
- Marcada = borda preta + fundo creme + marca preenchida + texto em negrito (quatro pistas, não só cor). Foco = anel preto com vão branco (`--foco`).
- `.opcao-figura` é opcional. Imagem que não existir: esconda o `.opcao-figura` (o cartão continua inteiro). O pictograma é enfeite (`alt=""`): o texto da opção diz tudo.
- Escala3 usa `.opcoes.opcoes-escala` (três cartões lado a lado, figura em cima).
- Texto de resposta nunca dentro de imagem.

## Área de navegação (`.pergunta-acoes`)

- Celular: Voltar, Não sei e Pular numa fileira; Continuar embaixo, largura total. Desktop (a partir de 40 rem): tudo numa fileira, Continuar na ponta direita. A ordem do DOM é igual à da tela.
- Voltar, Não sei e Pular: `.botao.botao-secundario`. Continuar: `.botao.botao-principal`. Altura mínima `--alvo-conforto` (56 px).
- Voltar fica **ativo** na primeira pergunta se houver tela anterior (abertura); se não houver, ele é omitido e a posição fica vazia (não desloque os outros).
- Continuar sem resposta: use `aria-disabled="true"` (continua focável, estilo tracejado já pronto) e, ao apertar, mostre `.pergunta-aviso` com o motivo e as saídas ("Não sei", "Pular"). Nunca `disabled` mudo.
- **Não use `position: fixed`** para a área (refluxo e zoom 400%): ela fica no fim do cartão.

## Variáveis que os componentes devem usar (todas em `src/styles.css`)

| Para quê | Variável |
|---|---|
| cores | `--cor-fundo`, `--cor-superficie`, `--cor-creme`, `--cor-texto`, `--cor-texto-suave`, `--cor-preto`, `--cor-laranja`, `--cor-laranja-texto`, `--cor-borda-forte`, `--cor-erro`, `--cor-erro-fundo` |
| toque | `--alvo-minimo` (44 px), `--alvo-conforto` (56 px) |
| forma | `--raio` (12 px), `--raio-grande` (18 px, cartões) |
| foco | `--foco`, `--foco-distancia`, `--foco-halo` (o `:focus-visible` global já aplica; em elemento filho do input, repita as três) |
| espaço | `--esp-1` a `--esp-7` (em rem: cresce com a fonte) |
| leitura | `--leitura-largura`, `--fonte-corpo`, `--fonte-apoio`, `--fonte-pergunta`, `--entrelinha`, `--espaco-letras`, `--espaco-palavras` |
| opções | `--opcoes-colunas`, `--opcao-gap`, `--opcao-altura`, `--opcao-padding`, `--figura-tamanho`, `--ouvir-altura` |

Regras: tamanho em `rem` (nunca `px` para texto), altura sempre `min-height`, nunca `height` fixa em texto (o modo grande quebra linhas). Cor só por variável. **Laranja-marca (`--cor-laranja`) nunca como texto**: só fundo de botão (com texto preto), faixa, borda e ícone. Link e destaque em texto usam `--cor-laranja-texto`, e só sobre fundo, superfície ou creme.

## Modos (o app liga na raiz, a partir de `Prefs`; o componente não precisa saber)

| Atributo em `<html>` | Vem de | O que muda |
|---|---|---|
| `data-fonte="grande"` | `Prefs.fonte` | 18 px; letras +0,05 em, palavras +0,16 em, linha 1,8; linha de texto mais curta; cartões com mais espaço |
| `data-figuras="todas"` | `Prefs.pictogramas` | pictograma de 96 px, cartão alto |
| `data-figuras="algumas"` (ou ausente) | idem | pictograma de 64 px |
| `data-figuras="nenhuma"` | idem | `.opcao-figura` escondido |
| `data-leitura="figuras"` | `Prefs.modoLeitura` | 2 colunas, figura de 112 px em cima, texto embaixo, marca no canto |
| `data-leitura="ouvir"` | idem | botão Ouvir mais alto (`--ouvir-altura`); com `Prefs.ouvirAuto`, leia a pergunta ao abrir a tela |
| `data-leitura="ler"` (ou ausente) | idem | padrão |

`textoCurto` e `pausaACada` não têm estilo próprio: o primeiro troca o texto (vem do JSON), o segundo mostra uma tela de pausa feita com o mesmo padrão (título, uma frase, Continuar), sem pergunta nem Pular.

## Estados que precisam existir

- **Vazio (nada marcado):** sem aviso até tentar Continuar; "Não sei" e "Pular" sempre ativos.
- **Erro:** `.pergunta-aviso` acima das opções, texto que diz o que fazer, foco vai para ele (`role="alert"`).
- **Marcado:** ver acima. **Foco:** anel forte em tudo que se aperta. **Hover:** só reforça borda; nada depende dele (toque).
- **Movimento:** transição, se houver, só com `prefers-reduced-motion: no-preference`; o tema já zera animações para quem pediu menos.
