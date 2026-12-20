# CLAUDE.md — Prisma

Instruções para agentes de IA que trabalham neste repositório. Leia este arquivo inteiro antes de qualquer tarefa. Depois leia `docs/PRD.md` e `docs/arquitetura.md`.

## O que é
Portal web onde uma pessoa neurodivergente (ou com deficiência), de qualquer idade, ou a família dela, monta um **perfil para se apresentar** a quem convive com ela (professor, médico, psicóloga, trabalho, treinador, cuidador). O dono escolhe **quem vê cada seção** e pode revogar a qualquer momento. O perfil é montado por um **questionário que se adapta à pessoa** (idade, quem responde, condição, preferências de leitura/áudio/figuras, foco).
Problema central: a pessoa não precisar **recontar a própria história do zero** a cada pessoa nova.

Equipe Soft Skillo (Florianópolis), Desafio 06 — inclusão de pessoas com deficiência e neurodivergentes (ODS 4 e 10). Projeto vencedor do Hackathon Jovem Programador 2026, do Senac SC.
Nome do produto: **Prisma** (antes "Sou Assim"/"Meu Perfil") — fica numa constante (`APP_NAME`) e no `<title>` do `index.html`. Nos documentos antigos, "Meu Perfil" e "Sou Assim" são o mesmo produto. Endereço de produção: `https://prisma-softskillo.vercel.app`.

## Stack (decidida)
React + TypeScript + Vite · Supabase (Auth por e-mail e senha e login anônimo, Postgres com RLS, RPCs) · Vitest para o motor do questionário · deploy na Vercel. Sem IA no MVP. Sem chat.
Segredos só em `.env.local` (nunca commitar). Chaves: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

## Regras de produto (não negociáveis — vieram da pesquisa)
1. **Adulto é o dono do perfil.** A família só gerencia com autorização da pessoa, dada por qualquer meio (fala, escrita, CAA, gesto, escolha em tela com figuras) e registrada com o meio usado. Se a pessoa não consegue autorizar nem com apoio: a família pode montar o perfil marcado "não autorizado pela pessoa", **sem compartilhar** (no MVP; compartilhar exigiria documento de decisão apoiada/curatela — visão futura).
2. Menor de 12 anos: consentimento destacado do responsável (LGPD art. 14). Criança participa e aprova o resumo.
3. Toda resposta guarda a origem (D36): da própria pessoa sozinha, sem selo (para leitor de tela, "Resposta de [nome]"); com ajuda, "Com apoio de [relação]"; da família, "A família diz ([relação])". Acréscimo da família **nunca apaga** a resposta da pessoa; respostas diferentes aparecem lado a lado.
4. **Diagnóstico/condição é opcional** e serve **só para adaptar o questionário**; só aparece no perfil se a pessoa marcar. Seção de diagnóstico desligada para todos os papéis por padrão. O perfil funciona sem diagnóstico.
5. Compartilhamento **por seção**, por papel, com prévia "Ver como [papel]", revogável, com expiração. Visualização registrada ("visto por [papel] em [data]").
6. Linguagem: foco em "o que me ajuda", nunca déficit. Usar o glossário de `docs/pesquisa/pesquisa-psicologia.md`. Proibido: "portador", "sofre de", "grau leve/severo", "birra", "comportamento-problema", "sintomas", "normal".
7. Crise: campos guiados + aviso fixo "não use contenção física, ameaças ou castigo". Não é documento médico.
8. Nenhuma pergunta sobre suicídio/autolesão. Rodapé fixo "Precisa de ajuda agora?" → CVV 188, SAMU 192, CAPS. Rodapé "Isto não é prontuário".
9. Nenhuma terapia recomendada ou ranqueada (neutralidade — CFP Nota Técnica 23/2025). Sem upload de laudo no MVP.
10. "Dica que funcionou" (registro reduzido): quem tem acesso sugere 1 linha sobre uma **estratégia** (nunca contagem de comportamento/crises); entra no perfil só depois que o dono aprova; sem lembretes, metas ou gráficos.
11. Demo e testes **só com dados fictícios** (seeds Theo, 8 anos, e Bruno, 24 anos — ver `docs/pesquisa/questionario-perfil.md` §7).

## Acessibilidade (o produto é sobre isso)
WCAG 2.2 AA: navegação por teclado, foco visível, contraste, `prefers-reduced-motion`, sem animações gratuitas, alvos ≥ 44 px, `lang="pt-BR"`. 1 pergunta por tela, "Pergunta X de N", salvamento automático, voltar sem perder nada, "Não sei" e "Pular" sempre. Botão "Ouvir" com Web Speech API (esconder se não houver voz pt-BR). Pictogramas ARASAAC baixados para `public/pictogramas/`, com tela de créditos (CC BY-NC-SA — Governo de Aragão, autor Sergio Palao).
Visual: laranja/preto do Soft Skillo, fundo claro, tipografia legível (≥ 16 px; 18 px no modo leitura fácil).

## Como trabalhar neste repositório
- O motor do questionário (`src/engine/`) é funções puras com testes Vitest — é o coração do produto; não acople a React nem ao Supabase.
- Perguntas vêm de `src/data/questionario-perfil.json` (não hardcode texto de pergunta em componente).
- Toda mudança de banco é migration em `supabase/migrations/`. RLS ligada em todas as tabelas. Convidado (sem conta) só lê via RPC `ver_perfil(token)`.
- Commits pequenos e em português. Explique decisões e trade-offs em 1–2 linhas.
- Antes de cada commit: `npm test`, `npm run lint`, `npm run format:check` e `npm run build`.
- O repositório é público: nada de nome, contato ou relato identificável de quem participou da pesquisa ou dos testes.

## Documentos
- `docs/PRD.md` — escopo do MVP, fluxos, telas, critérios de aceite, roteiro da demo
- `docs/arquitetura.md` — modelo de dados, RLS, motor adaptativo, rotas, estrutura de pastas
- `docs/decisoes.md` — o que foi decidido e por quê
- `docs/pesquisa/` — síntese e pesquisas que embasam as decisões (consultar quando houver dúvida de produto)
