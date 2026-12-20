-- Testes da migração 0005 (S36): avatar do perfil sem foto (D23, D25).
-- Só dados fictícios (usuários de teste e os modelos Theo e Bruno).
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

create function pg_temp.como(p_uid text)
returns void language sql as $f$
  select set_config('request.jwt.claims',
                    json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
$f$;

-- Avatar legível: tipo/figura/cor ('-' quando não há figura).
create function pg_temp.av(a jsonb)
returns text language sql as $f$
  select coalesce(a ->> 'tipo', '?') || '/' || coalesce(a ->> 'figura', '-') || '/' || coalesce(a ->> 'cor', '?');
$f$;

-- Tenta gravar um avatar no perfil t.p1 (como o usuário atual).
create function pg_temp.gravar(p_valor text)
returns text language sql as $f$
  select format($q$update public.perfis set avatar = %L::jsonb where id = current_setting('t.p1')::uuid$q$, p_valor);
$f$;

-- U1 (dono do próprio perfil), U2 (outro usuário), U3 (mãe do Theo de teste e irmão de um adulto).
insert into auth.users (id, aud, role) values
  ('00000000-0000-4000-a000-0000000000b1', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-0000000000b2', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-0000000000b3', 'authenticated', 'authenticated');

-- ---------- Modelos da demonstração ----------
select pg_temp.valor(1, 'modelos: Theo com figura de trem, Bruno com iniciais',
  'bruno:iniciais/-/roxo · theo:figura/trem/azul',
  $$select string_agg(m.persona || ':' || pg_temp.av(p.avatar), ' · ' order by m.persona)
      from privado.demo_modelos m join public.perfis p on p.id = m.perfil_id$$);

set local role authenticated;

-- ---------- Perfil novo nasce com o padrão ----------
select pg_temp.como('00000000-0000-4000-a000-0000000000b1');
select set_config('t.p1', public.criar_perfil('Bruno teste', '18mais', 'pessoa')::text, true);
select pg_temp.valor(2, 'perfil novo: avatar padrão iniciais azul', 'iniciais/-/azul',
  $$select pg_temp.av(avatar) from public.perfis where id = current_setting('t.p1')::uuid$$);

-- ---------- Dono muda o avatar ----------
select pg_temp.valor(3, 'dono troca para figura (futebol, verde): 1 linha', '1',
  $$with u as (update public.perfis set avatar = '{"tipo":"figura","figura":"futebol","cor":"verde"}'
               where id = current_setting('t.p1')::uuid returning 1) select count(*)::text from u$$);
select pg_temp.valor(4, 'dono volta para iniciais grafite', 'iniciais/-/grafite',
  $$with u as (update public.perfis set avatar = '{"tipo":"iniciais","cor":"grafite"}'
               where id = current_setting('t.p1')::uuid returning avatar) select pg_temp.av(avatar) from u$$);
select pg_temp.erro(5, 'dono não muda outra coluna do perfil (modo) direto', 'permission denied',
  $$update public.perfis set modo = 'familia_autorizada' where id = current_setting('t.p1')::uuid$$);

-- ---------- Valores inválidos (todos recusados pelo check) ----------
select pg_temp.erro(6, 'URL no lugar da figura', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"figura","figura":"https://exemplo.com/a.png","cor":"azul"}'));
select pg_temp.erro(7, 'chave url a mais', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","url":"https://exemplo.com/a.png"}'));
select pg_temp.erro(8, 'texto livre (chave texto) a mais', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","texto":"oi"}'));
select pg_temp.erro(9, 'iniciais com chave figura', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","figura":"trem"}'));
select pg_temp.erro(10, 'cor fora da lista (amarelo)', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"amarelo"}'));
select pg_temp.erro(11, 'cor em hexadecimal', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"#ff0000"}'));
select pg_temp.erro(12, 'cor dentro de lista', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":["azul"]}'));
select pg_temp.erro(13, 'sem cor', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais"}'));
select pg_temp.erro(14, 'tipo foto', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"foto","cor":"azul"}'));
select pg_temp.erro(15, 'figura fora da lista', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"figura","figura":"gato","cor":"azul"}'));
select pg_temp.erro(16, 'tipo figura sem figura', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"figura","cor":"azul"}'));
select pg_temp.erro(17, 'não é objeto (texto)', 'perfis_avatar_valido',
  pg_temp.gravar('"azul"'));
select pg_temp.erro(18, 'objeto vazio', 'perfis_avatar_valido',
  pg_temp.gravar('{}'));
select pg_temp.erro(19, 'nulo', 'not-null',
  $$update public.perfis set avatar = null where id = current_setting('t.p1')::uuid$$);
select pg_temp.valor(20, 'depois das recusas, o avatar continua iniciais grafite', 'iniciais/-/grafite',
  $$select pg_temp.av(avatar) from public.perfis where id = current_setting('t.p1')::uuid$$);

-- ---------- Outro usuário não muda ----------
select pg_temp.como('00000000-0000-4000-a000-0000000000b2');
select pg_temp.valor(21, 'U2 tenta mudar o avatar do perfil de U1: 0 linhas', '0',
  $$with u as (update public.perfis set avatar = '{"tipo":"iniciais","cor":"rosa"}'
               where id = current_setting('t.p1')::uuid returning 1) select count(*)::text from u$$);

-- ---------- Família: gestor de criança muda; gestor sem autorização de adulto não ----------
select pg_temp.como('00000000-0000-4000-a000-0000000000b3');
select set_config('t.crianca',
  public.criar_perfil('Theo teste', 'ate11', 'familia_autorizada', null, now(), 'mae_pai')::text, true);
select set_config('t.adulto',
  public.criar_perfil('Adulto teste', '18mais', 'familia_autorizada', null, null, 'irmao')::text, true);
select pg_temp.valor(22, 'mãe (gestora) muda o avatar do perfil de criança: 1 linha', '1',
  $$with u as (update public.perfis set avatar = '{"tipo":"figura","figura":"tartaruga","cor":"rosa"}'
               where id = current_setting('t.crianca')::uuid returning 1) select count(*)::text from u$$);
select pg_temp.valor(23, 'irmão sem autorização não muda o avatar do adulto: 0 linhas', '0',
  $$with u as (update public.perfis set avatar = '{"tipo":"iniciais","cor":"rosa"}'
               where id = current_setting('t.adulto')::uuid returning 1) select count(*)::text from u$$);

-- ---------- ver_perfil devolve o avatar ----------
select pg_temp.como('00000000-0000-4000-a000-0000000000b1');
with r as (
  select * from public.criar_acesso(current_setting('t.p1')::uuid, 'professor', null,
                                    array['nucleo'], now() + interval '7 days')
) select set_config('t.tok1', r.token, true) from r;

-- ---------- criar_demo: a cópia herda o avatar do modelo ----------
select pg_temp.como('00000000-0000-4000-a000-0000000000b2');
select set_config('t.c_theo', public.criar_demo('theo')::text, true);
select set_config('t.c_bruno', public.criar_demo('bruno')::text, true);
select pg_temp.valor(24, 'cópias herdam: Theo figura de trem, Bruno iniciais roxo',
  'figura/trem/azul · iniciais/-/roxo',
  $$select (select pg_temp.av(avatar) from public.perfis where id = current_setting('t.c_theo')::uuid)
        || ' · ' || (select pg_temp.av(avatar) from public.perfis where id = current_setting('t.c_bruno')::uuid)$$);
select pg_temp.valor(25, 'mãe da demo (gestora) troca o avatar da cópia do Theo: 1 linha', '1',
  $$with u as (update public.perfis set avatar = '{"tipo":"figura","figura":"musica","cor":"laranja"}'
               where id = current_setting('t.c_theo')::uuid returning 1) select count(*)::text from u$$);
with r as (
  select * from public.criar_acesso(current_setting('t.c_bruno')::uuid, 'professor', null,
                                    array['nucleo'], now() + interval '7 days')
) select set_config('t.tok2', r.token, true) from r;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.valor(26, 'convidado: ver_perfil devolve nome e avatar do perfil de U1',
  'Bruno teste | iniciais/-/grafite',
  $$select (v ->> 'nome_exibicao') || ' | ' || pg_temp.av(v -> 'avatar')
      from public.ver_perfil(current_setting('t.tok1')) v$$);
select pg_temp.valor(27, 'convidado: ver_perfil da cópia de demo do Bruno devolve o avatar herdado',
  'Bruno (demonstração) | iniciais/-/roxo',
  $$select (v ->> 'nome_exibicao') || ' | ' || pg_temp.av(v -> 'avatar')
      from public.ver_perfil(current_setting('t.tok2')) v$$);
select pg_temp.valor(28, 'link inválido: só {"ativo": false}, sem avatar', '{"ativo": false}',
  $$select public.ver_perfil(repeat('x', 40))::text$$);
select pg_temp.erro(29, 'anon não lê perfis direto', 'permission denied',
  $$select avatar from public.perfis limit 1$$);

reset role;
select pg_temp.valor(30, 'modelo do Theo não mudou com a troca na cópia', 'figura/trem/azul',
  $$select pg_temp.av(p.avatar) from privado.demo_modelos m join public.perfis p on p.id = m.perfil_id
     where m.persona = 'theo'$$);

-- ---------- Catálogo ----------
select pg_temp.valor(31, 'grants da coluna avatar: authenticated update e select, anon nada',
  'auth upd true sel true · anon upd false sel false',
  $$select 'auth upd ' || has_column_privilege('authenticated', 'public.perfis', 'avatar', 'update')
        || ' sel ' || has_column_privilege('authenticated', 'public.perfis', 'avatar', 'select')
        || ' · anon upd ' || has_column_privilege('anon', 'public.perfis', 'avatar', 'update')
        || ' sel ' || has_column_privilege('anon', 'public.perfis', 'avatar', 'select')$$);
select pg_temp.valor(32, 'coluna avatar not null com padrão; check validado (vale para os perfis antigos)',
  $t$not null:'{"cor": "azul", "tipo": "iniciais"}'::jsonb:validado true$t$,
  $$select case when a.attnotnull then 'not null' else 'aceita nulo' end || ':'
        || pg_get_expr(d.adbin, d.adrelid) || ':validado '
        || (select c.convalidated from pg_constraint c
             where c.conrelid = 'public.perfis'::regclass and c.conname = 'perfis_avatar_valido')
      from pg_attribute a join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
     where a.attrelid = 'public.perfis'::regclass and a.attname = 'avatar'$$);
select pg_temp.valor(33, 'ver_perfil e criar_demo: security definer, search_path vazio; anon executa só ver_perfil',
  'criar_demo:true:search_path="":anon false · ver_perfil:true:search_path="":anon true',
  $$select string_agg(p.proname || ':' || p.prosecdef || ':' || array_to_string(p.proconfig, ',')
                      || ':anon ' || has_function_privilege('anon', p.oid, 'execute'), ' · ' order by p.proname)
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname in ('ver_perfil', 'criar_demo')$$);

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
  raise exception E'TESTES 0005: % de % OK (transação desfeita de propósito)\n%', certos, total, v;
end $f$;

rollback;
