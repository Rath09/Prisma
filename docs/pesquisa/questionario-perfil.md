# Questionário do perfil de apresentação (Desafio 06)

Versão 0.1. O esquema completo está em `questionario-perfil.json` (68 itens, JSON validado com `python3 -m json.tool`).
Tudo que não vem da pesquisa anterior da equipe nem das fontes citadas no fim é **decisão de design** (DD) e precisa ser testado.

---

## 0. Decisão principal: um formulário só

**DD:** um único formulário, com os **mesmos IDs de pergunta** nos três modos. O que muda é só o texto exibido e o selo de origem da resposta.

| Modo (A01) | Texto exibido | Origem gravada | Quem aprova o resumo |
|---|---|---|---|
| `eu`: "Só eu" | `texto_eu` (ou `texto_eu_infantil` para crianças, quando houver) | `eu` | a pessoa |
| `eu_com_ajuda`: "Eu, com ajuda" | `texto_eu`, e a pessoa escolhe as respostas | `eu_com_ajuda` + relação do ajudante | a pessoa |
| `familia`: "Família, no lugar da pessoa" | `texto_familia` + `rotulo_familia` | `familia` | a pessoa, se puder; se não, o perfil fica marcado "não revisado pela pessoa" |

**Por que não fazer dois formulários:** com o mesmo ID, "Eu digo" e "Minha família diz" ficam lado a lado **na mesma pergunta** do perfil. Com dois formulários, a equipe teria de juntar os dois e manter duas versões em 3 dias. Só duas telas existem apenas para a família: o consentimento (A05) e a concordância do adulto (A06).

**Como o ajudante entra sem atrapalhar (DD):** no modo `eu_com_ajuda`, o ajudante não comenta pergunta por pergunta. Ele pode **acrescentar** na tela de resumo ("Acrescentar o que a família observa"), seção por seção. O acréscimo vira um registro novo com `e_acrescimo: true` e **nunca apaga** a resposta da pessoa.

---

## 1. Fluxo de abertura

Fluxo completo: **Abertura → tela de tempo → Núcleo (12) → Módulos escolhidos → "Quer colocar informações de saúde?" → Resumo → Aprovação → Compartilhar por seção**

| Tela | Versão "Eu" / versão "Família" | Opções (pictograma) | Regra |
|---|---|---|---|
| A01 | Quem está respondendo? | Só eu (pessoa) · Eu, com ajuda (ajudar) · Família, no lugar da pessoa (família) | Define o modo |
| A02 | Quem está me ajudando? / Qual é a sua relação com a pessoa? | Mãe ou pai · Avó ou avô · Irmã ou irmão · Outro familiar · Cuidador ou profissional | Só aparece se houver ajudante ou família. O nome vem da conta logada (automático) |
| A03 | Meu nome ou apelido / Nome ou apelido da pessoa | texto curto | Preenche o `[nome]` |
| A04 | Minha idade / Qual é a idade de [nome]? | Até 11 anos · 12 a 17 anos · 18 anos ou mais | DD: pede a faixa, não a data de nascimento, para coletar menos dados |
| A05 | **Consentimento em destaque** (sempre no texto da família) | Sim, autorizo · Agora não | Só para quem tem até 11 anos. Exige a conta do responsável. Se a criança escolheu "Só eu", a tela diz "Chame um adulto responsável". "Agora não" encerra sem salvar |
| A06 | [nome] sabe deste perfil e concorda com ele? | Sim, concorda · Não consegue dizer agora · Ainda não perguntamos | Só para adulto no modo família. "Ainda não" impede compartilhar até a pessoa aprovar |
| A07 | Onde eu quero usar meu perfil: **aprender e fazer** | Escola ou estudo · Trabalho (some para quem tem até 11 anos) · Esporte ou lazer · Nenhum destes | Liga os módulos |
| A08 | Onde eu quero usar meu perfil: **cuidado** | Saúde e consultas · Terapia · Casa e cuidadores · Momentos de crise · Nenhum destes | Liga os módulos |
| (tela de tempo) | "Seu perfil tem N perguntas. Cerca de M minutos. Dá para parar e continuar depois." | — | N e M são calculados com `tempo_estimado_seg` |

DD: os 6 contextos mais a crise passariam do limite de ~5 opções por tela, por isso foram divididos em duas telas temáticas. "Nenhum" e "Nada disso" desmarcam as outras opções.

---

## 2. Classificação dos campos

### 2.1 Automáticos (sem pergunta)

| ID | Campo | Como é derivado |
|---|---|---|
| AU01/AU02 | criado_em / atualizado_em | carimbo de hora no salvamento automático |
| AU03 | respondente | sessão do Supabase Auth |
| AU04 | modo | A01 |
| AU05 | faixa_etaria | A04: criança (<12) / adolescente (12–17) / adulto (18+) |
| AU06 | dono | adulto → a pessoa; menor → o responsável; adulto com A06 = "não consegue" → `responsavel_apoio` (marcado e revisável) |
| AU07 | secoes_ativas | núcleo + A07/A08 + seção opcional |
| AU08 | usou_ouvir | contagem de cliques no botão Ouvir |
| AU09 | nivel_leitura | criança → infantil |
| AU10 | consentimento | conta, data e versão do termo |
| AU11 | status_aprovacao | rascunho / aguardando_pessoa / aprovado / pessoa_nao_pode_revisar |
| AU12/AU13 | versao_questionario / tempo_gasto | constante / cronômetro |

### 2.2 Núcleo: 12 perguntas principais + até 4 aprofundamentos

Toda pergunta tem "Não sei", "Pular", "Ouvir" e pictograma. "Outro" fica em quase todas. `[P]` marca as perguntas que vieram do esboço escolar da equipe e foram generalizadas para qualquer contexto.

| # | ID | Versão "Eu" | Versão "Família" | Tipo | Opções (resumo) | Aprofundamento (anunciado "Mais 1 pergunta sobre isso") |
|---|---|---|---|---|---|---|
| 1 | N01 | Coisas que eu gosto `[P]` | Coisas que [nome] gosta | múltipla | jogos, artes, música, animais/natureza, movimento | — |
| 2 | N02 | O que as pessoas admiram em mim | O que vocês admiram em [nome] | múltipla | memória, criatividade, honestidade, jeito de ajudar, o que sei sobre o que gosto | — |
| 3 | N03 | Como eu me comunico melhor | Como [nome] se comunica melhor | múltipla | falando, escrevendo, figuras/apontando, gestos, sim ou não | N03a "Qual app ou prancha eu uso?" (se escolher figuras ou gestos) |
| 4 | N04 | Como eu entendo melhor uma explicação `[P]` | Como [nome] entende melhor uma explicação | múltipla | por escrito, figura ou exemplo, mostrando, uma coisa de cada vez, devagar e repetindo | — |
| 5 | N05 | O que me incomoda muito `[P]` | O que incomoda muito [nome] | múltipla | barulho, luz, cheiros, toque sem avisar, lugar cheio, nada disso | N05a "O que me ajuda com isso" (fone, pausa, óculos/boné, avisar antes de tocar, perto da porta) |
| 6 | N06 | Quando o plano muda de repente, para mim é `[P]` | … para [nome] é | escala3 | Tranquilo · Um pouco difícil · Muito difícil | N06a "Como eu prefiro receber avisos" (se for difícil) |
| 7 | N07 | Sinais de que está demais para mim `[P]` | Sinais de que está demais para [nome] | múltipla | ficar em silêncio, cobrir ouvidos/olhos, mexer mais o corpo, chorar/gritar, sair do lugar | — |
| 8 | N08 | O que me acalma `[P]` | O que acalma [nome] | múltipla | lugar calmo, música/fone, objeto, respirar/contar, alguém de confiança | — |
| 9 | N09 | O que não me ajuda quando estou mal | O que não ajuda [nome] quando está mal | múltipla | muitas perguntas, tocar sem avisar, falar alto, mandar se acalmar, gente olhando | — |
| 10 | N10 | Como eu peço ajuda `[P]` | Como [nome] pede ajuda | única | falo direto, sinal/cartão, escrevo/mensagem, "às vezes não consigo: me pergunte" | N10a "Qual é o meu sinal?" (se escolher sinal) |
| 11 | N11 | O que é importante para mim | O que é importante para [nome] | múltipla | saber o que vai acontecer, tempo para responder, **acreditarem quando digo que é difícil**, pausas, meu ritmo | — |
| 12 | N12 | Uma coisa que eu quero que todos saibam sobre mim | Uma coisa que todos deveriam saber sobre [nome] | texto curto | 3 exemplos editáveis, opcional | — |

Cada evidência dos usuários tem pelo menos uma pergunta:

| Evidência | Pergunta |
|---|---|
| "Escolher é mais fácil que escrever" | 11 das 12 são de escolha; T02 pergunta como a pessoa prefere falar do que sente |
| Uma tarefa por vez, instrução escrita | N04, E02, W01 |
| Mudança de rotina e imprevistos | N06 + N06a |
| Sobrecarga sensorial | N05 + N05a |
| Crises | N07, N08, N09 e o módulo de crise |
| Não sabem pedir ajuda | N10 (opção "me pergunte") |
| Professores não acreditam no diagnóstico de quem lê bem | N11 "acreditarem…", N12, e o diagnóstico é opcional |
| Ninguém sabia regular o aluno | N08 + N09 + K01 |
| Aviso prévio em hospitais | N06a, S01 |

O que foi para os módulos: "onde sentar" e "ler em voz alta" agora são E01 e E03, porque só fazem sentido na escola.

### 2.3 Módulos por contexto

| Módulo | Pergunta (versão "Eu") | Tipo |
|---|---|---|
| **Escola/estudo** (4) | E01 Onde eu gosto de sentar · E02 O que me ajuda numa tarefa longa · E03 Ler em voz alta na frente da turma, para mim é (Tranquilo / Só se eu escolher / Prefiro não) · E04 O que me ajuda em provas | única, múltipla, escala3, múltipla |
| **Saúde/consultas** (4) | S01 O que me ajuda antes de uma consulta (passo a passo, foto do lugar, primeiro horário, esperar fora até me chamarem, levar meu objeto) · S02 O que me ajuda num exame (explicar antes de tocar, mostrar o instrumento, um sinal para parar, falar comigo e não só com quem me acompanha) · S03 Como eu mostro que algo dói (inclui "às vezes não percebo: me pergunte") · S04 Com quem o profissional deve falar | múltipla ×3, única |
| **Terapia** (3) | T01 O que eu quero trabalhar na terapia · T02 Como é mais fácil falar do que eu sinto (cartões, desenho, escrita, conversar jogando, não falar no começo) · T03 Eu gosto quando a sessão… | múltipla ×3 |
| **Trabalho** (4, só a partir de 12 anos) | W01 Como eu prefiro receber tarefas · W02 O que me ajuda no lugar de trabalho · W03 Como eu prefiro receber retorno · W04 No trabalho, eu prefiro (mensagem em vez de ligação, aviso de reunião, pauta, eventos sociais opcionais) | múltipla ×4 |
| **Esporte/lazer** (4) | L01 Como eu aprendo um movimento ou jogada · L02 Perder ou mudar a regra do jogo, para mim é (escala3) · L03 O que me ajuda no treino · L04 Abraço ou contato no jogo, para mim é (Gosto / Só se avisarem / Prefiro sem) | múltipla, escala3, múltipla, escala3 |
| **Casa/cuidadores** (3) | C01 O que me ajuda na rotina de casa · C02 Sobre comida, é bom saber · C03 O que me ajuda no banho, ao vestir e se arrumar | múltipla ×3 |
| **Crise** (4) | K01 Numa crise, o que as pessoas devem fazer · K02 Toque numa crise, para mim é (Ajuda / Só se eu deixar / Não me toque) · K03 Numa crise, eu consigo falar (Sim / Às vezes / Não) · K04 Depois de uma crise, eu preciso de | múltipla, escala3 ×2, múltipla |

DD: os sinais de crise e o que acalma ficam no **núcleo** (N07–N09). Assim, mesmo sem o módulo de crise, todo perfil já diz o básico sobre como regular a pessoa. O módulo de crise acrescenta o que fazer durante e depois.

### 2.4 Opcional/sensível (depois dos módulos, só se X00 = "Sim")

| ID | Campo | Formato no MVP | Visibilidade padrão |
|---|---|---|---|
| X01 | Diagnóstico | múltipla: TEA, TDAH, Dislexia, Em investigação, Prefiro não dizer, Outro | saúde, terapeuta |
| X02 | Remédios (nome e horário) | texto curto livre | saúde, cuidador, família |
| X03 | Alergias | texto curto | saúde, cuidador, lazer, professor, família |
| X04 | Contato de emergência | texto curto (nome e telefone) | professor, saúde, lazer, cuidador, trabalho |

**Fica fora do MVP:** envio de laudo ou documentos, CID, histórico clínico, dose estruturada e lembrete de remédio, CPF, cartão SUS ou plano de saúde, integração com prontuário, exportar PDF, notificações, verificação forte da identidade do responsável.

---

## 3. Linguagem por quem responde e por idade

**Regras (DD):**
- O título está sempre em 1ª pessoa e já é o texto do perfil ("O que me acalma"). Assim, a pergunta e o perfil usam as mesmas palavras.
- Frases com até ~10 palavras, verbos concretos, sem hipótese ("se você fosse…"), sem metáfora e sem rótulo de déficit.
- Evitar adjetivos com gênero ("nervoso/nervosa"): "Só eu", "Meu nome ou apelido", "Toque numa crise", "Esperar fora até me chamarem".
- As opções são substantivos ou infinitivos que funcionam nas duas vozes. Quando há "me/meu/eu", a opção tem `rotulo_familia` (41 casos no JSON). Exemplo: "Às vezes não consigo: me pergunte" vira "Às vezes não consegue: pergunte".
- **Dois níveis de leitura:** `texto_eu` serve de ~8 anos a adulto. Para crianças, `texto_eu_infantil` substitui o texto quando existe (N04, C02). Crianças que ainda não leem usam o modo "Eu, com ajuda" com o botão Ouvir.
- Botões do mesmo tamanho. "Sim" e "Não" com o mesmo comprimento ("Sim" / "Agora não", "Sim, autorizo" / "Agora não").

| ID | Eu (padrão) | Eu (infantil) | Família |
|---|---|---|---|
| N04 | Como eu entendo melhor uma explicação | Como eu entendo melhor quando alguém me explica | Como [nome] entende melhor uma explicação |
| N10 opção | Às vezes não consigo: me pergunte | (igual) | Às vezes não consegue: pergunte |
| C02 | Sobre comida, é bom saber | Sobre a minha comida | Sobre comida, é bom saber que [nome] |

**Selo de origem no perfil final:**

| Situação | Como aparece |
|---|---|
| modo `eu` | **Eu digo:** Música, fone |
| modo `eu_com_ajuda` | **Eu digo** (com ajuda da mãe): Música, fone |
| modo `familia` | **Família diz** (mãe): Música, fone |
| Acréscimo do adulto | Abaixo da resposta original: **Mãe acrescenta:** "Abraço apertado, só depois." |
| "Não sei" + acréscimo | **Eu digo:** Não sei · **Mãe acrescenta:** Cobrir os ouvidos |
| Respostas diferentes | As duas aparecem lado a lado. Nada é juntado nem apagado |
| Status AU11 | Faixa no topo: "Revisado por [nome] em 12/11" ou "Ainda não revisado pela pessoa" |

---

## 4. Visibilidade padrão por papel (o dono pode mudar)

Papéis: **Prof.** (professor e coordenação), **Saúde** (médico, enfermagem, hospital), **Terap.** (psicólogo, TO, fono), **Trab.** (gestor, RH), **Lazer** (treinador, instrutor), **Cuid.** (cuidador, babá), **Fam.** (familiar convidado). O dono vê tudo.

| Seção / campo | Prof. | Saúde | Terap. | Trab. | Lazer | Cuid. | Fam. |
|---|---|---|---|---|---|---|---|
| Nome (A03) e Núcleo N01–N12 | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Escola | ✔ | | ✔ | | | | ✔ |
| Saúde | | ✔ | | | | ✔ | ✔ |
| Terapia | | | ✔ | | | | ✔ |
| Trabalho | | | | ✔ | | | |
| Esporte/lazer | | | | | ✔ | ✔ | ✔ |
| Casa | | | | | | ✔ | ✔ |
| Crise | ✔ | ✔ | ✔ | — (DD: o adulto liga se quiser) | ✔ | ✔ | ✔ |
| X01 Diagnóstico | | ✔ | ✔ | | | | |
| X02 Remédios | | ✔ | | | | ✔ | ✔ |
| X03 Alergias | ✔ | ✔ | | | ✔ | ✔ | ✔ |
| X04 Contato de emergência | ✔ | ✔ | | ✔ | ✔ | ✔ | |
| Abertura e automáticos | só o dono. A origem aparece como selo em cada resposta |

**DD para o MVP:** o JSON traz a visibilidade padrão **por pergunta**, mas o dono controla **por seção**. Cada item sensível (X01–X04) conta como uma seção própria. Na tabela do Supabase: `acesso(perfil_id, convidado_id, papel, secao_id, concedido_em, revogado_em)`. Antes de compartilhar, o dono vê uma prévia "Ver como [papel]".

---

## 5. Tamanho e tempo (estimativa da equipe, a medir em teste)

Tempo-base por tela (DD): múltipla 35 s, única 30 s, escala3 25 s, texto 45 s, aprofundamento 20–25 s, telas de abertura 15–20 s.

| Bloco | Principais (contam no "X de N") | Tempo só das principais | Com todos os aprofundamentos |
|---|---|---|---|
| Abertura (não conta) | — | ~2 min (6 telas no caso comum) | ~2,7 min (8 telas) |
| **Núcleo** | 12 | **~7 min** | **~8,5 min** (abaixo da meta de 10) |
| Escola | 4 | ~2 min | — |
| Saúde | 4 | ~2 min | — |
| Terapia | 3 | ~1,8 min | — |
| Trabalho | 4 | ~2,3 min | — |
| Esporte/lazer | 4 | ~2 min | — |
| Casa | 3 | ~1,8 min | — |
| Crise | 4 | ~1,9 min | — |
| Opcional/sensível | 5 telas (não contam) | ~2,4 min | — |

Exemplo: núcleo com 3 módulos dá ~15 min no total. A tela de tempo avisa isso e sugere fazer o núcleo hoje e os módulos depois. O salvamento automático permite parar a qualquer momento.

---

## 6. Esquema JSON (resumo)

Arquivo: `src/data/questionario-perfil.json`. Campos obrigatórios de cada item: `id, secao, tipo, texto_eu, texto_familia, opcoes[{valor, rotulo, rotulo_familia?, pictograma:{busca_arasaac_pt}, showIf?}], permite_outro, showIf, obrigatoria, sensivel, visibilidade_padrao, faixa_etaria`.
Campos extras: `permite_nao_sei, permite_pular, conta_no_contador, tempo_estimado_seg, aprofundamento_de, aviso_antes, texto_eu_infantil, perfil_titulo, derivacao` (automáticos) e `nota`.

`showIf`: `{"campo","op","valor"}` com `op` ∈ `igual | em | inclui | inclui_algum | respondida`, combinados com `{"todos":[…]}` ou `{"algum":[…]}`. Valores especiais: `_nao_sei`, `_pulou`, `_outro`. Uma opção também pode ter `showIf` (é assim que "Trabalho" some para crianças).
`obrigatoria: true` só na abertura, e mesmo ali "Não sei" é aceito onde faz sentido. No núcleo, tudo pode ser pulado.

`busca_arasaac_pt` é o **termo de busca** do pictograma, não o ID. A equipe escolhe o ID e guarda o arquivo localmente antes da demonstração.

Exemplo de item:
```json
{"id":"N06a_avisos","secao":"nucleo","tipo":"multipla",
 "texto_eu":"Como eu prefiro receber avisos","texto_familia":"Como [nome] prefere receber avisos",
 "showIf":{"campo":"N06_mudanca","op":"em","valor":["um_pouco","muito"]},
 "aprofundamento_de":"N06_mudanca","aviso_antes":"Mais 1 pergunta sobre isso","conta_no_contador":false}
```

---

## 7. Exemplos de perfil gerado (dados fictícios)

### Caso 1: Theo, 8 anos. Modo "Eu, com ajuda" (mãe). Contextos: escola, esporte/lazer (futebol), saúde, crise. Opcional: sim.

**Núcleo (igual para todos os papéis)**

| Título | Resposta e origem |
|---|---|
| Sobre mim: coisas que eu gosto | **Eu digo** (com ajuda da mãe): Animais, Jogos, Outro: "trens" |
| O que admiram em mim | **Eu digo:** Minha memória · **Mãe acrescenta:** sabe o nome de todas as estações de trem |
| Como eu me comunico | **Eu digo:** Falando, Sim ou não · **Mãe acrescenta:** quando fica muito agitado, para de falar e aponta |
| Como me explicar algo | Mostrando como se faz; Uma coisa de cada vez |
| O que me incomoda muito → o que ajuda | Barulho, Lugar cheio → Fone abafador, Sair um pouco |
| Mudança de plano de repente → como me avisar | Muito difícil → Agenda de figuras, Dizendo o que vem depois |
| Sinais de que está demais para mim | **Eu digo:** Não sei · **Mãe acrescenta:** Cobrir os ouvidos, Mexer mais o corpo |
| O que me acalma / O que não me ajuda | Meu trem de brinquedo, Lugar calmo / Muitas perguntas juntas, Falar alto comigo |
| Como eu peço ajuda | Às vezes não consigo: me pergunte |
| O que é importante para mim | Saber o que vai acontecer; Ter pausas |
| Meu recado | "Eu gosto de trens. Se o barulho for alto eu preciso sair." |

Faixa no topo: "Revisado por Theo com a mãe em 20/11. Consentimento do responsável registrado."

| Quem vê | Além do núcleo, vê |
|---|---|
| **Professora** | Escola: sentar perto da porta; tarefa longa dividida em partes e saber quanto falta; ler em voz alta: prefiro não; provas: sala calma, uma pergunta por vez. **Crise:** falar pouco, dar espaço, oferecer o fone; toque: só se eu deixar (mãe: abraço apertado, só depois que parar de gritar); falar numa crise: às vezes; depois: descanso e água. Alergia: camarão. Contato: Ana (mãe), (48) 90000-0000 |
| **Pediatra** | Saúde: saber o passo a passo, esperar fora até chamarem, levar o trem; no exame: explicar antes de tocar, mostrar o instrumento; dor: **Eu digo:** Não sei · **Mãe acrescenta:** fica diferente do normal, às vezes não percebe dor; falar com os dois. Crise (igual à professora). **Diagnóstico: TEA.** Alergia. Contato |
| **Treinador de futebol** | Lazer: aprende vendo e fazendo junto; perder ou mudar a regra: muito difícil; no treino: lugar combinado para pausa, falar de perto sem gritar; contato no jogo: só se avisarem. Crise. Alergia. Contato. **Não vê** o diagnóstico nem a seção de saúde |

### Caso 2: Bruno, 24 anos. Modo "Só eu". Contextos: estudo (faculdade), trabalho, saúde, terapia. Sem crise. Opcional: sim.

**Núcleo (todas as respostas com selo "Eu digo")**

| Título | Resposta |
|---|---|
| Coisas que eu gosto | Jogos, Música, Outro: "programação" |
| O que admiram em mim | Criatividade; O que sei sobre o que gosto |
| Como eu me comunico / Como me explicar algo | Escrevendo ou digitando / Por escrito, Com exemplo |
| Incomoda → ajuda | Barulho, Luz forte → Fone abafador |
| Mudança de plano → avisos | Um pouco difícil → Por escrito, Com antecedência |
| Sinais / Acalma / Não ajuda | Mexer mais o corpo, Ficar em silêncio / Música, Outro: "caminhar 5 min" / Muitas perguntas juntas, Gente olhando |
| Peço ajuda / Importante | Escrevo ou mando mensagem / Ter tempo para responder; Acreditarem quando digo que é difícil |
| Meu recado | "Leio devagar e troco letras. Prefiro receber o texto antes da reunião." |

Bruno **desligou o X04 (contato de emergência) para o trabalho**, que estava ligado por padrão.

| Quem vê | Além do núcleo, vê |
|---|---|
| **Gestor** | Trabalho: tarefa por escrito, um pedido por vez, resumo depois da reunião; fone e pausas curtas; retorno por escrito e com exemplo; mensagem em vez de ligação, reunião com pauta. **Não vê** diagnóstico, remédio nem contato |
| **Professor da faculdade** | Estudo: longe do barulho; lista de passos e mais tempo; ler em voz alta: só se eu escolher; provas: mais tempo, lerem as perguntas para mim. Contato de emergência (padrão do papel professor) |
| **Psicóloga** | Terapia: organizar minha rotina, medo e preocupação; falar do que sinto escrevendo; sessão que termina com resumo escrito. **Diagnóstico: TDAH, Dislexia** |
| **Médica** | Saúde: saber o passo a passo; uma coisa de cada vez; dor: falo; falar comigo. Diagnóstico. Remédio: "1 contínuo, de manhã". Contato: Carla (irmã), (48) 90000-0001 |

---

## 8. Riscos e decisões em aberto

| # | Risco ou decisão | Proposta |
|---|---|---|
| 1 | **Nada disso foi validado com pessoas ND.** As listas de opções e os tempos são decisões de design | Antes do pitch, teste rápido com 3–5 alunos ou famílias do SENAC: medir tempo, ver quais opções ninguém entende e quais respostas vão para "Outro" |
| 2 | **Família controlando o perfil de um adulto.** A LBI garante capacidade civil plena, e a curatela atinge só atos patrimoniais e negociais (fonte abaixo) | O modo `responsavel_apoio` é exceção marcada no perfil, e a pessoa pode retomar o controle quando quiser. **Em aberto:** o que comprova "não consegue". Consultar alguém da área jurídica |
| 3 | **Adolescentes de 12 a 17 anos.** O consentimento destacado da LGPD é exigido para crianças. Para adolescentes, vale o princípio do melhor interesse | DD: o responsável controla e o adolescente aprova o resumo e vê quem tem acesso. **Em aberto:** o adolescente pode bloquear uma seção para os pais? |
| 4 | **Dados de saúde são sensíveis** (diagnóstico, remédio) | No hackathon, só dados fictícios. RLS no Supabase por `secao_id`. Diagnóstico desligado por padrão para escola, trabalho e lazer |
| 5 | **Pessoa e família discordam** | As duas respostas aparecem lado a lado. **Em aberto:** a pessoa pode *ocultar* (não apagar) um acréscimo da família? Sugestão: adulto sim; criança com mediação |
| 6 | **Licença ARASAAC CC BY-NC-SA 4.0:** proíbe uso comercial, exige atribuição e que derivados usem a mesma licença | Tela de créditos com autor e licença. Se o produto virar comercial, rever a licença ou trocar os pictogramas |
| 7 | **Web Speech API:** as vozes em pt-BR dependem do navegador e do sistema (DD: verificar nos dispositivos do SENAC) | Testar nos computadores e celulares usados na demonstração. Se não houver voz pt-BR, esconder o botão Ouvir em vez de ler com sotaque errado |
| 8 | **Revogação por seção não alcança cópias** (print, foto). Além disso, o controle por pergunta seria complexo demais para 3 dias | MVP: controle por seção, sem exportar PDF, visualização só logada com marca d'água "visto por [papel] em [data]". Controle por pergunta fica para depois |

---

## 9. O que mudaria para pessoas com deficiência não ND (fora do MVP)

| Grupo | Mudança |
|---|---|
| Baixa visão / cegueira | Testar com leitor de tela; texto alternativo em todo pictograma; alto contraste. O botão Ouvir já ajuda |
| Surdez | Nada pode depender de áudio; vídeo em Libras por pergunta; nova pergunta "Preciso de intérprete?" |
| Deficiência motora | Alvos grandes, navegação por teclado ou varredura, menos digitação |
| Todos | Novos módulos: acessibilidade física (rampa, banheiro), tecnologia assistiva, comunicação alternativa formal. O núcleo serve quase todo |

---

## Fontes (paráfrases)

- SERPRO, LGPD e crianças: criança é quem tem até 12 anos incompletos (ECA). O tratamento dos dados exige consentimento específico e em destaque de ao menos um dos pais ou do responsável. As informações devem ser simples, e podem usar recursos audiovisuais. https://serpro.gov.br/lgpd/noticias/criancas-adolescentes-lgpd-lei-geral-protecao-de-dados-pessoais
- Lei 13.146/2015 (LBI): o art. 6º diz que a deficiência não afeta a capacidade civil plena. O art. 85 limita a curatela a atos patrimoniais e negociais. https://www2.camara.leg.br/legin/fed/lei/2015/lei-13146-6-julho-2015-781174-publicacaooriginal-147468-pl.html
- Global Symbols, ficha de um símbolo ARASAAC: licença CC BY-NC-SA 4.0, autor Sergio Palao, propriedade do Governo de Aragão. https://globalsymbols.com/symbolsets/arasaac/symbols/24290?locale=en
- ARASAAC Aula Abierta, termos de uso: proíbem uso comercial e pedem crédito e a mesma licença nos derivados. https://aulaabierta.arasaac.org/en?p=66857
