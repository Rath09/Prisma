-- Testes da migração 0004 (S18a): perfis-modelo Theo e Bruno, criar_demo (D22) e as duas travas
-- do QA da S09b (X01 em perguntas_condicao; definir_mostrar_condicao sem dono só em familia_autorizada).
-- Só dados fictícios (seeds Theo, 8 anos, e Bruno, 24 anos; usuários anônimos de teste).
-- Roda numa transação e TERMINA COM UM ERRO DE PROPÓSITO que mostra o placar:
-- o erro desfaz tudo, então nada fica gravado no banco (nem os usuários de teste).
-- Como rodar: cole no SQL Editor do Supabase ou rode com psql. Linhas com [FALHA] = problema.

begin;

create temp table resultado (
  n int primary key,
  caso text not null,
  esperado text not null,
  obtido text not null,
  ok boolean not null
) on commit drop;
grant all on resultado to authenticated, anon;

-- Erro esperado: ok se a mensagem contém o trecho.
create function pg_temp.erro(p_n int, p_caso text, p_trecho text, p_sql text)
returns void language plpgsql as $f$
begin
  execute p_sql;
  insert into resultado values (p_n, p_caso, 'erro com "' || p_trecho || '"', 'passou sem erro', false);
exception when others then
  insert into resultado values (p_n, p_caso, 'erro com "' || p_trecho || '"', 'erro: ' || sqlerrm,
                                sqlerrm ilike '%' || p_trecho || '%');
end $f$;

-- Valor de uma consulta.
create function pg_temp.valor(p_n int, p_caso text, p_esperado text, p_sql text)
returns void language plpgsql as $f$
declare v text;
begin
  execute p_sql into v;
  insert into resultado values (p_n, p_caso, p_esperado, coalesce(v, '(nulo)'), v is not distinct from p_esperado);
exception when others then
  insert into resultado values (p_n, p_caso, p_esperado, 'erro: ' || sqlerrm, false);
end $f$;

-- Entra como um usuário ANÔNIMO fictício (login anônimo do Supabase: role authenticated + is_anonymous).
create function pg_temp.como(p_uid text)
returns void language sql as $f$
  select set_config('request.jwt.claims',
                    json_build_object('sub', p_uid, 'role', 'authenticated', 'is_anonymous', true)::text, true);
$f$;

-- Seções e perguntas do resultado de ver_perfil: 'secao:pergunta+pergunta,...'.
create function pg_temp.mapa(p jsonb)
returns text language sql as $f$
  select coalesce(string_agg(s->>'secao_id' || ':' || coalesce(
           (select string_agg(r->>'pergunta_id', '+' order by r->>'pergunta_id')
              from jsonb_array_elements(s->'respostas') r), '-'), ',' order by o), '(nenhuma)')
    from jsonb_array_elements(p->'secoes') with ordinality as e(s, o);
$f$;

-- Resumo de um perfil (lido como postgres): nome|faixa|modo|papel/relacao/autorizado do membro|
-- respostas|respostas do usuário|acréscimos|origens|revisões|condicoes|mostrar|consentimento.
create function pg_temp.resumo(p_perfil uuid, p_uid uuid)
returns text language sql as $f$
  select p.nome_exibicao || '|' || p.faixa_etaria || '|' || p.modo
      || '|' || coalesce((select string_agg(m.papel || '/' || coalesce(m.relacao, '-') || '/' || m.autorizado, ';')
                            from public.membros m where m.perfil_id = p.id), '(sem membro)')
      || '|' || (select count(*) from public.respostas r where r.perfil_id = p.id)
      || '|' || (select count(*) from public.respostas r where r.perfil_id = p.id and r.autor_id is not distinct from p_uid)
      || '|' || (select count(*) from public.respostas r where r.perfil_id = p.id and r.e_acrescimo)
      || '|' || (select string_agg(o || ':' || c, ',' order by o)
                   from (select r.origem o, count(*) c from public.respostas r
                          where r.perfil_id = p.id group by r.origem) x)
      || '|' || (select count(*) from public.secoes_revisao sr where sr.perfil_id = p.id)
      || '|' || (select pr.condicoes::text || '|' || pr.mostrar_condicao from public.preferencias pr
                  where pr.perfil_id = p.id)
      || '|' || case when p.consentimento_responsavel_em is null then 'sem consentimento' else 'consentimento' end
    from public.perfis p where p.id = p_perfil;
$f$;

-- Usuários anônimos fictícios: U1 e U2 (dois visitantes do "Ver demonstração").
insert into auth.users (id, aud, role, is_anonymous) values
  ('00000000-0000-4000-a000-0000000000a1', 'authenticated', 'authenticated', true),
  ('00000000-0000-4000-a000-0000000000a2', 'authenticated', 'authenticated', true);

select set_config('t.m_bruno', (select perfil_id::text from privado.demo_modelos where persona = 'bruno'), true);
select set_config('t.m_theo', (select perfil_id::text from privado.demo_modelos where persona = 'theo'), true);

-- ---------- Os dois modelos ----------
select pg_temp.valor(1, 'modelo Bruno: 34 respostas "eu", sem membro, condição só adapta',
  'Bruno|18mais|pessoa|(sem membro)|34|34|0|eu:34|4|{tdah,dislexia}|false|sem consentimento',
  $$select pg_temp.resumo(current_setting('t.m_bruno')::uuid, null)$$);
-- Desde a 0008 (S61) o modelo do Theo tem o módulo crise: +5 respostas (+1 acréscimo da mãe) e +1 revisão.
select pg_temp.valor(2, 'modelo Theo: 46 respostas, 5 acréscimos da mãe, sem membro, consentimento',
  'Theo|ate11|familia_autorizada|(sem membro)|46|46|5|eu_com_ajuda:40,familia:6|6|{autismo}|true|consentimento',
  $$select pg_temp.resumo(current_setting('t.m_theo')::uuid, null)$$);

set local role authenticated;

-- ---------- U1 cria a cópia do Bruno ----------
select pg_temp.como('00000000-0000-4000-a000-0000000000a1');
select set_config('t.c1', public.criar_demo('bruno')::text, true);
reset role;
select pg_temp.valor(3, 'cópia do Bruno: U1 é dono, todas as respostas de U1, resto igual ao modelo',
  'Bruno (demonstração)|18mais|pessoa|dono/-/true|34|34|0|eu:34|4|{tdah,dislexia}|false|sem consentimento',
  $$select pg_temp.resumo(current_setting('t.c1')::uuid, '00000000-0000-4000-a000-0000000000a1')$$);
set local role authenticated;

select pg_temp.como('00000000-0000-4000-a000-0000000000a1');
select pg_temp.valor(4, 'U1 lê a própria cópia pela RLS (perfil, respostas, preferências, revisões)', '1|34|1|4',
  $$select (select count(*) from public.perfis where id = current_setting('t.c1')::uuid) || '|'
        || (select count(*) from public.respostas where perfil_id = current_setting('t.c1')::uuid) || '|'
        || (select count(*) from public.preferencias where perfil_id = current_setting('t.c1')::uuid) || '|'
        || (select count(*) from public.secoes_revisao where perfil_id = current_setting('t.c1')::uuid)$$);
select pg_temp.valor(5, 'U1 não vê os modelos (perfis, respostas, preferências, revisões)', '0|0|0|0',
  $$select (select count(*) from public.perfis where id in (current_setting('t.m_bruno')::uuid, current_setting('t.m_theo')::uuid)) || '|'
        || (select count(*) from public.respostas where perfil_id in (current_setting('t.m_bruno')::uuid, current_setting('t.m_theo')::uuid)) || '|'
        || (select count(*) from public.preferencias where perfil_id in (current_setting('t.m_bruno')::uuid, current_setting('t.m_theo')::uuid)) || '|'
        || (select count(*) from public.secoes_revisao where perfil_id in (current_setting('t.m_bruno')::uuid, current_setting('t.m_theo')::uuid))$$);
select pg_temp.valor(6, 'U1 enxerga só 1 perfil no total (a cópia)', '1',
  $$select count(*)::text from public.perfis$$);
select pg_temp.erro(7, 'U1 não lê privado.demo_modelos', 'permission denied',
  $$select count(*) from privado.demo_modelos$$);
select pg_temp.erro(8, 'U1 não lê privado.demo_copias', 'permission denied',
  $$select count(*) from privado.demo_copias$$);
select pg_temp.erro(9, 'U1 não cria link do modelo do Bruno', 'Só a pessoa ou um familiar autorizado',
  $$select public.criar_acesso(current_setting('t.m_bruno')::uuid, 'professor', null, array['nucleo'], now() + interval '7 days')$$);

-- ---------- U2 (outro anônimo) não vê a cópia de U1 ----------
select pg_temp.como('00000000-0000-4000-a000-0000000000a2');
select pg_temp.valor(10, 'U2 não vê a cópia de U1 (perfil, membros, respostas, preferências)', '0|0|0|0',
  $$select (select count(*) from public.perfis where id = current_setting('t.c1')::uuid) || '|'
        || (select count(*) from public.membros where perfil_id = current_setting('t.c1')::uuid) || '|'
        || (select count(*) from public.respostas where perfil_id = current_setting('t.c1')::uuid) || '|'
        || (select count(*) from public.preferencias where perfil_id = current_setting('t.c1')::uuid)$$);
select pg_temp.valor(11, 'U2 não muda o nome da cópia de U1 (0 linhas)', '0',
  $$with u as (update public.perfis set nome_exibicao = 'invadido' where id = current_setting('t.c1')::uuid returning 1)
    select count(*)::text from u$$);
select pg_temp.erro(12, 'U2 não cria link da cópia de U1', 'Só a pessoa ou um familiar autorizado',
  $$select public.criar_acesso(current_setting('t.c1')::uuid, 'professor', null, array['nucleo'], now() + interval '7 days')$$);
select pg_temp.erro(13, 'U2 não liga a condição na cópia de U1', 'Só a própria pessoa',
  $$select public.definir_mostrar_condicao(current_setting('t.c1')::uuid, true)$$);
select pg_temp.valor(14, 'U2 apaga respostas da cópia de U1: 0 linhas', '0',
  $$with d as (delete from public.respostas where perfil_id = current_setting('t.c1')::uuid returning 1)
    select count(*)::text from d$$);

-- ---------- U1 usa a cópia como dono ----------
select pg_temp.como('00000000-0000-4000-a000-0000000000a1');
with r as (
  select * from public.criar_acesso(current_setting('t.c1')::uuid, 'professor', null,
                                    array['nucleo'], now() + interval '7 days')
) select set_config('t.tok1', r.token, true) from r;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.valor(15, 'convidado vê o núcleo da cópia do Bruno pelo link (14 respostas)', 'nucleo:14',
  $$select (s->>'secao_id') || ':' || jsonb_array_length(s->'respostas')
      from jsonb_array_elements(public.ver_perfil(current_setting('t.tok1'))->'secoes') s$$);
select pg_temp.erro(16, 'anon (sem login) chama criar_demo', 'permission denied',
  $$select public.criar_demo('bruno')$$);
set local role authenticated;

-- ---------- U1 cria a cópia do Theo (persona com maiúscula e espaço) ----------
select pg_temp.como('00000000-0000-4000-a000-0000000000a1');
select set_config('t.c2', public.criar_demo(' Theo ')::text, true);
reset role;
select pg_temp.valor(17, 'cópia do Theo: U1 é a mãe (gestora autorizada), acréscimos lado a lado',
  'Theo (demonstração)|ate11|familia_autorizada|gestor_familia/mae_pai/true|46|46|5|eu_com_ajuda:40,familia:6|6|{autismo}|true|consentimento',
  $$select pg_temp.resumo(current_setting('t.c2')::uuid, '00000000-0000-4000-a000-0000000000a1')$$);
set local role authenticated;
select pg_temp.como('00000000-0000-4000-a000-0000000000a1');
select pg_temp.valor(18, 'U1 (mãe, perfil sem dono em familia_autorizada) desliga a condição do Theo', 'false',
  $$select public.definir_mostrar_condicao(current_setting('t.c2')::uuid, false)::text$$);

-- ---------- Limite de 3 cópias por usuário ----------
select pg_temp.valor(19, 'U1 faz a 3ª cópia', '36',
  $$select char_length(public.criar_demo('bruno')::text)::text$$);
select pg_temp.erro(20, 'U1: a 4ª cópia é recusada', 'já abriu 3 demonstrações',
  $$select public.criar_demo('theo')$$);
select pg_temp.como('00000000-0000-4000-a000-0000000000a2');
select pg_temp.valor(21, 'U2 ainda pode criar a sua (limite é por usuário)', '36',
  $$select char_length(public.criar_demo('theo')::text)::text$$);

-- ---------- Recusas ----------
select pg_temp.erro(22, 'persona inválida', 'Demonstração desconhecida: maria',
  $$select public.criar_demo('maria')$$);
select pg_temp.erro(23, 'persona nula', 'Demonstração desconhecida: (vazia)',
  $$select public.criar_demo(null)$$);
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select pg_temp.erro(24, 'authenticated sem usuário (sem sub)', 'É preciso entrar',
  $$select public.criar_demo('bruno')$$);

reset role;
select pg_temp.valor(25, 'cópias registradas: U1 3, U2 1; modelos intactos e sem membro',
  'U1:3 U2:1 | modelos: 34+46 respostas, 0 membros, 0 links',
  $$select 'U1:' || (select count(*) from privado.demo_copias where user_id = '00000000-0000-4000-a000-0000000000a1')
        || ' U2:' || (select count(*) from privado.demo_copias where user_id = '00000000-0000-4000-a000-0000000000a2')
        || ' | modelos: ' || (select count(*) from public.respostas where perfil_id = current_setting('t.m_bruno')::uuid)
        || '+' || (select count(*) from public.respostas where perfil_id = current_setting('t.m_theo')::uuid)
        || ' respostas, ' || (select count(*) from public.membros where perfil_id in (current_setting('t.m_bruno')::uuid, current_setting('t.m_theo')::uuid))
        || ' membros, ' || (select count(*) from public.acessos where perfil_id in (current_setting('t.m_bruno')::uuid, current_setting('t.m_theo')::uuid))
        || ' links'$$);

-- ---------- Trava 1: X01_diagnostico só sai pela seção diagnostico ----------
select pg_temp.valor(26, 'perguntas_condicao() tem A09 e X01 (trava)', '{A09_condicao,X01_diagnostico}',
  $$select privado.perguntas_condicao()::text$$);
set local role authenticated;
select pg_temp.como('00000000-0000-4000-a000-0000000000a1');
insert into public.respostas (perfil_id, pergunta_id, secao_id, valores, origem) values
  (current_setting('t.c1')::uuid, 'X01_diagnostico', 'opcional_sensivel', '["tdah"]', 'eu');
with r as (
  select * from public.criar_acesso(current_setting('t.c1')::uuid, 'saude', null,
                                    array['opcional_sensivel'], now() + interval '7 days')
) select set_config('t.tok2', r.token, true) from r;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.valor(27, 'X01 gravado em opcional_sensivel não sai nessa seção', 'opcional_sensivel:X00_quer_saude',
  $$select pg_temp.mapa(public.ver_perfil(current_setting('t.tok2')))$$);

-- ---------- Trava 2: perfil 'pessoa' que perdeu o dono ----------
reset role;
-- Simula a perda do dono: o único membro vira gestor autorizado.
update public.membros set papel = 'gestor_familia', relacao = 'irmao', autorizado = true
 where perfil_id = current_setting('t.c1')::uuid;
set local role authenticated;
select pg_temp.como('00000000-0000-4000-a000-0000000000a1');
select pg_temp.erro(28, 'gestor autorizado de perfil "pessoa" sem dono não liga a condição', 'Só a própria pessoa',
  $$select public.definir_mostrar_condicao(current_setting('t.c1')::uuid, true)$$);
reset role;
select pg_temp.valor(29, 'mostrar_condicao da cópia do Bruno continua false', 'false',
  $$select mostrar_condicao::text from public.preferencias where perfil_id = current_setting('t.c1')::uuid$$);

-- ---------- Catálogo ----------
select pg_temp.valor(30, 'criar_demo: security definer, search_path vazio; execute só authenticated',
  'true:search_path="" · anon false · auth true',
  $$select p.prosecdef::text || ':' || array_to_string(p.proconfig, ',')
        || ' · anon ' || has_function_privilege('anon', 'public.criar_demo(text)', 'execute')::text
        || ' · auth ' || has_function_privilege('authenticated', 'public.criar_demo(text)', 'execute')::text
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'criar_demo'$$);
select pg_temp.valor(31, 'tabelas privado.demo_*: RLS ligada e nenhum privilégio para anon e authenticated',
  'demo_copias:true:false:false · demo_modelos:true:false:false',
  $$select string_agg(c.relname || ':' || c.relrowsecurity::text || ':'
                      || has_table_privilege('anon', c.oid, 'select,insert,update,delete')::text || ':'
                      || has_table_privilege('authenticated', c.oid, 'select,insert,update,delete')::text,
                      ' · ' order by c.relname)
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'privado' and c.relname in ('demo_modelos', 'demo_copias')$$);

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
  raise exception E'TESTES 0004: % de % OK (transação desfeita de propósito)\n%', certos, total, v;
end $f$;

rollback;
