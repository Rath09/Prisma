-- Testes da migração 0008 (S61): o modelo do Theo ganha o módulo crise (K01–K04 e A08 com crise),
-- e a cópia feita por criar_demo leva tudo junto. Bruno fica igual.
-- Só dados fictícios (modelos Theo e Bruno; usuários anônimos de teste).
-- Roda numa transação e TERMINA COM UM ERRO DE PROPÓSITO que mostra o placar:
-- o erro desfaz tudo, então nada fica gravado no banco (nem os usuários de teste).
-- Como rodar: cole no SQL Editor do Supabase ou rode com psql. Linhas com [FALHA] = problema.
-- Depois rode a consulta do fim do arquivo: usuarios_teste tem de dar 0.
-- Ensaio antes de aplicar: begin; + o corpo de migrations/0008_demo_theo_crise.sql + este arquivo
-- sem o "begin;" abaixo. Sem a migração, os casos de crise dão [FALHA] (estado vermelho esperado).

begin;

create temp table resultado (
  n int primary key,
  caso text not null,
  esperado text not null,
  obtido text not null,
  ok boolean not null
) on commit drop;
grant all on resultado to authenticated, anon;

create function pg_temp.erro(p_n int, p_caso text, p_trecho text, p_sql text)
returns void language plpgsql as $f$
begin
  execute p_sql;
  insert into resultado values (p_n, p_caso, 'erro com "' || p_trecho || '"', 'passou sem erro', false);
exception when others then
  insert into resultado values (p_n, p_caso, 'erro com "' || p_trecho || '"', 'erro: ' || sqlerrm,
                                sqlerrm ilike '%' || p_trecho || '%');
end $f$;

create function pg_temp.valor(p_n int, p_caso text, p_esperado text, p_sql text)
returns void language plpgsql as $f$
declare v text;
begin
  execute p_sql into v;
  insert into resultado values (p_n, p_caso, p_esperado, coalesce(v, '(nulo)'), v is not distinct from p_esperado);
exception when others then
  insert into resultado values (p_n, p_caso, p_esperado, 'erro: ' || sqlerrm, false);
end $f$;

create function pg_temp.como(p_uid text)
returns void language sql as $f$
  select set_config('request.jwt.claims',
                    json_build_object('sub', p_uid, 'role', 'authenticated', 'is_anonymous', true)::text, true);
$f$;

-- Respostas de crise de um perfil: 'pergunta/origem/acréscimo=valores[texto]' em ordem.
create function pg_temp.crise(p_perfil uuid)
returns text language sql as $f$
  select coalesce(string_agg(r.pergunta_id || '/' || r.origem || '/' || r.e_acrescimo::text || '='
                             || r.valores::text || coalesce('[' || r.texto_outro || ']', ''),
                             ' · ' order by r.pergunta_id, r.e_acrescimo), '(nenhuma)')
    from public.respostas r where r.perfil_id = p_perfil and r.secao_id = 'crise';
$f$;

-- Resumo: respostas|acréscimos|origens|revisões|A08.
create function pg_temp.resumo(p_perfil uuid)
returns text language sql as $f$
  select (select count(*) from public.respostas r where r.perfil_id = p_perfil)
      || '|' || (select count(*) from public.respostas r where r.perfil_id = p_perfil and r.e_acrescimo)
      || '|' || (select string_agg(o || ':' || c, ',' order by o)
                   from (select r.origem o, count(*) c from public.respostas r
                          where r.perfil_id = p_perfil group by r.origem) x)
      || '|' || (select string_agg(sr.secao_id, ',' order by sr.secao_id)
                   from public.secoes_revisao sr where sr.perfil_id = p_perfil)
      || '|' || (select r.valores::text from public.respostas r
                  where r.perfil_id = p_perfil and r.pergunta_id = 'A08_contextos_cuidado' and not r.e_acrescimo);
$f$;

insert into auth.users (id, aud, role, is_anonymous) values
  ('00000000-0000-4000-a000-0000000000a1', 'authenticated', 'authenticated', true),
  ('00000000-0000-4000-a000-0000000000a2', 'authenticated', 'authenticated', true);

select set_config('t.m_bruno', (select perfil_id::text from privado.demo_modelos where persona = 'bruno'), true);
select set_config('t.m_theo', (select perfil_id::text from privado.demo_modelos where persona = 'theo'), true);

-- ---------- O modelo do Theo ----------
select pg_temp.valor(1, 'modelo Theo: 46 respostas, 5 acréscimos, 6 revisões, A08 com crise',
  '46|5|eu_com_ajuda:40,familia:6|crise,escola,lazer,nucleo,opcional_sensivel,saude|["saude", "crise"]',
  $$select pg_temp.resumo(current_setting('t.m_theo')::uuid)$$);
select pg_temp.valor(2, 'modelo Theo: K01–K04 dele (com apoio da mãe) e o acréscimo da mãe em K02',
  'K01_durante/eu_com_ajuda/false=["falar_pouco", "espaco", "objeto"] · K02_toque/eu_com_ajuda/false=["se_deixar"] · K02_toque/familia/true=[][abraço apertado, só depois que parar de gritar] · K03_falar/eu_com_ajuda/false=["as_vezes"] · K04_depois/eu_com_ajuda/false=["descanso", "agua"]',
  $$select pg_temp.crise(current_setting('t.m_theo')::uuid)$$);
select pg_temp.valor(3, 'modelo Theo: crise toda com relação mae_pai e datas de 20/11',
  'mae_pai|2026-11-20 13:00:00+00..2026-11-20 13:30:00+00',
  $$select string_agg(distinct r.ajudante_relacao, ',') || '|' || min(r.criado_em)::text || '..' || max(r.criado_em)::text
      from public.respostas r where r.perfil_id = current_setting('t.m_theo')::uuid and r.secao_id = 'crise'$$);
-- Opções válidas copiadas de src/data/questionario-perfil.json (K01–K04, A08).
select pg_temp.valor(4, 'modelo Theo: todo valor de crise e de A08 existe nas opções do questionário', '0',
  $$select count(*)::text
      from public.respostas r, jsonb_array_elements_text(r.valores) v
     where r.perfil_id = current_setting('t.m_theo')::uuid
       and r.pergunta_id in ('K01_durante', 'K02_toque', 'K03_falar', 'K04_depois', 'A08_contextos_cuidado')
       and not (v = any (case r.pergunta_id
         when 'K01_durante' then array['falar_pouco', 'espaco', 'tirar_pessoas', 'lugar_calmo', 'objeto']
         when 'K02_toque' then array['ajuda', 'se_deixar', 'nao']
         when 'K03_falar' then array['sim', 'as_vezes', 'nao']
         when 'K04_depois' then array['descanso', 'agua', 'nao_falar', 'conversar_depois', 'avisar_familia']
         when 'A08_contextos_cuidado' then array['saude', 'terapia', 'casa', 'crise', 'nenhum'] end))$$);
select pg_temp.valor(5, 'modelo Theo continua sem membro e sem link', '0|0',
  $$select (select count(*) from public.membros where perfil_id = current_setting('t.m_theo')::uuid) || '|'
        || (select count(*) from public.acessos where perfil_id = current_setting('t.m_theo')::uuid)$$);

-- ---------- Bruno não mudou ----------
select pg_temp.valor(6, 'modelo Bruno igual: 34 respostas "eu", sem crise, A08 saude+terapia',
  '34|0|eu:34|escola,nucleo,terapia,trabalho|["saude", "terapia"] · crise: (nenhuma)',
  $$select pg_temp.resumo(current_setting('t.m_bruno')::uuid) || ' · crise: ' || pg_temp.crise(current_setting('t.m_bruno')::uuid)$$);

-- ---------- Cópia do Theo por criar_demo ----------
set local role authenticated;
select pg_temp.como('00000000-0000-4000-a000-0000000000a1');
select set_config('t.c_theo', public.criar_demo('theo')::text, true);
select set_config('t.c_bruno', public.criar_demo('bruno')::text, true);
reset role;
select pg_temp.valor(7, 'cópia do Theo: mesmo resumo do modelo (A08 com crise, revisão crise)',
  '46|5|eu_com_ajuda:40,familia:6|crise,escola,lazer,nucleo,opcional_sensivel,saude|["saude", "crise"]',
  $$select pg_temp.resumo(current_setting('t.c_theo')::uuid)$$);
select pg_temp.valor(8, 'cópia do Theo: as mesmas respostas de crise do modelo',
  'true', $$select (pg_temp.crise(current_setting('t.c_theo')::uuid) = pg_temp.crise(current_setting('t.m_theo')::uuid))::text$$);
select pg_temp.valor(9, 'cópia do Theo: respostas de crise são de U1 (a mãe que abriu a demo)', '5|5',
  $$select count(*) || '|' || count(*) filter (where autor_id = '00000000-0000-4000-a000-0000000000a1')
      from public.respostas where perfil_id = current_setting('t.c_theo')::uuid and secao_id = 'crise'$$);
select pg_temp.valor(10, 'cópia do Bruno: sem crise', '(nenhuma)',
  $$select pg_temp.crise(current_setting('t.c_bruno')::uuid)$$);

set local role authenticated;
select pg_temp.como('00000000-0000-4000-a000-0000000000a1');
select pg_temp.valor(11, 'U1 lê pela RLS as 4 perguntas de crise da cópia (5 linhas) e a revisão', 'K01_durante,K02_toque,K03_falar,K04_depois|5|1',
  $$select (select string_agg(distinct pergunta_id, ',') from public.respostas
             where perfil_id = current_setting('t.c_theo')::uuid and secao_id = 'crise') || '|'
        || (select count(*) from public.respostas where perfil_id = current_setting('t.c_theo')::uuid and secao_id = 'crise') || '|'
        || (select count(*) from public.secoes_revisao where perfil_id = current_setting('t.c_theo')::uuid and secao_id = 'crise')$$);
select pg_temp.valor(12, 'U1 não lê as respostas de crise do modelo', '0',
  $$select count(*)::text from public.respostas where perfil_id = current_setting('t.m_theo')::uuid$$);

-- Convidado com a seção crise liberada vê K01–K04 pelo link.
with r as (
  select * from public.criar_acesso(current_setting('t.c_theo')::uuid, 'professor', null,
                                    array['nucleo', 'crise'], now() + interval '7 days')
) select set_config('t.tok', r.token, true) from r;

-- ---------- Recusas ----------
select pg_temp.como('00000000-0000-4000-a000-0000000000a2');
select pg_temp.valor(13, 'U2 não vê a crise da cópia de U1', '0',
  $$select count(*)::text from public.respostas where perfil_id = current_setting('t.c_theo')::uuid and secao_id = 'crise'$$);
select pg_temp.valor(14, 'U2 não apaga a crise da cópia de U1 (0 linhas)', '0',
  $$with d as (delete from public.respostas where perfil_id = current_setting('t.c_theo')::uuid and secao_id = 'crise' returning 1)
    select count(*)::text from d$$);
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.valor(15, 'convidado (professor) vê a seção crise com K01–K04 pelo link',
  'K01_durante+K02_toque+K02_toque+K03_falar+K04_depois',
  $$select string_agg(r->>'pergunta_id', '+' order by r->>'pergunta_id')
      from jsonb_array_elements(public.ver_perfil(current_setting('t.tok'))->'secoes') s,
           jsonb_array_elements(s->'respostas') r
     where s->>'secao_id' = 'crise'$$);
select pg_temp.erro(16, 'anon (sem login) não chama criar_demo', 'permission denied',
  $$select public.criar_demo('theo')$$);
reset role;

-- ---------- Catálogo: criar_demo não mudou ----------
select pg_temp.valor(17, 'criar_demo: security definer, search_path vazio; execute só authenticated',
  'true:search_path="" · anon false · auth true',
  $$select p.prosecdef::text || ':' || array_to_string(p.proconfig, ',')
        || ' · anon ' || has_function_privilege('anon', 'public.criar_demo(text)', 'execute')::text
        || ' · auth ' || has_function_privilege('authenticated', 'public.criar_demo(text)', 'execute')::text
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'criar_demo'$$);

-- ---------- Placar (e desfaz tudo) ----------
do $f$
declare v text; total int; certos int;
begin
  select count(*), count(*) filter (where ok),
         string_agg(format('%s. [%s] %s | esperado: %s | obtido: %s',
                           n, case when ok then 'OK' else 'FALHA' end, caso, esperado, obtido),
                    E'\n' order by n)
    into total, certos, v
    from resultado;
  raise exception E'TESTES 0008: % de % OK (transação desfeita de propósito)\n%', certos, total, v;
end $f$;

rollback;

-- select count(*) as usuarios_teste from auth.users where id::text like '00000000-0000-4000-a000-%';
