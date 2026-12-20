# Arquitetura do MVP

## 1. Visão geral
SPA React + TS (Vite) → Supabase (Auth, Postgres com RLS, RPCs `security definer`). Sem servidor próprio. Deploy estático na Vercel.
Convidados não têm conta: acessam por link com token aleatório (≥ 128 bits) e só leem via RPC.

## 2. Estrutura de pastas
```
src/
  engine/              # funções puras + testes (coração do produto)
    showIf.ts          # avalia condições do JSON
    fluxo.ts           # lista de perguntas visíveis, próxima/anterior, contador
    textos.ts          # escolhe variante de texto (eu / família / infantil / curto)
    presets.ts         # condição + idade → preferências iniciais
    adaptacao.ts       # regras da camada 3 (sinais de uso → sugestão)
    perfil.ts          # respostas → perfil por seção com selos de origem
    blocos.ts          # essencial primeiro, o resto em blocos opcionais
    *.test.ts
  data/questionario-perfil.json
  features/
    inicio/  entrar/  demonstracao/  abertura/  questionario/  perfil/  avatar/
    compartilhar/  convidado/  dicas/  crise/  comunicar/  creditos/
  ui/                  # componentes acessíveis: Opcao, Escala3, BotaoOuvir, Progresso, Pictograma, RodapeAjuda
  lib/supabase.ts  lib/fala.ts (Web Speech API)
  app/routes.tsx  app/constantes.ts (APP_NAME)
supabase/migrations/   supabase/testes/
exemplos/              # telas com dados fictícios, só para desenvolvimento
public/pictogramas/
```

## 3. Rotas
| Rota | Tela | Acesso |
|---|---|---|
| `/` | apresentação do produto | público |
| `/entrar` | criar conta / entrar (e-mail e senha), testar sem criar conta | público |
| `/demonstracao` | cópia dos perfis fictícios Theo e Bruno | público |
| `/perfis` | lista dos perfis da pessoa | logado |
| `/perfil/novo` | abertura (camadas 0–2) | logado |
| `/perfil/:id/questionario` | wizard | dono/gestor |
| `/perfil/:id` | perfil do dono | dono/gestor |
| `/perfil/:id/compartilhar` | papéis, seções, prévia, links, revogar | dono (gestor só se autorizado) |
| `/perfil/:id/dicas` | aprovar dicas | dono/gestor |
| `/perfil/:id/avatar` | avatar e cordão | dono/gestor |
| `/perfil/:id/comunicar` | cartões "Comunicar agora" | dono/gestor |
| `/v/:token` | visão do convidado + sugerir dica | público com token |
| `/creditos` | ARASAAC e licenças | público |

## 4. Motor do questionário
### 4.1 JSON (`src/data/questionario-perfil.json`, v0.1 — 73 itens: 74 depois da S03, menos X01 pela D15)
Chaves: `papeis_visualizacao`, `tipos`, `showIf_sintaxe`, `regras_texto`, `modelo_resposta`, `secoes` (11), `perguntas`.
Pergunta: `id, secao, tipo (auto|unica|multipla|escala3|texto_curto), texto_eu, texto_familia, texto_eu_infantil?, opcoes[{valor, rotulo, rotulo_familia?, pictograma:{busca_arasaac_pt}, showIf?}], permite_outro, permite_nao_sei, permite_pular, showIf, obrigatoria, sensivel, visibilidade_padrao[], faixa_etaria, conta_no_contador, tempo_estimado_seg, aprofundamento_de?, aviso_antes?`.
Campos acrescentados na S03 (todos opcionais): `texto_curto` e `texto_curto_familia` (pergunta, ≤ 6 palavras), `texto_curto` (opção), `exclusiva` (opção que desmarca as outras, ex.: "Prefiro não dizer"), `valor_padrao` (pergunta; aplicado se pular ou "Não sei", ex.: A10 = `so_adaptar`). Perguntas novas: `A06a_meio_autorizacao`, `A09_condicao`, `A10_mostrar_condicao`, `A11_como_prefere`, `A12_texto`, `A13_ritmo`.
**Exceção à regra "Não sei e Pular sempre":** `A06a_meio_autorizacao` é obrigatória (regra 1 exige o meio registrado). A tela oferece "Outro", "Voltar" e avisa "Se ainda não perguntou, volte e escolha 'Ainda não perguntamos'" (o que bloqueia o compartilhamento). Aceito pelo QA na S03.
`showIf`: `{campo, op: igual|em|inclui|inclui_algum|respondida, valor}` combinável com `{todos:[…]}`/`{algum:[…]}`; valores especiais `_nao_sei`, `_pulou`, `_outro`. Detalhes no próprio JSON (`showIf_sintaxe`) e em `docs/pesquisa/questionario-perfil.md`.

**Mudanças necessárias no JSON (Fase 2) — feitas na S03:**
- Adicionar `texto_curto` (≤ 6 palavras) nas perguntas do núcleo e opções.
- Adicionar na abertura: `A09_condicao` (múltipla, opcional, com "Prefiro não dizer") + `A10_mostrar_condicao` (padrão "Não, só para adaptar") + telas de preferências `A11_como_prefere` (ler/ouvir/figuras), `A12_texto` (curto/normal), `A13_ritmo` (1 por vez + pausas / tudo bem).
- Adulto no modo família: `A06` passa a registrar autorização e o **meio** (fala, escrita, CAA, gesto, figuras, não conseguiu).

### 4.2 Presets (camada 1 → valores iniciais da camada 2)
```ts
type Prefs = { modoLeitura: 'ler'|'ouvir'|'figuras'; ouvirAuto: boolean; textoCurto: boolean;
               pictogramas: 'todas'|'algumas'|'nenhuma'; fonte: 'normal'|'grande';
               pausaACada: number|null; textoLivre: 'opcional'|'oculto'; }
```
| Preset | Valores |
|---|---|
| padrão (adulto, não informou) | ler, ouvirAuto=false, textoCurto=false, pictogramas=algumas, fonte normal, pausa null |
| criança (≤ 11) | figuras, ouvirAuto=true, textoCurto=true, pictogramas=todas, fonte grande, texto infantil, modo "com ajuda" sugerido |
| autista | ler, contador sempre visível, opções concretas, textoLivre=opcional |
| TDAH | textoCurto=true, pausaACada=5, progresso em destaque, respostas por toque |
| dislexia | ouvir, ouvirAuto=true, fonte grande + espaçamento, textoCurto=true, pictogramas=todas |
| def. intelectual | figuras, textoCurto=true, pictogramas=todas, ouvirAuto=true, modo "com ajuda" sugerido |
Várias condições: combinar pegando o valor "mais apoiado" de cada campo. Preferência explícita (camada 2) sempre sobrescreve. Visual/auditiva: só registrar; sem preset no MVP.

### 4.3 Camada 3 (adaptação durante o uso)
`adaptacao.ts` recebe o histórico de eventos (`{tela, usouOuvir, pulou, segundosNaTela}`) e as prefs atuais; retorna no máximo **uma** sugestão por vez, nunca repete uma recusada. MVP: regra "Ouvir em 3 das últimas 5 telas → sugerir ouvirAuto".

### 4.4 Montagem do perfil (`perfil.ts`)
Agrupa respostas por seção; título vem de `perfil_titulo`/`texto_eu`; para cada pergunta lista entradas `{origem, relacao, valores, e_acrescimo, criado_em}`; nunca mescla respostas divergentes. Usa `rotulo` (eu) ou `rotulo_familia` conforme a origem.

## 5. Modelo de dados (Postgres/Supabase)
```sql
perfis(id uuid pk, nome_exibicao text, faixa_etaria text check in ('ate11','12a17','18mais'),
       modo text check in ('pessoa','familia_autorizada','familia_sem_autorizacao'),
       autorizacao_meio text, consentimento_responsavel_em timestamptz,
       status text check in ('rascunho','aguardando_pessoa','aprovado','nao_revisado_pela_pessoa'),
       criado_em timestamptz default now())
membros(perfil_id fk, user_id fk auth.users, papel text check in ('dono','gestor_familia'),
        relacao text, autorizado boolean, pk(perfil_id,user_id))
preferencias(perfil_id pk fk, condicoes text[], mostrar_condicao boolean default false, prefs jsonb)
respostas(id uuid pk, perfil_id fk, pergunta_id text, secao_id text, valores jsonb, texto_outro text,
          origem text check in ('eu','eu_com_ajuda','familia'), autor_id uuid, ajudante_relacao text,
          e_acrescimo boolean default false, aprovado_pela_pessoa boolean default false, criado_em timestamptz)
secoes_revisao(perfil_id fk, secao_id text, revisado_em timestamptz, pk(perfil_id,secao_id))
acessos(id uuid pk, perfil_id fk, papel text, rotulo text, token_hash text unique, secoes text[],
        criado_em timestamptz, expira_em timestamptz, revogado_em timestamptz)
visualizacoes(id bigserial pk, acesso_id fk, visto_em timestamptz default now())
dicas(id uuid pk, perfil_id fk, acesso_id fk, secao_id text, texto text check (char_length(texto) <= 140),
      status text check in ('pendente','aprovada','rejeitada') default 'pendente', criado_em timestamptz)
```
Guardar só o **hash** do token (sha256); o token em claro vai apenas no link.

## 6. Segurança (RLS e RPCs)
- RLS ligada em todas as tabelas. Função `eh_membro(perfil_id)` = existe linha em `membros` com `auth.uid()`.
- `perfis`, `respostas`, `preferencias`, `secoes_revisao`, `dicas`: select/insert/update só para membros. Gestor família sem `autorizado=true` não altera nada de adulto.
- `respostas`: update só do próprio autor; ninguém apaga resposta de outra origem (acréscimo = nova linha).
- `acessos`: insert só para dono (ou gestor autorizado) **e** perfil com `modo <> 'familia_sem_autorizacao'` (check via trigger). Seção `diagnostico` só entra se `preferencias.mostrar_condicao = true` ou o dono a marcou explicitamente.
- `ver_perfil(token text)` — `security definer`: valida hash, expiração e revogação; grava `visualizacoes`; retorna só respostas das `secoes` do acesso + nome + data de revisão. Nada de `select` direto para `anon`.
- `sugerir_dica(token text, secao_id text, texto text)` — `security definer`, valida token e seção liberada, insere com status pendente; limitar 10 por dia por acesso.
- LGPD: dados sensíveis (condição, remédios) ficam em colunas/linhas próprias; demo só com seeds fictícios; política de privacidade simples na `/creditos`.

## 7. Testes
- Vitest: `showIf`, `fluxo` (contador conta só principais; aprofundamento anunciado), `textos` (eu/família/infantil/curto), `presets` (combinação de condições; preferência vence), `adaptacao` (regra dispara uma vez), `perfil` (selos, divergência lado a lado).
- SQL: script de teste chamando `ver_perfil` com token de professor e conferindo que não vêm seções de saúde/diagnóstico.
- Acessibilidade: Lighthouse + navegação só por teclado nas telas do wizard e da visão do convidado.
