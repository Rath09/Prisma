<div align="center">

<img src="public/marca/soft-skillo.png" alt="Logo da equipe Soft Skillo, com um esquilo mascote" width="220" />

# Prisma

**Conte quem você é uma vez só. Escolha quem vê cada parte.**

🏆 **Projeto vencedor do Hackathon Jovem Programador 2026, do Senac SC**<br />
em disputa com equipes de todo o estado de Santa Catarina

[**Abrir o Prisma**](https://prisma-softskillo.vercel.app) · [Ver a demonstração](https://prisma-softskillo.vercel.app/demonstracao) · [Como rodar](#como-rodar)

![React 19](https://img.shields.io/badge/React-19-20232a?logo=react)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3fcf8e?logo=supabase&logoColor=white)

</div>

## O problema

Professor novo, médico novo, chefe novo: a cada pessoa que chega, quem é neurodivergente ou tem deficiência precisa explicar do zero quem é e do que precisa. Muitas vezes quem faz isso é a família.

Antes de programar, a equipe ouviu pessoas neurodivergentes, famílias e profissionais, em 36 participações entre formulários, entrevistas e conversas:

| O que ouvimos | Números |
| --- | --- |
| Precisou explicar tudo de novo no último ano | 14 de 17 |
| Usa algum documento ou aplicativo para isso | 0 de 17 |
| Quando a outra pessoa não sabia, não acreditou | 9 de 13 |
| Profissionais que leriam um perfil de 1 página antes do primeiro encontro | 8 de 9 |

A amostra é pequena e foi reunida pela própria equipe. Ela orientou o projeto, mas não representa toda a população.

## A solução

No Prisma, a pessoa (ou a família, com a autorização dela) monta um perfil de apresentação respondendo a um questionário que se adapta ao jeito dela. Depois compartilha por link, escolhendo quais partes cada um vê.

<table>
  <tr>
    <td align="center" width="20%"><img src="docs/imagens/inicio.webp" alt="Tela inicial do Prisma, com os botões Começar, Entrar e Ver demonstração" /></td>
    <td align="center" width="20%"><img src="docs/imagens/pergunta.webp" alt="Pergunta 'Você prefere ler, ouvir ou ver figuras?', com os botões Ouvir a pergunta, Não sei e Pular" /></td>
    <td align="center" width="20%"><img src="docs/imagens/compartilhar.webp" alt="Tela de compartilhar o perfil, com a escolha de quem vai ver" /></td>
    <td align="center" width="20%"><img src="docs/imagens/convidado.webp" alt="Perfil do Theo visto por um professor, com a seção Como me comunico" /></td>
    <td align="center" width="20%"><img src="docs/imagens/comunicar.webp" alt="Tela Preciso comunicar agora, com cartões de frases e figuras" /></td>
  </tr>
  <tr>
    <td align="center">Início</td>
    <td align="center">Questionário</td>
    <td align="center">Compartilhar</td>
    <td align="center">Quem recebe</td>
    <td align="center">Comunicar agora</td>
  </tr>
</table>

<sub>Theo e Bruno, que aparecem nas telas e na demonstração, são personagens fictícios.</sub>

## O que o Prisma faz

**Questionário que se adapta**
- As perguntas mudam conforme a idade, quem responde e, se a pessoa quiser contar, a condição dela.
- Dá para ler, ouvir ou responder com figuras. É uma pergunta por tela, com "Não sei" e "Pular".
- O perfil fica pronto com as perguntas essenciais. Escola, trabalho, saúde, terapia, lazer, casa e crise são blocos opcionais.
- Se a pessoa usa muito o botão "Ouvir", o app oferece ler as perguntas sozinho.

**Compartilhamento sob controle**
- Um link para cada papel (professor, saúde, terapeuta, trabalho, lazer, cuidador ou família), só com as seções escolhidas.
- Prévia "Ver como" antes de enviar, validade do link e botão para tirar o acesso.
- O dono vê quando o link foi aberto. Quem recebe não precisa de conta.

**Apoio no dia a dia**
- **Em caso de crise:** mostra o que ajuda aquela pessoa, se ela liberou essa parte.
- **Comunicar agora:** cartões com frases prontas em tela cheia, com voz e figuras.
- **Dica que funcionou:** quem convive sugere uma estratégia, que só entra no perfil com aprovação.
- **Cordão no avatar:** 8 opções, como o girassol, sempre por escolha da pessoa.

## Princípios

- **A pessoa adulta é dona do próprio perfil.** A família só participa com autorização, dada por fala, escrita, gesto, figuras ou outro meio.
- **Toda resposta mostra de quem veio.** A família pode acrescentar, mas nunca apaga o que a pessoa disse.
- **Diagnóstico é opcional.** Serve para adaptar as perguntas e só aparece no perfil se a pessoa marcar.
- **O foco é o que ajuda,** com linguagem sem termos de déficit.
- **O Prisma não é prontuário** e não substitui a avaliação de um profissional de saúde.

## Acessibilidade

O projeto segue a WCAG 2.2 AA como referência: uso por teclado, foco visível, contraste conferido, botões grandes e respeito a quem prefere menos movimento. Uma barra em todas as telas ajusta o tamanho do texto, o contraste e a fonte para dislexia, inclusive para quem só recebe o link.

## Tecnologia

| Parte | O que usamos |
| --- | --- |
| Interface | React 19, TypeScript, Vite e React Router |
| Banco e login | Supabase (Postgres e Auth) |
| Voz | Web Speech API, do próprio navegador |
| Figuras | 137 pictogramas do ARASAAC |
| Testes | Vitest e Testing Library (751 testes), mais testes em SQL para o banco |
| Publicação | Vercel |

Não há servidor próprio: o navegador conversa direto com o Supabase, e as regras de acesso ficam no banco.

```mermaid
flowchart TB
  D["Dono ou família"] --> APP["App React"]
  C["Convidado com link"] --> APP
  APP --> M["Motor do questionário"]
  APP --> L["Com login:<br/>tabelas com regras RLS"]
  APP --> V["Sem conta:<br/>só a função ver_perfil"]
  L --> DB[("Supabase<br/>Postgres")]
  V --> DB
```

**Como os dados são protegidos**
- Todas as tabelas têm RLS (Row Level Security): o banco só entrega um perfil a quem faz parte dele.
- O convidado não lê tabelas. Ele passa por uma função que confere o link e devolve só as seções liberadas.
- O banco guarda apenas o hash do link, não o link em si.

## Como rodar

Você precisa do [Node.js](https://nodejs.org) 24 (ou 22.22.2 em diante, na versão 22).

```bash
git clone https://github.com/Rath09/Prisma.git
cd Prisma
npm install
npm run dev
```

O app abre em `http://localhost:5173`. Sem configurar o banco, o questionário já funciona e salva no navegador.

As telas com dados fictícios também abrem sem banco:

| Endereço | Tela |
| --- | --- |
| `/exemplos/perfil.html?perfil=bruno` | Perfil do dono |
| `/exemplos/compartilhar.html?perfil=bruno` | Compartilhar |
| `/exemplos/convidado.html?perfil=theo` | O que o convidado vê |
| `/exemplos/comunicar.html?perfil=theo` | Comunicar agora |
| `/exemplos/cordao.html?ver=grade` | Cordões do avatar |
| `/exemplos/componentes.html` | Componentes da interface |

### Com o banco (login, compartilhamento e demonstração)

1. Crie um projeto no [Supabase](https://supabase.com).
2. No SQL Editor, rode os arquivos de `supabase/migrations/` na ordem, do `0001` ao `0008`.
3. Em Authentication, ligue o login anônimo (*Anonymous sign-ins*), usado na demonstração e no teste sem conta.
4. Copie `.env.example` para `.env.local` e preencha com a URL e a chave pública (*anon*) do seu projeto. Nunca envie o `.env.local` para o GitHub.

### Comandos

| Comando | Para que serve |
| --- | --- |
| `npm run dev` | Abre o app em desenvolvimento |
| `npm test` | Roda os testes |
| `npm run lint` | Confere o código, inclusive regras de acessibilidade |
| `npm run format` | Formata o código |
| `npm run build` | Gera a versão de produção em `dist/` |

## Organização do código

```
src/
  engine/      Motor do questionário: funções puras, sem React nem banco
  data/        Perguntas, opções e textos (JSON)
  features/    Uma pasta por tela: questionario, perfil, compartilhar, convidado...
  ui/          Componentes acessíveis reutilizados nas telas
  lib/         Supabase, voz, avatar e gravação das respostas
  app/         Rotas, layout, sessão e barra de adaptação
supabase/
  migrations/  Tabelas, regras de acesso e funções do banco
  testes/      Testes em SQL de cada migração
exemplos/      Telas com dados fictícios, só para desenvolvimento
docs/          Escopo, arquitetura, decisões, design e pesquisa
```

Para entender as escolhas do projeto:
- [Escopo do produto](docs/PRD.md)
- [Arquitetura](docs/arquitetura.md)
- [Decisões](docs/decisoes.md)
- [Síntese da pesquisa](docs/pesquisa/sintese-portal.md)

## Situação do projeto

O Prisma é um MVP, feito durante o hackathon. Use dados fictícios ao testar. Antes de receber dados reais, ainda faltam, entre outros pontos:

- confirmação de e-mail no cadastro;
- revisão jurídica de privacidade e do fluxo de autorização da família;
- testes com mais pessoas, incluindo quem usa leitor de tela.

Ideias para depois: QR code e NFC com as partes liberadas, foto no perfil e suporte completo para deficiência visual e auditiva.

## Equipe

Feito pela **equipe Soft Skillo**, de Florianópolis, para o Desafio 06 do Hackathon Jovem Programador 2026: inclusão de pessoas com deficiência e neurodivergentes, ligado aos Objetivos de Desenvolvimento Sustentável 4 (educação de qualidade) e 10 (redução das desigualdades).

## Créditos e direitos

- **Pictogramas:** autor Sergio Palao, origem [ARASAAC](https://arasaac.org), propriedade do Governo de Aragão (Espanha), licença [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt-br), sem uso comercial.
- **Fontes:** Nunito e Atkinson Hyperlegible.
- **Código, nome e mascote:** © 2026 equipe Soft Skillo. O código está aberto para leitura, mas ainda não tem licença de uso. Para reutilizar, fale com a equipe.
