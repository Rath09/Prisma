-- Testes da migração 0007 (S55a): cordão no avatar (D35).
-- Só dados fictícios (usuários de teste e os modelos Theo e Bruno).
-- Roda numa transação e TERMINA COM UM ERRO DE PROPÓSITO que mostra o placar:
-- o erro desfaz tudo, então nada fica gravado no banco (nem os usuários de teste).
-- Como rodar: cole no SQL Editor do Supabase ou rode com psql. Linhas com [FALHA] = problema.
-- Depois rode a consulta do fim do arquivo: usuarios_teste tem de dar 0.
-- Ensaio antes de aplicar: begin; + o corpo de migrations/0007_cordao_avatar.sql + este arquivo
-- sem o "begin;" abaixo. Sem a migração, os casos com cordão dão [FALHA] (estado vermelho esperado).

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

-- Avatar legível: tipo/figura/cor/cordao ('-' quando não há figura ou cordão).
create function pg_temp.av(a jsonb)
returns text language sql as $f$
  select coalesce(a ->> 'tipo', '?') || '/' || coalesce(a ->> 'figura', '-') || '/'
         || coalesce(a ->> 'cor', '?') || '/' || coalesce(a ->> 'cordao', '-');
$f$;

-- Grava um avatar no perfil t.p1 (como o usuário atual) e devolve como ficou (nulo se 0 linhas).
create function pg_temp.gravar(p_valor text)
returns text language sql as $f$
  select format($q$with u as (update public.perfis set avatar = %L::jsonb
                              where id = current_setting('t.p1')::uuid returning avatar)
                   select pg_temp.av(avatar) from u$q$, p_valor);
$f$;

-- D1 (dono do próprio perfil), D2 (outro usuário; depois abre a demonstração do Theo).
insert into auth.users (id, aud, role) values
  ('00000000-0000-4000-a000-0000000000d1', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-0000000000d2', 'authenticated', 'authenticated');

-- ---------- Modelos da demonstração seguem sem cordão ----------
select pg_temp.valor(1, 'modelos: Theo e Bruno como antes, sem cordão',
  'bruno:iniciais/-/roxo/- · theo:figura/trem/azul/-',
  $$select string_agg(m.persona || ':' || pg_temp.av(p.avatar), ' · ' order by m.persona)
      from privado.demo_modelos m join public.perfis p on p.id = m.perfil_id$$);

set local role authenticated;

-- ---------- Avatar antigo (sem cordão) continua valendo ----------
select pg_temp.como('00000000-0000-4000-a000-0000000000d1');
select set_config('t.p1', public.criar_perfil('Bruno teste', '18mais', 'pessoa')::text, true);
select pg_temp.valor(2, 'perfil novo nasce sem cordão (padrão iniciais azul)', 'iniciais/-/azul/-',
  $$select pg_temp.av(avatar) from public.perfis where id = current_setting('t.p1')::uuid$$);
select pg_temp.valor(3, 'avatar antigo de iniciais, sem cordão, aceito', 'iniciais/-/grafite/-',
  pg_temp.gravar('{"tipo":"iniciais","cor":"grafite"}'));
select pg_temp.valor(4, 'avatar antigo de figura, sem cordão, aceito', 'figura/trem/azul/-',
  pg_temp.gravar('{"tipo":"figura","figura":"trem","cor":"azul"}'));

-- ---------- Os 8 cordões aceitos (4 com iniciais, 4 com figura) ----------
select pg_temp.valor(5, 'cordão girassol (iniciais)', 'iniciais/-/roxo/girassol',
  pg_temp.gravar('{"tipo":"iniciais","cor":"roxo","cordao":"girassol"}'));
select pg_temp.valor(6, 'cordão azul (iniciais)', 'iniciais/-/azul/azul',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","cordao":"azul"}'));
select pg_temp.valor(7, 'cordão roxo (iniciais)', 'iniciais/-/grafite/roxo',
  pg_temp.gravar('{"tipo":"iniciais","cor":"grafite","cordao":"roxo"}'));
select pg_temp.valor(8, 'cordão amarelo (iniciais)', 'iniciais/-/verde/amarelo',
  pg_temp.gravar('{"tipo":"iniciais","cor":"verde","cordao":"amarelo"}'));
select pg_temp.valor(9, 'cordão vermelho (figura)', 'figura/futebol/rosa/vermelho',
  pg_temp.gravar('{"tipo":"figura","figura":"futebol","cor":"rosa","cordao":"vermelho"}'));
select pg_temp.valor(10, 'cordão verde (figura)', 'figura/musica/laranja/verde',
  pg_temp.gravar('{"tipo":"figura","figura":"musica","cor":"laranja","cordao":"verde"}'));
select pg_temp.valor(11, 'cordão laranja (figura)', 'figura/videogame/azul/laranja',
  pg_temp.gravar('{"tipo":"figura","figura":"videogame","cor":"azul","cordao":"laranja"}'));
select pg_temp.valor(12, 'cordão rosa (figura; ordem das chaves não importa)', 'figura/tartaruga/verde/rosa',
  pg_temp.gravar('{"cordao":"rosa","cor":"verde","figura":"tartaruga","tipo":"figura"}'));

-- ---------- Tirar e pôr de novo ----------
select pg_temp.valor(13, 'dono tira o cordão (grava o avatar sem a chave)', 'iniciais/-/roxo/-',
  pg_temp.gravar('{"tipo":"iniciais","cor":"roxo"}'));
select pg_temp.valor(14, 'dono põe o cordão girassol de novo', 'iniciais/-/roxo/girassol',
  pg_temp.gravar('{"tipo":"iniciais","cor":"roxo","cordao":"girassol"}'));

-- ---------- Recusados pelo check ----------
select pg_temp.erro(15, 'cordão fora da lista (preto)', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","cordao":"preto"}'));
select pg_temp.erro(16, 'cordão com maiúscula (Azul)', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","cordao":"Azul"}'));
select pg_temp.erro(17, 'cordão com espaço no fim', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","cordao":"azul "}'));
select pg_temp.erro(18, 'cordão vazio', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","cordao":""}'));
select pg_temp.erro(19, 'cordão null no JSON (sem cordão é sem a chave)', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","cordao":null}'));
select pg_temp.erro(20, 'cordão número', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","cordao":1}'));
select pg_temp.erro(21, 'cordão dentro de lista', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","cordao":["azul"]}'));
select pg_temp.erro(22, 'cordão objeto', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","cordao":{"cor":"azul"}}'));
select pg_temp.erro(23, 'chave "cordão" com til (é chave extra)', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","cordão":"azul"}'));
select pg_temp.erro(24, 'chave extra (url) junto com cordão válido', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","cordao":"azul","url":"https://exemplo.com/a.png"}'));
select pg_temp.erro(25, 'chave extra (texto) sem cordão continua recusada', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","texto":"oi"}'));
select pg_temp.erro(26, 'iniciais com figura, mesmo com cordão', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"azul","figura":"trem","cordao":"azul"}'));
select pg_temp.erro(27, 'tipo figura sem figura, mesmo com cordão', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"figura","cor":"azul","cordao":"azul"}'));
select pg_temp.erro(28, 'tipo foto com cordão', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"foto","cor":"azul","cordao":"azul"}'));
select pg_temp.erro(29, 'só o cordão, sem tipo nem cor', 'perfis_avatar_valido',
  pg_temp.gravar('{"cordao":"azul"}'));
select pg_temp.erro(30, 'nome de cordão no lugar da cor (girassol)', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"girassol"}'));
select pg_temp.erro(31, 'cor amarelo continua fora (amarelo só vale como cordão)', 'perfis_avatar_valido',
  pg_temp.gravar('{"tipo":"iniciais","cor":"amarelo","cordao":"amarelo"}'));
select pg_temp.valor(32, 'depois das recusas, o avatar continua roxo com girassol', 'iniciais/-/roxo/girassol',
  $$select pg_temp.av(avatar) from public.perfis where id = current_setting('t.p1')::uuid$$);

-- ---------- Outro usuário não muda ----------
select pg_temp.como('00000000-0000-4000-a000-0000000000d2');
select pg_temp.valor(33, 'D2 tenta tirar o cordão do perfil de D1: 0 linhas', '0',
  $$with u as (update public.perfis set avatar = '{"tipo":"iniciais","cor":"roxo"}'
               where id = current_setting('t.p1')::uuid returning 1) select count(*)::text from u$$);

-- ---------- ver_perfil devolve o cordão ----------
select pg_temp.como('00000000-0000-4000-a000-0000000000d1');
with r as (
  select * from public.criar_acesso(current_setting('t.p1')::uuid, 'professor', null,
                                    array['nucleo'], now() + interval '7 days')
) select set_config('t.tok1', r.token, true) from r;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.valor(34, 'convidado: ver_perfil devolve nome e avatar com o cordão',
  'Bruno teste | iniciais/-/roxo/girassol',
  $$select (v ->> 'nome_exibicao') || ' | ' || pg_temp.av(v -> 'avatar')
      from public.ver_perfil(current_setting('t.tok1')) v$$);
select pg_temp.valor(35, 'convidado: o cordão vem como texto dentro de avatar', 'girassol:string',
  $$select (v -> 'avatar' ->> 'cordao') || ':' || jsonb_typeof(v -> 'avatar' -> 'cordao')
      from public.ver_perfil(current_setting('t.tok1')) v$$);
select pg_temp.valor(36, 'chaves do retorno de ver_perfil iguais às de antes',
  'ativo,avatar,dicas,nome_exibicao,papel,secoes',
  $$select string_agg(k, ',' order by k) from jsonb_object_keys(public.ver_perfil(current_setting('t.tok1'))) k$$);
select pg_temp.erro(37, 'anon não lê perfis direto (o cordão só sai por ver_perfil)', 'permission denied',
  $$select avatar from public.perfis limit 1$$);

-- Dono tira o cordão: o convidado deixa de ver na hora, sem a chave.
set local role authenticated;
select pg_temp.como('00000000-0000-4000-a000-0000000000d1');
select pg_temp.valor(38, 'dono tira o cordão e troca para figura', 'figura/musica/verde/-',
  pg_temp.gravar('{"tipo":"figura","figura":"musica","cor":"verde"}'));
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.valor(39, 'convidado: ver_perfil sem cordão não traz a chave',
  'figura/musica/verde/- | chave cordao ausente',
  $$select pg_temp.av(v -> 'avatar') || ' | chave cordao '
           || case when v -> 'avatar' -> 'cordao' is null then 'ausente' else 'presente' end
      from public.ver_perfil(current_setting('t.tok1')) v$$);

-- ---------- criar_demo copia o avatar inteiro, com cordão ----------
-- Só neste teste (é desfeito): o modelo do Theo ganha cordão azul. Fica dentro de pg_temp.valor
-- para que, rodado sem a migração, o teste mostre [FALHA] no placar em vez de parar no meio.
reset role;
select pg_temp.valor(40, 'preparação: o modelo do Theo ganha cordão azul (só neste teste): 1 linha', '1',
  $$with u as (update public.perfis p set avatar = p.avatar || '{"cordao": "azul"}'::jsonb
                 from privado.demo_modelos m where m.perfil_id = p.id and m.persona = 'theo'
               returning 1) select count(*)::text from u$$);
set local role authenticated;
select pg_temp.como('00000000-0000-4000-a000-0000000000d2');
select set_config('t.c_theo', public.criar_demo('theo')::text, true);
select pg_temp.valor(41, 'criar_demo: a cópia herda o avatar inteiro, com o cordão do modelo', 'figura/trem/azul/azul',
  $$select pg_temp.av(avatar) from public.perfis where id = current_setting('t.c_theo')::uuid$$);

-- ---------- Catálogo ----------
reset role;
select pg_temp.valor(42, 'um só check de avatar, validado (vale para os perfis antigos), com cordao',
  '1:true:true',
  $$select count(*) || ':' || bool_and(c.convalidated) || ':' || bool_and(pg_get_constraintdef(c.oid) like '%cordao%')
      from pg_constraint c
     where c.conrelid = 'public.perfis'::regclass and c.contype = 'c'
       and pg_get_constraintdef(c.oid) like '%avatar%'$$);
select pg_temp.valor(43, 'grants: authenticated update só em avatar e nome_exibicao; tabela fechada; anon nada',
  'auth upd avatar,nome_exibicao · auth tabela upd false ins false del false · anon sel false upd false',
  $$select 'auth upd ' || (select string_agg(cp.column_name, ',' order by cp.column_name)
                              from information_schema.column_privileges cp
                             where cp.table_schema = 'public' and cp.table_name = 'perfis'
                               and cp.grantee = 'authenticated' and cp.privilege_type = 'UPDATE')
        || ' · auth tabela upd ' || has_table_privilege('authenticated', 'public.perfis', 'update')
        || ' ins ' || has_table_privilege('authenticated', 'public.perfis', 'insert')
        || ' del ' || has_table_privilege('authenticated', 'public.perfis', 'delete')
        || ' · anon sel ' || has_column_privilege('anon', 'public.perfis', 'avatar', 'select')
        || ' upd ' || has_column_privilege('anon', 'public.perfis', 'avatar', 'update')$$);
select pg_temp.valor(44, 'ver_perfil e criar_demo: security definer, search_path vazio; anon executa só ver_perfil',
  'criar_demo:true:search_path="":anon false · ver_perfil:true:search_path="":anon true',
  $$select string_agg(p.proname || ':' || p.prosecdef || ':' || array_to_string(p.proconfig, ',')
                      || ':anon ' || has_function_privilege('anon', p.oid, 'execute'), ' · ' order by p.proname)
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname in ('ver_perfil', 'criar_demo')$$);
select pg_temp.valor(45, 'comentário da coluna avatar descreve o cordão', 'true',
  $$select (col_description('public.perfis'::regclass,
            (select attnum from pg_attribute where attrelid = 'public.perfis'::regclass and attname = 'avatar'))
            like '%cordao%girassol%')::text$$);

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
  raise exception E'TESTES 0007: % de % OK (transação desfeita de propósito)\n%', certos, total, v;
end $f$;

rollback;

-- Depois de rodar: nada pode ter ficado gravado (usuários de teste de todas as séries).
-- select count(*) as usuarios_teste from auth.users where id::text like '00000000-0000-4000-a000-%';
