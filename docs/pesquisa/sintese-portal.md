# Síntese — Portal de perfil de apresentação (29/11/2026, noite)

Consolida 3 pesquisas: `pesquisa-dores-portal.md` (agente 1), `pesquisa-psicologia.md` (agente 2), `questionario-perfil.md` + `.json` (agente 3, formulário de dentro do portal). Questionário de validação (E2): `questionario-validacao.md`.

## Dois questionários diferentes (esclarecido pelo Rafa, 18h30)
1. **Validação (agora, E2):** pesquisa com pessoas ND, famílias e profissionais para saber o que o perfil deve ter, o que ajuda e o que não fazer → `questionario-validacao.md`.
2. **Formulário do portal (depois, E3/MVP):** questionário dinâmico que monta o perfil e se adapta à pessoa → base em `questionario-perfil.md/.json`, a revisar com os resultados da validação.

## Onde os 3 agentes concordam
- Estrutura: **núcleo transversal** (quem sou, comunicação, sensorial, previsibilidade, sobrecarga/o que acalma, como pedir ajuda) + **módulos por contexto** (escola, saúde, terapia, trabalho, lazer, casa, crise).
- Toda resposta mostra a origem: "Eu digo", "Eu digo, com apoio de [nome]", "Família diz". Família acrescenta, não apaga.
- Perfil funciona **sem diagnóstico**. Nada de sintomas, níveis como resumo da pessoa, ou vocabulário de déficit.
- Fora do MVP: prontuário, upload de laudo, chat, IA, recomendação de terapias (neutralidade sobre ABA — CFP Nota Técnica 23/2025), emissão de CIPTEA.
- Registro "o que funcionou hoje": **entra reduzido** — 1 toque, só estratégias (nunca contagem de comportamento ou crises), sem lembretes, dono aprova antes de entrar, pode pausar e apagar.
- Crise: campos guiados + aviso fixo "sem contenção, sem ameaças"; não é documento médico; link SAMU 192.
- Saúde mental: nenhuma pergunta sobre suicídio/autolesão; link fixo CVV 188, SAMU 192, CAPS.
- Data de revisão em cada seção (passaportes falham por desatualizar).

## Divergências e recomendação do Claude
| Ponto | Agente(s) | Recomendação |
|---|---|---|
| Diagnóstico visível por padrão | 1 e 2: desligado para todos · 3: ligado para saúde e terapia | **Desligado para todos**; o dono liga com 1 clique |
| Sobrecarga/o que acalma para o trabalho | 1: opcional · 3: no núcleo, visível a todos | **No núcleo, visível a todos**, com prévia "Ver como [papel]" antes de compartilhar |
| Família controlando adulto | 2 e 3: LBI garante capacidade civil plena; curatela não alcança saúde, educação, trabalho, privacidade | **DECIDIDO (Rafa, 19h09):** adulto é dono; a família só controla com autorização da pessoa neurodivergente. Complemento (19h12): (1) autorização aceita por qualquer meio de comunicação da pessoa (CAA, gesto, escolha em tela com figuras), com a família registrando como foi dada, visível no perfil; (2) se a pessoa não consegue autorizar nem com apoio: a família pode montar o perfil marcado "não autorizado pela pessoa", só para uso próprio, **sem compartilhar**; o compartilhamento é liberado mediante documento de tomada de decisão apoiada (CC art. 1.783-A) ou curatela. MVP: só o modo "sem compartilhar" + aviso; o fluxo com documento fica descrito como visão. Validar com advogado e com as famílias nas visitas |
| Termo para se referir à pessoa | 2: a pessoa escolhe | Campo opcional na abertura |
| Mascaramento | 2: incluir "o que faço que me regula e não quero que corrijam" (stim, pausas, evitar contato visual) | Adicionar ao núcleo como opcional — diferencial forte |

## DECISÃO (Rafa, 29/11 19h06): questionário adaptativo em camadas
O portal pergunta (opcional) qual neurodivergência ou deficiência a pessoa tem; a resposta muda o questionário. Se não quiser responder, segue o questionário padrão. Depois, perguntas específicas refinam a adaptação (prefere ler, ouvir, figuras; concentração; criança etc.). Diferencial do pitch: "um questionário que se adapta à pessoa".

**Camadas (proposta de implementação):**
| Camada | O que pergunta / detecta | O que muda |
|---|---|---|
| 0. Quem e idade | quem responde (eu / com ajuda / família); faixa etária | texto em 1ª pessoa ou família; criança → figuras grandes, texto infantil, Ouvir em destaque |
| 1. Condição (opcional) | "Para adaptar as perguntas, quer contar?" autista · TDAH · dislexia · outra ND · deficiência visual · auditiva · física/motora · intelectual · prefiro não dizer | aplica um **preset** de apresentação (tabela abaixo). Por padrão a resposta serve **só para adaptar** — só entra no perfil se a pessoa marcar "mostrar no perfil" (dado sensível, LGPD art. 11) |
| 2. Preferências | prefere ler / ouvir / figuras · textos curtos ou normais · 1 pergunta por vez · pausas · escolher opções ou escrever | vem **pré-marcado** pelo preset; a pessoa confirma ou muda — a preferência sempre vence o preset |
| 3. Adaptação durante o uso | sinais de uso: usa muito o "Ouvir", pula muitas perguntas, demora muito numa tela | oferece (não impõe): "Quer que eu leia as perguntas?", "Quer uma versão mais curta?", "Quer fazer uma pausa? Seu progresso está salvo." |

**Presets iniciais (hipóteses — validar com as perguntas 15–16 do formulário de validação):**
| Condição / situação | Preset |
|---|---|
| Criança (até 11) | pictograma em todas as opções, texto infantil, Ouvir em destaque, escala de 3, modo "com ajuda" sugerido |
| Autista | linguagem literal, sem metáfora; "pergunta X de N" sempre visível; opções concretas; texto livre só opcional |
| TDAH | 1 pergunta por tela, texto curtíssimo, progresso visível, pausa sugerida a cada 5, retomar de onde parou, respostas por toque |
| Dislexia | Ouvir automático, fonte maior e espaçada, menos texto, ícone em todas as opções |
| Deficiência intelectual | linguagem fácil, figuras, modo "com ajuda" sugerido |
| Deficiência visual | compatível com leitor de tela, alto contraste, nada depende de imagem (pós-MVP) |
| Deficiência auditiva | nada depende de áudio; vídeo em Libras (pós-MVP) |
| Não informou / adulto | padrão: texto normal, 1 pergunta por tela, Ouvir disponível |

Cuidados: preset é ponto de partida, não rótulo (duas pessoas com o mesmo diagnóstico podem precisar de coisas opostas); nunca bloquear opções por diagnóstico; explicar por que a pergunta existe ("só para adaptar"); dado de condição separado do perfil.
**PcD (Rafa, 19h09):** a pergunta de condição inclui deficiências desde o MVP; os presets do MVP cobrem ND, criança e deficiência intelectual; visual (leitor de tela) e auditiva (Libras) ficam para depois.
Implementação: no JSON, cada pergunta ganha variantes (`texto_curto`, `texto_eu_infantil`, áudio via Web Speech API, pictograma); um contexto React `PreferenciasApresentacao` escolhe a variante e o layout. MVP: camadas 0–2 + 1 regra da camada 3; presets de visual/auditiva ficam para depois.

## Questionário dinâmico do portal (pedido do Rafa, 18h30)
Rafa quer que o formulário mude conforme a pessoa: adulto TEA nível 1 → perguntas "normais"; criança → figuras; família → outro jeito; TDAH → outro; dificuldade com textos longos, leitura, foco → adapta.

O que o agente 3 já cobre: por **quem responde** (eu / eu com ajuda / família — muda o texto) e por **idade** (texto infantil, consentimento, módulo trabalho some para crianças), e por **contextos escolhidos** (liga módulos).

Falta: adaptação da **apresentação** por necessidade. Recomendação: adaptar por **como a pessoa prefere responder**, perguntado em 2–3 telas na abertura (ler/ouvir/figuras; textos curtos; 1 pergunta por vez; pausas a cada N perguntas; letra maior), e não pelo diagnóstico. Motivos: diagnóstico é opcional e dado sensível (LGPD art. 11); dois autistas "nível 1" podem precisar de coisas opostas; níveis do DSM-5 são inconsistentes (Weitlauf 2014); TDAH × TEA não determina se a pessoa tem dificuldade de leitura. O diagnóstico, se informado, pode só **pré-marcar** preferências que a pessoa ajusta.

| Sinal | Adaptação |
|---|---|
| Idade até 11 | `texto_eu_infantil`, pictograma grande, botão Ouvir em destaque, modo "com ajuda" sugerido |
| Família respondendo | `texto_familia` ("O que acalma [nome]?"), selo "Família diz", tela de concordância |
| "Textos longos me cansam" | só título da pergunta, sem texto de apoio; opções em 1–3 palavras |
| "Prefiro ouvir" | leitura automática ao abrir a tela |
| "Perco o foco" | 1 pergunta por tela, barra de progresso, pausa sugerida a cada 5 perguntas, retomar de onde parou |
| "Prefiro figuras" | pictograma em todas as opções, menos texto |
| "Prefiro escrever" / adulto | campo "Outro" mais visível, menos pictogramas |

As perguntas 15 e 16 do questionário de validação testam quais dessas adaptações as pessoas realmente pedem.

## Argumentos com número para o pitch
- 80% de 507 adultos autistas no Reino Unido têm dificuldade de ir ao médico (37% dos não autistas); 62% gostariam de mandar o motivo antes (Doherty et al., BMJ Open 2022).
- AASPIRE: 97% dos médicos leram o relatório do paciente autista e 82% acharam útil (Nicolaidis 2016; sem grupo controle).
- Passaporte hospitalar na Irlanda do Norte: usado em 14 de 49 visitas acompanhadas; falha principal é desatualizar → nosso diferencial: digital, por seção, com data de revisão.
- Nenhuma solução brasileira encontrada junta perfil em 1ª pessoa + adultos + vários contextos + acesso por seção (busca não exaustiva).

## Próximos passos
1. Rafa decidir: regra de controle do adulto e adaptação por preferência × por diagnóstico.
2. Passar `questionario-validacao.md` para o Google Forms, testar com 1 pessoa ND, divulgar seg cedo (visitas).
3. Atualizar CSD v7 com as certezas novas (feito) e enviar seg 19h25.
4. Depois da E2: revisar o formulário do portal com os resultados e definir o escopo do MVP (E3).
