# PRD — MVP do portal de perfil de apresentação

Versão 1 (29/11/2026). Fonte das decisões: `docs/pesquisa/sintese-portal.md`.

> Este é o escopo planejado no início do hackathon. Ficaram fora do que foi entregue: entrar com digital ou rosto (passkey) e a tela de resumo separada. O que o app faz hoje está no [README](../README.md); as mudanças de rumo, em [decisoes.md](decisoes.md).

## 1. Problema
A cada pessoa nova (professor, médico, psicóloga, chefe, treinador), a pessoa neurodivergente ou a família precisa recontar do zero quem ela é e do que precisa — e a informação se perde, não é acreditada ou não chega a quem precisa. Evidência: 80% de 507 adultos autistas têm dificuldade de ir ao médico e 62% gostariam de mandar informação antes (Doherty 2022); passaportes em papel falham por desatualizar (usados em 14 de 49 visitas na Irlanda do Norte); entrevistas da equipe (professoras e mães) apontam falha de comunicação entre quem conhece a pessoa e quem a recebe.

## 2. Usuários
| Papel | Quem | O que faz |
|---|---|---|
| Dono | pessoa ND adulta; ou responsável de menor | responde, aprova, compartilha, revoga |
| Gestor família | familiar autorizado pela pessoa | responde "no lugar" ou "com", acrescenta |
| Convidado | professor, saúde, terapeuta, trabalho, lazer, cuidador, familiar | vê as seções liberadas por link; sugere "dica que funcionou" |

## 3. Escopo do MVP
**Entra**
1. Login por e-mail e senha (dono e família), sem esperar e-mail de confirmação. Depois de criar a conta, oferta de "Entrar com digital ou rosto" (passkey do Supabase, experimental). Botão "Ver demonstração" na página inicial entra num perfil fictício (Bruno ou Theo). Convidado não precisa de conta (link com token).
2. Abertura adaptativa (camadas 0–2): quem responde, idade, consentimento (<12), autorização da pessoa (adulto no modo família), condição opcional, preferências de apresentação, contextos de uso.
3. Questionário: núcleo (12) + módulos por contexto (escola, saúde, terapia, trabalho, lazer, casa, crise) + opcionais sensíveis (diagnóstico, remédios, alergias, contato). Ramificação por `showIf`. 1 pergunta por tela.
4. Adaptação da apresentação por preset (condição/idade) + preferências, e **1 regra de adaptação durante o uso** (camada 3).
5. Resumo + aprovação pela pessoa; acréscimos da família.
6. Perfil do dono: seções com selos de origem e data de revisão.
7. Compartilhar: escolher papel → seções pré-marcadas (ajustáveis) → prévia "Ver como" → link com expiração; lista de acessos; revogar.
8. Visão do convidado: só seções liberadas, marca "visto por [papel] em [data]", botão "Sugerir dica que funcionou".
9. Aprovar/rejeitar dicas.
10. Rodapés fixos: ajuda agora (CVV 188, SAMU 192, CAPS) e "não é prontuário". Tela de créditos ARASAAC.
11. Seeds fictícios: Theo (8, com a mãe) e Bruno (24, sozinho).

**Fica fora (visão para o pitch)**
Login por link mágico e confirmação de e-mail (precisam de serviço de e-mail próprio); presets para deficiência visual (leitor de tela completo) e auditiva (Libras); fluxo com documento de decisão apoiada/curatela; exportar PDF; upload de laudo; notificações; app mobile; IA; integração com escola/PEI ou prontuário; chat.

## 4. Questionário adaptativo (diferencial)
| Camada | Pergunta/sinal | Efeito |
|---|---|---|
| 0 | quem responde · faixa etária | texto "eu"/"família"; criança → figuras grandes, texto infantil, Ouvir em destaque |
| 1 | condição (opcional): autista, TDAH, dislexia, outra ND, def. visual, auditiva, física, intelectual, prefiro não dizer | aplica preset; por padrão usada **só para adaptar** |
| 2 | preferências: ler/ouvir/figuras · texto curto · 1 por vez · pausas · escolher ou escrever | pré-marcadas pelo preset; pessoa confirma/muda; **preferência vence preset** |
| 3 | sinais de uso | oferece (não impõe) ajuste |

Presets MVP: criança, autista, TDAH, dislexia, deficiência intelectual, padrão. Detalhes em `docs/arquitetura.md` §4.
Regra da camada 3 no MVP: se a pessoa usou "Ouvir" em 3 das últimas 5 telas e a leitura automática está desligada → "Quer que eu leia as perguntas sozinho?". (Opcional se sobrar tempo: 3 "Pular" seguidos → "Quer uma versão mais curta?"; 60 s parado → "Quer pausar? Está salvo.")

## 5. Fluxos principais
1. **Adulto sozinho:** entrar → abertura → núcleo → módulos → opcionais → resumo → aprovar → compartilhar com gestor do trabalho (seção trabalho + núcleo) → gestor abre link.
2. **Família com criança:** responsável entra → "Eu, com ajuda" → consentimento → criança responde com figuras/áudio → mãe acrescenta no resumo → criança aprova → compartilhar com professora.
3. **Família por adulto que não autoriza:** perfil criado como "não autorizado pela pessoa" → botão Compartilhar bloqueado com explicação.
4. **Convidado:** abre link → vê seções → sugere dica → dono aprova → dica entra no perfil.

## 6. Critérios de aceite (MVP pronto)
- [ ] Os 4 fluxos acima funcionam de ponta a ponta no deploy da Vercel.
- [ ] Convidado com link de "professor" não consegue ler seções não liberadas nem pela API (testado chamando a RPC com outro `secao_id`).
- [ ] Link revogado ou expirado mostra "Este link não está mais ativo".
- [ ] Mudar de "texto" para "ouvir" ou para "figuras" muda a apresentação imediatamente; criança vê texto infantil.
- [ ] Regra da camada 3 dispara na demo.
- [ ] Navegável só com teclado; Lighthouse acessibilidade ≥ 90.
- [ ] Nenhum termo da lista proibida em textos de interface (grep).
- [ ] Seeds Theo e Bruno carregáveis para a demo.

## 7. Teste com usuários (para o pitch)
3–5 pessoas (2 pessoas que montam o próprio perfil, 1–2 famílias, 1 profissional). Medir: tempo do núcleo, perguntas puladas, o que confundiu, se o convidado entendeu o perfil em < 1 min, nota 1–3 de utilidade. Registrar frases e números para o pitch.

## 8. Roteiro da demo (pitch, ~60 s de tela)
Bruno, 24, TDAH + dislexia → escolhe "Lendo" e texto curto na abertura → no questionário toca "Ouvir" em 3 perguntas → camada 3 oferece leitura automática (escolher "Ouvindo" na abertura já liga a leitura, e aí a sugestão não aparece) → perfil pronto → compartilha só "Trabalho + núcleo" com o gestor → "Ver como gestor" (sem diagnóstico) → gestor sugere dica → Bruno aprova. Corte rápido: Theo, 8, com figuras.
