-- 0004_demo_seeds_criar_demo_travas
-- Sprint S18a. Decisão D22 ("Ver demonstração") e duas travas do QA da S09b.
--
-- 1. Perfis-modelo Theo (8 anos) e Bruno (24 anos), só com dados fictícios (regra 11), iguais às
--    fixtures de src/engine/fixtures/theo.ts e bruno.ts (docs/pesquisa/questionario-perfil.md §7).
--    Os modelos NÃO têm membro: pela RLS (eh_membro) ninguém os lê, e sem membro ninguém cria
--    link (criar_acesso exige membro). Ficam marcados em privado.demo_modelos, fora da API.
-- 2. RPC criar_demo(persona): copia o modelo para um perfil novo do usuário atual (o anônimo do
--    "Ver demonstração"), no máximo 3 cópias por usuário. O papel do usuário na cópia é o que
--    criar_perfil daria no mesmo caso: Bruno ('pessoa') → dono; Theo (criança, 'familia_autorizada')
--    → gestor_familia autorizado com relação 'mae_pai' (perfil de criança não tem dono no app; quem
--    abre a demo faz o papel da mãe, que é quem tem a conta).
-- 3. Trava 1 (QA S09b): privado.perguntas_condicao() volta a ter X01_diagnostico. A pergunta saiu do
--    questionário (D15), mas uma resposta X01 gravada por engano nunca sai fora da seção virtual
--    'diagnostico' (ver_perfil a tira das outras seções).
-- 4. Trava 2 (QA S09b): definir_mostrar_condicao, ramo "sem dono", só para modo 'familia_autorizada'.
--    Um perfil 'pessoa' que perdesse o dono não fica aberto ao gestor.

-- ============================================================
-- 1. Marcação dos modelos e das cópias (schema privado: fora da API, sem grant)
-- ============================================================

create table privado.demo_modelos (
  persona text primary key check (persona in ('theo', 'bruno')),
  perfil_id uuid not null unique references public.perfis (id) on delete cascade,
  -- Como o usuário entra na cópia (igual ao que criar_perfil faria para este modo).
  papel text not null check (papel in ('dono', 'gestor_familia')),
  relacao text,
  autorizado boolean not null
);
comment on table privado.demo_modelos is
  'Perfis-modelo da demonstração (D22). Sem membro: invisíveis pela RLS. Só criar_demo lê.';

create table privado.demo_copias (
  perfil_id uuid primary key references public.perfis (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  persona text not null,
  criado_em timestamptz not null default now()
);
-- criar_demo conta as cópias do usuário a cada chamada.
create index demo_copias_user_id_idx on privado.demo_copias (user_id);
comment on table privado.demo_copias is
  'Cópias feitas por criar_demo (limite de 3 por usuário). Só criar_demo escreve e lê.';

alter table privado.demo_modelos enable row level security;
alter table privado.demo_copias enable row level security;
revoke all on privado.demo_modelos, privado.demo_copias from public, anon, authenticated;

-- ============================================================
-- 2. Os dois modelos (dados fictícios)
-- ============================================================

do $seed$
declare
  v_theo uuid;
  v_bruno uuid;
  t1 constant timestamptz := '2026-11-20T10:00:00-03:00';  -- Theo e a mãe respondem juntos
  t2 constant timestamptz := '2026-11-20T10:30:00-03:00';  -- a mãe acrescenta
  tb constant timestamptz := '2026-11-18T19:00:00-03:00';  -- Bruno responde sozinho
begin
  -- ---------- Theo, 8 anos, com a mãe ----------
  insert into public.perfis (nome_exibicao, faixa_etaria, modo, autorizacao_meio,
                             consentimento_responsavel_em, status)
  values ('Theo', 'ate11', 'familia_autorizada', null, t1, 'aprovado')
  returning id into v_theo;

  insert into public.preferencias (perfil_id, condicoes, mostrar_condicao, prefs)
  values (v_theo, array['autismo'], true, '{}'::jsonb);

  -- Respostas dele: "Eu digo, com apoio de mãe" (eu_com_ajuda). A05 é da mãe (consentimento).
  insert into public.respostas (perfil_id, pergunta_id, secao_id, valores, texto_outro, origem,
                                autor_id, ajudante_relacao, e_acrescimo, criado_em)
  select v_theo, x.pergunta_id, x.secao_id, x.valores::jsonb, x.texto_outro, x.origem,
         null, 'mae_pai', x.e_acrescimo, x.criado_em
    from (values
      ('A01_quem_responde',     'abertura', '["eu_com_ajuda"]', null::text, 'eu_com_ajuda', false, t1),
      ('A02_relacao_ajudante',  'abertura', '["mae_pai"]', null, 'eu_com_ajuda', false, t1),
      ('A03_nome',              'abertura', '[]', 'Theo', 'eu_com_ajuda', false, t1),
      ('A04_faixa',             'abertura', '["crianca"]', null, 'eu_com_ajuda', false, t1),
      ('A05_consentimento',     'abertura', '["autorizo"]', null, 'familia', false, t1),
      ('A07_contextos_fazer',   'abertura', '["escola", "lazer"]', null, 'eu_com_ajuda', false, t1),
      ('A08_contextos_cuidado', 'abertura', '["saude"]', null, 'eu_com_ajuda', false, t1),
      ('A09_condicao',          'abertura', '["autismo"]', null, 'eu_com_ajuda', false, t1),
      ('A10_mostrar_condicao',  'abertura', '["mostrar"]', null, 'eu_com_ajuda', false, t1),
      ('A11_como_prefere',      'abertura', '["figuras"]', null, 'eu_com_ajuda', false, t1),
      ('X00_quer_saude',        'opcional_sensivel', '["agora_nao"]', null, 'eu_com_ajuda', false, t1),
      -- Núcleo (dele)
      ('N01_gosto',             'nucleo', '["natureza", "jogos"]', 'trens', 'eu_com_ajuda', false, t1),
      ('N02_admiram',           'nucleo', '["memoria"]', null, 'eu_com_ajuda', false, t1),
      ('N03_comunico',          'nucleo', '["falando", "sim_nao"]', null, 'eu_com_ajuda', false, t1),
      ('N04_explicar',          'nucleo', '["mostrar", "um_passo"]', null, 'eu_com_ajuda', false, t1),
      ('N05_incomoda',          'nucleo', '["barulho", "multidao"]', null, 'eu_com_ajuda', false, t1),
      ('N05a_ajuda_sensorial',  'nucleo', '["fone", "pausa"]', null, 'eu_com_ajuda', false, t1),
      ('N06_mudanca',           'nucleo', '["muito"]', null, 'eu_com_ajuda', false, t1),
      ('N06a_avisos',           'nucleo', '["agenda", "depois"]', null, 'eu_com_ajuda', false, t1),
      ('N07_sinais',            'nucleo', '["_nao_sei"]', null, 'eu_com_ajuda', false, t1),
      ('N08_acalma',            'nucleo', '["objeto", "lugar_calmo"]', null, 'eu_com_ajuda', false, t1),
      ('N09_nao_ajuda',         'nucleo', '["perguntas", "falar_alto"]', null, 'eu_com_ajuda', false, t1),
      ('N10_pedir_ajuda',       'nucleo', '["nao_consigo"]', null, 'eu_com_ajuda', false, t1),
      ('N11_importante',        'nucleo', '["saber", "pausas"]', null, 'eu_com_ajuda', false, t1),
      ('N12_recado',            'nucleo', '[]', 'Eu gosto de trens. Se o barulho for alto eu preciso sair.', 'eu_com_ajuda', false, t1),
      -- Núcleo: acréscimos da mãe (linha nova, nunca apaga a dele; regra 3)
      ('N02_admiram',           'nucleo', '[]', 'sabe o nome de todas as estações de trem', 'familia', true, t2),
      ('N03_comunico',          'nucleo', '[]', 'quando fica muito agitado, para de falar e aponta', 'familia', true, t2),
      ('N07_sinais',            'nucleo', '["cobrir", "mexer"]', null, 'familia', true, t2),
      -- Escola
      ('E01_sentar',            'escola', '["porta"]', null, 'eu_com_ajuda', false, t1),
      ('E02_tarefa_longa',      'escola', '["partes", "quanto_falta"]', null, 'eu_com_ajuda', false, t1),
      ('E03_ler_voz_alta',      'escola', '["prefiro_nao"]', null, 'eu_com_ajuda', false, t1),
      ('E04_provas',            'escola', '["sala_calma", "uma_por_vez"]', null, 'eu_com_ajuda', false, t1),
      -- Saúde
      ('S01_antes_consulta',    'saude', '["passo_a_passo", "esperar_fora", "objeto"]', null, 'eu_com_ajuda', false, t1),
      ('S02_exame',             'saude', '["explicar_antes", "mostrar"]', null, 'eu_com_ajuda', false, t1),
      ('S03_dor',               'saude', '["_nao_sei"]', null, 'eu_com_ajuda', false, t1),
      ('S03_dor',               'saude', '["fico_diferente", "nao_percebo"]', null, 'familia', true, t2),
      ('S04_com_quem_falar',    'saude', '["os_dois"]', null, 'eu_com_ajuda', false, t1),
      -- Esporte e lazer
      ('L01_aprender_movimento','lazer', '["vendo", "junto"]', null, 'eu_com_ajuda', false, t1),
      ('L02_perder',            'lazer', '["muito"]', null, 'eu_com_ajuda', false, t1),
      ('L03_treino',            'lazer', '["lugar_pausa", "falar_perto"]', null, 'eu_com_ajuda', false, t1),
      ('L04_contato',           'lazer', '["se_avisar"]', null, 'eu_com_ajuda', false, t1)
    ) as x (pergunta_id, secao_id, valores, texto_outro, origem, e_acrescimo, criado_em);

  -- "Revisado por Theo com a mãe em 20/11" (opcional_sensivel = data da seção de condição).
  insert into public.secoes_revisao (perfil_id, secao_id, revisado_em)
  select v_theo, s, '2026-11-20T11:00:00-03:00'::timestamptz
    from unnest(array['nucleo', 'escola', 'saude', 'lazer', 'opcional_sensivel']) as s;

  insert into privado.demo_modelos (persona, perfil_id, papel, relacao, autorizado)
  values ('theo', v_theo, 'gestor_familia', 'mae_pai', true);

  -- ---------- Bruno, 24 anos, sozinho ----------
  insert into public.perfis (nome_exibicao, faixa_etaria, modo, autorizacao_meio,
                             consentimento_responsavel_em, status)
  values ('Bruno', '18mais', 'pessoa', null, null, 'aprovado')
  returning id into v_bruno;

  -- TDAH + dislexia só adaptam o questionário: mostrar_condicao falso (regra 4).
  insert into public.preferencias (perfil_id, condicoes, mostrar_condicao, prefs)
  values (v_bruno, array['tdah', 'dislexia'], false, '{}'::jsonb);

  insert into public.respostas (perfil_id, pergunta_id, secao_id, valores, texto_outro, origem,
                                autor_id, ajudante_relacao, e_acrescimo, criado_em)
  select v_bruno, x.pergunta_id, x.secao_id, x.valores::jsonb, x.texto_outro, 'eu',
         null, null, false, tb
    from (values
      ('A01_quem_responde',     'abertura', '["eu"]', null::text),
      ('A03_nome',              'abertura', '[]', 'Bruno'),
      ('A04_faixa',             'abertura', '["adulto"]', null),
      ('A07_contextos_fazer',   'abertura', '["escola", "trabalho"]', null),
      ('A08_contextos_cuidado', 'abertura', '["saude", "terapia"]', null),
      ('A09_condicao',          'abertura', '["tdah", "dislexia"]', null),
      ('A10_mostrar_condicao',  'abertura', '["so_adaptar"]', null),
      ('A13_ritmo',             'abertura', '["tudo_bem"]', null),
      ('X00_quer_saude',        'opcional_sensivel', '["agora_nao"]', null),
      ('N01_gosto',             'nucleo', '["jogos", "musica"]', 'programação'),
      ('N02_admiram',           'nucleo', '["criatividade", "conhecimento"]', null),
      ('N03_comunico',          'nucleo', '["escrevendo"]', null),
      ('N04_explicar',          'nucleo', '["escrita", "figura"]', null),
      ('N05_incomoda',          'nucleo', '["barulho", "luz"]', null),
      ('N05a_ajuda_sensorial',  'nucleo', '["fone"]', null),
      ('N06_mudanca',           'nucleo', '["um_pouco"]', null),
      ('N06a_avisos',           'nucleo', '["escrito", "antes"]', null),
      ('N07_sinais',            'nucleo', '["mexer", "silencio"]', null),
      ('N08_acalma',            'nucleo', '["musica"]', 'caminhar 5 min'),
      ('N09_nao_ajuda',         'nucleo', '["perguntas", "plateia"]', null),
      ('N10_pedir_ajuda',       'nucleo', '["mensagem"]', null),
      ('N11_importante',        'nucleo', '["tempo", "acreditar"]', null),
      ('N12_recado',            'nucleo', '[]', 'Leio devagar e troco letras. Prefiro receber o texto antes da reunião.'),
      ('E01_sentar',            'escola', '["longe_barulho"]', null),
      ('E02_tarefa_longa',      'escola', '["lista", "mais_tempo"]', null),
      ('E03_ler_voz_alta',      'escola', '["se_escolher"]', null),
      ('E04_provas',            'escola', '["mais_tempo", "ler_para_mim"]', null),
      ('W01_instrucoes',        'trabalho', '["escrito", "um_pedido", "resumo_reuniao"]', null),
      ('W02_ambiente',          'trabalho', '["fone", "pausas"]', null),
      ('W03_feedback',          'trabalho', '["escrito", "exemplo"]', null),
      ('W04_social',            'trabalho', '["mensagem", "pauta"]', null),
      ('T01_objetivos',         'terapia', '["organizacao", "medo"]', null),
      ('T02_sentimentos',       'terapia', '["escrevendo"]', null),
      ('T03_sessao',            'terapia', '["resumo"]', null)
    ) as x (pergunta_id, secao_id, valores, texto_outro);

  insert into public.secoes_revisao (perfil_id, secao_id, revisado_em)
  select v_bruno, s, '2026-11-18T19:30:00-03:00'::timestamptz
    from unnest(array['nucleo', 'escola', 'trabalho', 'terapia']) as s;

  insert into privado.demo_modelos (persona, perfil_id, papel, relacao, autorizado)
  values ('bruno', v_bruno, 'dono', null, true);
end;
$seed$;

-- ============================================================
-- 3. criar_demo(persona): copia o modelo para o usuário atual
-- ============================================================

create function public.criar_demo(persona text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_persona text := lower(btrim(criar_demo.persona));
  v_modelo privado.demo_modelos%rowtype;
  v_perfil public.perfis%rowtype;
  v_copias int;
  v_novo uuid;
begin
  if v_uid is null then
    raise exception 'É preciso entrar (mesmo sem conta) para ver a demonstração.' using errcode = '42501';
  end if;

  select m.* into v_modelo from privado.demo_modelos m where m.persona = v_persona;
  if not found then
    raise exception 'Demonstração desconhecida: %. Escolha bruno ou theo.',
      coalesce(criar_demo.persona, '(vazia)') using errcode = '22023';
  end if;

  -- Uma chamada por vez por usuário: duas abas ao mesmo tempo não furam o limite.
  perform pg_advisory_xact_lock(hashtextextended('criar_demo:' || v_uid::text, 0));
  select count(*) into v_copias from privado.demo_copias c where c.user_id = v_uid;
  if v_copias >= 3 then
    raise exception 'Você já abriu 3 demonstrações. Use uma delas.'
      using errcode = 'P0001', hint = 'limite_demo';
  end if;

  select p.* into v_perfil from public.perfis p where p.id = v_modelo.perfil_id;

  insert into public.perfis (nome_exibicao, faixa_etaria, modo, autorizacao_meio,
                             consentimento_responsavel_em, status)
  values (left(v_perfil.nome_exibicao, 64) || ' (demonstração)', v_perfil.faixa_etaria,
          v_perfil.modo, v_perfil.autorizacao_meio, v_perfil.consentimento_responsavel_em,
          v_perfil.status)
  returning id into v_novo;

  insert into public.membros (perfil_id, user_id, papel, relacao, autorizado)
  values (v_novo, v_uid, v_modelo.papel, v_modelo.relacao, v_modelo.autorizado);

  insert into public.preferencias (perfil_id, condicoes, mostrar_condicao, prefs)
  select v_novo, pr.condicoes, pr.mostrar_condicao, pr.prefs
    from public.preferencias pr where pr.perfil_id = v_modelo.perfil_id;

  -- Todas as respostas passam a ser do usuário (é ele quem tem a conta: Bruno, ou a mãe do Theo);
  -- a origem e o "com apoio de" continuam os do modelo.
  insert into public.respostas (perfil_id, pergunta_id, secao_id, valores, texto_outro, origem,
                                autor_id, ajudante_relacao, e_acrescimo, aprovado_pela_pessoa,
                                criado_em)
  select v_novo, r.pergunta_id, r.secao_id, r.valores, r.texto_outro, r.origem,
         v_uid, r.ajudante_relacao, r.e_acrescimo, r.aprovado_pela_pessoa, r.criado_em
    from public.respostas r where r.perfil_id = v_modelo.perfil_id;

  insert into public.secoes_revisao (perfil_id, secao_id, revisado_em)
  select v_novo, sr.secao_id, sr.revisado_em
    from public.secoes_revisao sr where sr.perfil_id = v_modelo.perfil_id;

  insert into privado.demo_copias (perfil_id, user_id, persona)
  values (v_novo, v_uid, v_persona);

  return v_novo;
end;
$$;
revoke all on function public.criar_demo(text) from public, anon, authenticated;
grant execute on function public.criar_demo(text) to authenticated;

-- ============================================================
-- 4. Trava 1: X01_diagnostico volta a perguntas_condicao (só como trava)
-- ============================================================

create or replace function privado.perguntas_condicao()
returns text[]
language sql
immutable
set search_path = ''
as $$ select array['A09_condicao', 'X01_diagnostico']::text[] $$;
revoke all on function privado.perguntas_condicao() from public, anon, authenticated;

comment on function privado.perguntas_condicao() is
  'Perguntas que só saem pela seção virtual diagnostico (regra 4): A09_condicao e, só como trava, '
  'X01_diagnostico (saiu do questionário na D15; uma resposta X01 gravada por engano nunca sai em '
  'outra seção). Mostrar ou não vem de A10_mostrar_condicao, em preferencias.mostrar_condicao.';

-- ============================================================
-- 5. Trava 2: definir_mostrar_condicao, ramo sem dono só em familia_autorizada
-- ============================================================

create or replace function public.definir_mostrar_condicao(perfil_id uuid, valor boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_perfil uuid := definir_mostrar_condicao.perfil_id;
  v_valor boolean := definir_mostrar_condicao.valor;
  v_modo text;
  v_tem_dono boolean;
begin
  if (select auth.uid()) is null then
    raise exception 'É preciso entrar na conta.' using errcode = '42501';
  end if;
  if v_valor is null then
    raise exception 'Diga sim ou não.' using errcode = '22023';
  end if;

  if not privado.eh_dono(v_perfil) then
    -- Não-membro recebe a mesma mensagem de "perfil com dono": não descobre nada.
    if not privado.eh_membro(v_perfil) then
      raise exception 'Só a própria pessoa escolhe se a condição aparece no perfil.'
        using errcode = '42501';
    end if;

    select p.modo,
           exists (select 1 from public.membros d
                    where d.perfil_id = p.id and d.papel = 'dono')
      into v_modo, v_tem_dono
      from public.perfis p
     where p.id = v_perfil;

    -- Com dono, só o dono decide (regra 1 e 4), mesmo que o gestor seja autorizado.
    if v_tem_dono then
      raise exception 'Só a própria pessoa escolhe se a condição aparece no perfil.'
        using errcode = '42501';
    end if;
    -- Sem autorização da pessoa: nada aparece para ninguém (regra 1).
    if v_modo = 'familia_sem_autorizacao' then
      raise exception 'Este perfil não foi autorizado pela pessoa: a condição não aparece para ninguém.'
        using errcode = '42501';
    end if;
    -- Perfil que a própria pessoa controla ('pessoa') e ficou sem dono: o gestor não decide por ela.
    if v_modo is distinct from 'familia_autorizada' then
      raise exception 'Só a própria pessoa escolhe se a condição aparece no perfil.'
        using errcode = '42501';
    end if;
    -- Sem dono: só o gestor autorizado (o responsável), com a pessoa participando (regra 2).
    if not privado.pode_compartilhar(v_perfil) then
      raise exception 'Só a pessoa ou um familiar autorizado escolhe se a condição aparece no perfil.'
        using errcode = '42501';
    end if;
  end if;

  insert into public.preferencias as p (perfil_id, mostrar_condicao)
  values (v_perfil, v_valor)
  on conflict on constraint preferencias_pkey
  do update set mostrar_condicao = excluded.mostrar_condicao;

  return v_valor;
end;
$$;
revoke all on function public.definir_mostrar_condicao(uuid, boolean) from public, anon, authenticated;
grant execute on function public.definir_mostrar_condicao(uuid, boolean) to authenticated;
