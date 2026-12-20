# Questionário de validação — Perfil de apresentação (E2)

Aplicado pelo Google Forms em 29 e 30/11/2026. Antes de divulgar, 5 perguntas foram reescritas depois de um teste com uma pessoa (P1 inclui "ou com deficiência"; P5, P9 e P11 sem a ambiguidade "a pessoa" × "pessoa nova"; P16 virou "Num formulário ou aplicativo, como fica mais fácil entender as perguntas?"). Abaixo, a versão 0.1 original.

Versão 0.1 (29/11/2026). Objetivo: **validar o problema** e descobrir **o que o perfil deve ter, o que mais ajuda e o que não fazer** — antes de construir o portal.
Isto NÃO é o formulário de dentro do portal (esse está em `questionario-perfil.md`/`.json`).

Formato: Google Forms, 1 seção por página, ramificação por "Ir para a seção com base na resposta". Público: pessoa neurodivergente (18+), familiar/responsável e, num ramo curto, profissionais que atendem pessoas ND. Tempo-alvo: 6–8 min.

## Regras de escrita (para o próprio formulário ser acessível)
- Frases curtas, sem metáfora, sem jargão. Toda pergunta tem "Não sei" ou "Prefiro não responder".
- Escalas de 3 pontos. Respostas abertas sempre opcionais e curtas.
- **Fatos antes de soluções.** A ideia do portal só aparece no fim — senão as pessoas dizem "sim" para agradar (os formulários anteriores induziam a pedir ferramenta).
- Não pedir nome nem dados de saúde obrigatórios. Menores de 18 não respondem sozinhos: o responsável responde (pode responder junto com a pessoa).
- Linguagem: "pessoa autista" / "pessoa com TDAH"; nunca "portador", "grau", "birra", "sintomas" (ver glossário em `pesquisa-psicologia.md`).

---

## Seção 1 — Abertura
Texto: "Somos estudantes do SENAC (Hackathon Jovem Programador). Queremos entender como pessoas neurodivergentes são recebidas na escola, na saúde, no trabalho e no lazer. São cerca de 15 perguntas, 7 minutos. É anônimo. Pode pular qualquer pergunta. Não tem resposta errada."

**1. Quem está respondendo?** (única) → ramifica
- Sou uma pessoa neurodivergente (18 anos ou mais) → Seção 2
- Sou familiar ou responsável de uma pessoa neurodivergente → Seção 2
- Sou profissional que atende pessoas neurodivergentes (professor, saúde, terapia, RH, treinador) → Seção 8

## Seção 2 — Sobre a pessoa
Nas perguntas abaixo, "a pessoa" é você ou o seu familiar.

**2. Idade da pessoa** (única): até 11 · 12 a 17 · 18 a 29 · 30 ou mais
**3. A pessoa se identifica como** (múltipla, opcional): autista · TDAH · dislexia · outra · em investigação · prefiro não dizer
**4. A pessoa se comunica principalmente** (múltipla): falando · escrevendo/digitando · com figuras, prancha ou app (CAA) · com gestos · outro

## Seção 3 — O problema: apresentar-se de novo (valida a hipótese central)
**5. Nos últimos 12 meses, quantas vezes você precisou explicar do zero do que a pessoa precisa para alguém novo?** (única)
nenhuma · 1 a 2 · 3 a 5 · 6 ou mais · não sei
**6. Para quem?** (múltipla) — mostrar se 5 ≠ "nenhuma"
professor ou escola · médico, dentista ou hospital · psicólogo ou terapeuta · trabalho (chefe, RH, colegas) · esporte, curso ou lazer · cuidador ou babá · transporte ou serviços · família ou amigos
**7. Para quem foi MAIS difícil explicar?** (única, mesmas opções)
**8. Conte a última vez que isso aconteceu. O que aconteceu?** (aberta curta, opcional)
Ajuda na tela: "Ex.: trocou de professora e ela não sabia que barulho alto atrapalha."
**9. Quando a pessoa nova NÃO sabia, o que aconteceu?** (múltipla)
nada de ruim · a pessoa ficou sobrecarregada ou teve crise · não acreditaram (ex.: "mas ele fala/lê bem") · tratamento inadequado · perdemos tempo explicando · deixamos de ir ou desistimos · outro
**10. Como vocês explicam hoje?** (múltipla)
falando, toda vez · mostrando laudo ou relatório · por WhatsApp/mensagem · documento ou resumo próprio · carteirinha (CIPTEA) ou cordão de girassol · app · não explicamos

## Seção 4 — O que o perfil deve ter
**11. O que é MAIS importante as pessoas saberem antes de conviver com a pessoa?** (marque até 5)
- do que ela gosta e no que é boa
- como falar com ela / como ela se comunica
- o que incomoda (barulho, luz, toque, lugar cheio)
- como avisar mudanças e imprevistos
- sinais de que está sobrecarregada
- o que acalma e o que piora
- como ela pede ajuda
- como explicar uma tarefa
- contato de emergência
- diagnóstico
- remédios e alergias
- outro
**12. O que você NÃO gostaria que fosse mostrado a pessoas novas?** (múltipla, opcional): diagnóstico · remédios · crises que já aconteceram · dificuldades na escola/trabalho · nada · outro
**13. Você mostraria o diagnóstico para…** (múltipla): médico · psicólogo/terapeuta · professor · chefe/RH · treinador · ninguém · depende da pessoa

## Seção 5 — O que NÃO fazer
**14. O que mais atrapalha quando alguém novo tenta ajudar?** (múltipla)
falar como se fosse criança · ignorar a pessoa e falar só com o acompanhante · tocar sem avisar · mandar "se acalmar" · pedir laudo para acreditar · muitas perguntas de uma vez · usar palavras como "birra" ou "grau" · outro
**15. O que dificulta quando você preenche um formulário ou cadastro?** (múltipla) — *alimenta o questionário dinâmico do portal*
textos longos · muitas perguntas na mesma tela · ter que escrever · perguntas confusas ou com duplo sentido · falta de figuras/exemplos · ter pouco tempo · me distraio e perco onde parei · letras pequenas · nada disso
**16. Como prefere receber uma pergunta?** (múltipla): lendo · ouvindo · com figuras · com exemplo · vídeo curto

## Seção 6 — Controle e uso (só agora aparece a ideia)
Texto: "Estamos pensando num perfil on-line, feito pela pessoa ou pela família, que ela mostra só para quem quiser, escolhendo o que cada um vê."
**17. Se a pessoa é adulta, quem deve poder mudar o perfil?** (única): só ela · ela e a família · a família, se ela não conseguir · não sei
**18. Quanto tempo você aceitaria gastar para montar esse perfil uma vez?** (única): até 5 min · 5 a 15 min · mais de 15 min · não usaria
**19. Um professor ou profissional poder sugerir "isto funcionou hoje" (você aprova antes de entrar no perfil) seria:** útil · tanto faz · me incomodaria · não sei
**20. Você usaria?** sim · talvez · não — **Por quê?** (aberta curta, opcional)

## Seção 7 — Encerramento
**21. Quer testar o protótipo nesta semana? Deixe um e-mail ou WhatsApp (opcional).** — *gera os testadores do MVP (critério 2)*
Texto final: "Obrigado! Suas respostas ajudam a construir algo útil de verdade."

## Seção 8 — Ramo profissional (curto)
**P1. Você atende como** (única): professor/escola · saúde (médico, enfermagem, dentista) · terapia (psicologia, fono, TO) · trabalho/RH · esporte/lazer
**P2. Quando chega uma pessoa neurodivergente nova, como você descobre do que ela precisa?** (múltipla): a família conta · a própria pessoa conta · laudo/relatório · descubro na prática, errando · não descubro
**P3. Quanto tempo leva até saber o que funciona com ela?** (única): 1 encontro · algumas semanas · meses · nunca fica claro
**P4. Você leria um perfil de 1 página enviado antes do primeiro encontro?** sim · talvez · não — **O que precisa ter / não pode ter?** (aberta curta)
**P5. Gastaria 30 segundos para sugerir "o que funcionou hoje"?** sim · às vezes · não
→ Seção 7

---

## Mapa: pergunta → hipótese/decisão que ela testa
| Pergunta | Testa |
|---|---|
| 5–10 | Hipótese central: recontar a história é frequente e causa dano; em quais contextos dói mais (decide os módulos do MVP) |
| 11 | Quais seções do perfil importam (núcleo × módulos) |
| 12–13 | Visibilidade por seção; diagnóstico desligado por padrão |
| 14 | O que NÃO fazer (orienta textos e o glossário) |
| 15–16 | Quais adaptações o questionário dinâmico do portal precisa ter |
| 17 | Regra de controle do adulto (LBI × família) |
| 18 | Tamanho máximo do questionário do portal |
| 19, P5 | Se o registro "o que funcionou hoje" entra no MVP |
| 20–21 | Interesse real + lista de testadores do MVP |
| P2–P4 | Lado de quem recebe: leria o perfil? (suposição mais fraca da CSD) |

## Como usar
- Meta mínima até ter 01/12 19h25: **15+ respostas**, com pelo menos 5 adultos ND e 3 profissionais fora da escola.
- Divulgar: grupos de famílias, AMA, FCEE, CERTEA, APAE (visitas de seg 30/11), contatos da equipe.
- Na E2 e no pitch, usar números (ex.: "X de Y precisaram se explicar 3+ vezes no ano") e 1–2 relatos da pergunta 8.
- Teste antes de divulgar: 1 pessoa ND responde e diz o que confundiu.
