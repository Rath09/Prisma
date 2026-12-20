-- Testes da migração 0003 (S09b): definir_mostrar_condicao em perfil sem dono (D16),
-- listar_acessos só para dono e gestor autorizado (D17), perguntas_condicao só com A09 (D15).
-- Só dados fictícios (seeds Theo, 8 anos, e Bruno, 24 anos; usuários de teste).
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

-- Entra como um usuário fictício (o papel do banco continua o mesmo).
create function pg_temp.como(p_uid text)
returns void language sql as $f$
  select set_config('request.jwt.claims',
                    json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
$f$;

-- Seções e perguntas do resultado de ver_perfil: 'secao:pergunta+pergunta,...'.
create function pg_temp.mapa(p jsonb)
returns text language sql as $f$
  select coalesce(string_agg(s->>'secao_id' || ':' || coalesce(
           (select string_agg(r->>'pergunta_id', '+' order by r->>'pergunta_id')
              from jsonb_array_elements(s->'respostas') r), '-'), ',' order by o), '(nenhuma)')
    from jsonb_array_elements(p->'secoes') with ordinality as e(s, o);
$f$;

-- Usuários fictícios
-- A = Bruno (24 anos, dono)                  B = mãe do Theo (8 anos), gestora autorizada
-- C = irmão do Bruno, SEM autorização        I = mãe do Bruno, gestora AUTORIZADA (perfil com dono)
-- D = tio do Theo, membro SEM autorização    F = irmão de um adulto, perfil familia_sem_autorizacao
-- G = irmã de um adulto, familia_autorizada  H = mãe de adolescente, perfil familia_sem_autorizacao
-- E = estranho, não é membro de nada
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-00000000000a', 'bruno.teste@exemplo.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-00000000000b', 'mae.theo.teste@exemplo.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-00000000000c', 'irmao.bruno.teste@exemplo.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-00000000000d', 'tio.theo.teste@exemplo.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-00000000000e', 'estranho.teste@exemplo.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-00000000000f', 'irmao.adulto.teste@exemplo.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000010', 'irma.adulto.teste@exemplo.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000011', 'mae.adolescente.teste@exemplo.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000012', 'mae.bruno.teste@exemplo.invalid', 'authenticated', 'authenticated');

set local role authenticated;

-- ---------- Perfis ----------
select pg_temp.como('00000000-0000-4000-a000-00000000000a');
select set_config('t.bruno', public.criar_perfil('Bruno', '18mais', 'pessoa')::text, true);
select pg_temp.como('00000000-0000-4000-a000-00000000000b');
select set_config('t.theo',
  public.criar_perfil('Theo', 'ate11', 'familia_autorizada', null, now(), 'mae_pai')::text, true);
select pg_temp.como('00000000-0000-4000-a000-00000000000f');
-- Adulto, família, sem meio de autorização: criar_perfil marca familia_sem_autorizacao.
select set_config('t.adulto_sem',
  public.criar_perfil('Adulto sem autorização', '18mais', 'familia_autorizada', null, null, 'irmao')::text, true);
select pg_temp.como('00000000-0000-4000-a000-000000000010');
select set_config('t.adulto_aut',
  public.criar_perfil('Adulto autorizado', '18mais', 'familia_autorizada', array['fala'], null, 'irmao')::text, true);
select pg_temp.como('00000000-0000-4000-a000-000000000011');
select set_config('t.teen_sem',
  public.criar_perfil('Adolescente teste', '12a17', 'familia_sem_autorizacao', null, null, 'mae_pai')::text, true);

reset role;
insert into public.membros (perfil_id, user_id, papel, relacao, autorizado) values
  (current_setting('t.bruno')::uuid, '00000000-0000-4000-a000-00000000000c', 'gestor_familia', 'irmao', false),
  (current_setting('t.bruno')::uuid, '00000000-0000-4000-a000-000000000012', 'gestor_familia', 'mae_pai', true),
  (current_setting('t.theo')::uuid, '00000000-0000-4000-a000-00000000000d', 'gestor_familia', 'outro', false);
select pg_temp.valor(1, 'cenário: modos e autorização dos gestores como criar_perfil grava',
  'adulto_sem: familia_sem_autorizacao/false · adulto_aut: familia_autorizada/true · teen_sem: familia_sem_autorizacao/true',
  $$select 'adulto_sem: ' || (select p.modo || '/' || m.autorizado from public.perfis p join public.membros m on m.perfil_id = p.id
                                where p.id = current_setting('t.adulto_sem')::uuid)
        || ' · adulto_aut: ' || (select p.modo || '/' || m.autorizado from public.perfis p join public.membros m on m.perfil_id = p.id
                                where p.id = current_setting('t.adulto_aut')::uuid)
        || ' · teen_sem: ' || (select p.modo || '/' || m.autorizado from public.perfis p join public.membros m on m.perfil_id = p.id
                                where p.id = current_setting('t.teen_sem')::uuid)$$);
set local role authenticated;

-- ---------- D16: gestor autorizado em perfil de criança (sem dono) ----------
select pg_temp.como('00000000-0000-4000-a000-00000000000b');
insert into public.respostas (perfil_id, pergunta_id, secao_id, valores, origem) values
  (current_setting('t.theo')::uuid, 'A09_condicao', 'abertura', '["autismo"]', 'familia'),
  (current_setting('t.theo')::uuid, 'S01', 'saude', '"explicar antes"', 'familia');
select pg_temp.erro(2, 'B, antes de ligar: diagnostico do Theo é recusado em criar_acesso', 'escolheu mostrá-la',
  $$select public.criar_acesso(current_setting('t.theo')::uuid, 'saude', null, array['diagnostico'], now() + interval '7 days')$$);
select pg_temp.valor(3, 'B (gestora autorizada) liga a condição no Theo', 'true',
  $$select public.definir_mostrar_condicao(current_setting('t.theo')::uuid, true)::text$$);
reset role;
select pg_temp.valor(4, 'preferencias do Theo: mostrar_condicao = true', 'true',
  $$select mostrar_condicao::text from public.preferencias where perfil_id = current_setting('t.theo')::uuid$$);
set local role authenticated;
select pg_temp.como('00000000-0000-4000-a000-00000000000b');
with r as (
  select * from public.criar_acesso(current_setting('t.theo')::uuid, 'saude', null,
                                    array['saude', 'diagnostico'], now() + interval '7 days')
) select set_config('t.tok_theo', r.token, true) from r;
select pg_temp.valor(5, 'B: criar_acesso com diagnostico no Theo passa a ser aceito', '43',
  $$select char_length(current_setting('t.tok_theo'))::text$$);
select pg_temp.valor(6, 'B (gestora autorizada) lista os links do Theo', '1',
  $$select count(*)::text from public.listar_acessos(current_setting('t.theo')::uuid)$$);
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.valor(7, 'convidado (anon) vê diagnostico com A09 e saúde', 'diagnostico:A09_condicao,saude:S01',
  $$select pg_temp.mapa(public.ver_perfil(current_setting('t.tok_theo')))$$);
set local role authenticated;
select pg_temp.como('00000000-0000-4000-a000-00000000000b');
select pg_temp.valor(8, 'B desliga a condição no Theo', 'false',
  $$select public.definir_mostrar_condicao(current_setting('t.theo')::uuid, false)::text$$);
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.valor(9, 'desligada: o mesmo link mostra só saúde', 'saude:S01',
  $$select pg_temp.mapa(public.ver_perfil(current_setting('t.tok_theo')))$$);
set local role authenticated;
select pg_temp.como('00000000-0000-4000-a000-00000000000b');
select pg_temp.erro(10, 'B continua sem mudar mostrar_condicao direto na tabela', 'permission denied',
  $$update public.preferencias set mostrar_condicao = true where perfil_id = current_setting('t.theo')::uuid$$);

-- ---------- D16: adulto em familia_autorizada (sem dono) ----------
select pg_temp.como('00000000-0000-4000-a000-000000000010');
select pg_temp.valor(11, 'G (gestora autorizada, adulto familia_autorizada) liga a condição', 'true',
  $$select public.definir_mostrar_condicao(current_setting('t.adulto_aut')::uuid, true)::text$$);

-- ---------- D16: recusas ----------
select pg_temp.como('00000000-0000-4000-a000-000000000012');
select pg_temp.erro(12, 'I (gestora AUTORIZADA, perfil com dono) liga a condição do Bruno', 'Só a própria pessoa',
  $$select public.definir_mostrar_condicao(current_setting('t.bruno')::uuid, true)$$);
select pg_temp.como('00000000-0000-4000-a000-00000000000c');
select pg_temp.erro(13, 'C (sem autorização, perfil com dono) liga a condição do Bruno', 'Só a própria pessoa',
  $$select public.definir_mostrar_condicao(current_setting('t.bruno')::uuid, true)$$);
select pg_temp.como('00000000-0000-4000-a000-00000000000f');
select pg_temp.erro(14, 'F (gestor sem autorização, adulto familia_sem_autorizacao) liga a condição', 'não foi autorizado pela pessoa',
  $$select public.definir_mostrar_condicao(current_setting('t.adulto_sem')::uuid, true)$$);
select pg_temp.como('00000000-0000-4000-a000-000000000011');
select pg_temp.erro(15, 'H (adolescente familia_sem_autorizacao) liga a condição: continua recusado', 'não foi autorizado pela pessoa',
  $$select public.definir_mostrar_condicao(current_setting('t.teen_sem')::uuid, true)$$);
select pg_temp.erro(16, 'H: perfil familia_sem_autorizacao continua sem criar link (trigger intacto)', 'não pode ser compartilhado',
  $$select public.criar_acesso(current_setting('t.teen_sem')::uuid, 'professor', null, array['nucleo'], now() + interval '7 days')$$);
select pg_temp.como('00000000-0000-4000-a000-00000000000d');
select pg_temp.erro(17, 'D (membro sem autorização do Theo) liga a condição', 'familiar autorizado',
  $$select public.definir_mostrar_condicao(current_setting('t.theo')::uuid, true)$$);
select pg_temp.como('00000000-0000-4000-a000-00000000000e');
select pg_temp.erro(18, 'E (não-membro) liga a condição do Theo', 'Só a própria pessoa',
  $$select public.definir_mostrar_condicao(current_setting('t.theo')::uuid, true)$$);
reset role;
select pg_temp.valor(19, 'depois das recusas: Bruno sem preferências, Theo false, adultos sem e adolescente sem linha',
  'bruno: (nenhuma) · theo: false · adulto_sem: (nenhuma) · teen_sem: (nenhuma)',
  $$select 'bruno: ' || coalesce((select mostrar_condicao::text from public.preferencias where perfil_id = current_setting('t.bruno')::uuid), '(nenhuma)')
        || ' · theo: ' || coalesce((select mostrar_condicao::text from public.preferencias where perfil_id = current_setting('t.theo')::uuid), '(nenhuma)')
        || ' · adulto_sem: ' || coalesce((select mostrar_condicao::text from public.preferencias where perfil_id = current_setting('t.adulto_sem')::uuid), '(nenhuma)')
        || ' · teen_sem: ' || coalesce((select mostrar_condicao::text from public.preferencias where perfil_id = current_setting('t.teen_sem')::uuid), '(nenhuma)')$$);
set local role authenticated;

-- ---------- D17: listar_acessos ----------
select pg_temp.como('00000000-0000-4000-a000-00000000000c');
select pg_temp.erro(20, 'C (sem autorização) não lista os links do Bruno', 'familiar autorizado',
  $$select * from public.listar_acessos(current_setting('t.bruno')::uuid)$$);
select pg_temp.como('00000000-0000-4000-a000-00000000000d');
select pg_temp.erro(21, 'D (sem autorização) não lista os links do Theo', 'familiar autorizado',
  $$select * from public.listar_acessos(current_setting('t.theo')::uuid)$$);
select pg_temp.como('00000000-0000-4000-a000-00000000000f');
select pg_temp.erro(22, 'F (gestor sem autorização) não lista os links do adulto', 'familiar autorizado',
  $$select * from public.listar_acessos(current_setting('t.adulto_sem')::uuid)$$);
select pg_temp.como('00000000-0000-4000-a000-00000000000e');
select pg_temp.erro(23, 'E (não-membro) continua com "Perfil não encontrado"', 'Perfil não encontrado',
  $$select * from public.listar_acessos(current_setting('t.theo')::uuid)$$);

-- ---------- Dono continua podendo as duas coisas ----------
select pg_temp.como('00000000-0000-4000-a000-00000000000a');
insert into public.respostas (perfil_id, pergunta_id, secao_id, valores, origem) values
  (current_setting('t.bruno')::uuid, 'A09_condicao', 'abertura', '["autismo"]', 'eu');
select pg_temp.valor(24, 'A (dono) liga a condição', 'true',
  $$select public.definir_mostrar_condicao(current_setting('t.bruno')::uuid, true)::text$$);
select pg_temp.valor(25, 'A (dono) cria link com diagnostico', '1',
  $$select count(*)::text from public.criar_acesso(current_setting('t.bruno')::uuid, 'saude', null,
                                                   array['diagnostico'], now() + interval '7 days')$$);
select pg_temp.valor(26, 'A (dono) lista os links', '1',
  $$select count(*)::text from public.listar_acessos(current_setting('t.bruno')::uuid)$$);
select pg_temp.como('00000000-0000-4000-a000-000000000012');
select pg_temp.valor(27, 'I (gestora autorizada do Bruno) lista os links', '1',
  $$select count(*)::text from public.listar_acessos(current_setting('t.bruno')::uuid)$$);
select pg_temp.como('00000000-0000-4000-a000-00000000000a');
select pg_temp.valor(28, 'A (dono) desliga a condição', 'false',
  $$select public.definir_mostrar_condicao(current_setting('t.bruno')::uuid, false)::text$$);

-- ---------- Convidado sem conta ----------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.erro(29, 'anon chama definir_mostrar_condicao', 'permission denied',
  $$select public.definir_mostrar_condicao(current_setting('t.theo')::uuid, true)$$);
select pg_temp.erro(30, 'anon chama listar_acessos', 'permission denied',
  $$select * from public.listar_acessos(current_setting('t.theo')::uuid)$$);

-- ---------- Catálogo ----------
reset role;
-- A 0004 (S18a) devolveu X01_diagnostico à lista, só como trava; o que a D15 exige é que A09 esteja lá.
select pg_temp.valor(31, 'D15: perguntas_condicao() tem A09_condicao', 'true',
  $$select ('A09_condicao' = any (privado.perguntas_condicao()))::text$$);
select pg_temp.valor(32, 'as 3 funções: security definer (as 2 RPC) e search_path vazio',
  'definir_mostrar_condicao:true:search_path="" · listar_acessos:true:search_path="" · perguntas_condicao:false:search_path=""',
  $$select string_agg(p.proname || ':' || p.prosecdef::text || ':' || array_to_string(p.proconfig, ','), ' · ' order by p.proname)
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where (n.nspname, p.proname) in (('public', 'definir_mostrar_condicao'), ('public', 'listar_acessos'),
                                      ('privado', 'perguntas_condicao'))$$);
select pg_temp.valor(33, 'execute: só authenticated nas RPC; ninguém em perguntas_condicao',
  'definir: anon false, auth true · listar: anon false, auth true · perguntas: auth false',
  $$select 'definir: anon ' || has_function_privilege('anon', 'public.definir_mostrar_condicao(uuid, boolean)', 'execute')::text
        || ', auth ' || has_function_privilege('authenticated', 'public.definir_mostrar_condicao(uuid, boolean)', 'execute')::text
        || ' · listar: anon ' || has_function_privilege('anon', 'public.listar_acessos(uuid)', 'execute')::text
        || ', auth ' || has_function_privilege('authenticated', 'public.listar_acessos(uuid)', 'execute')::text
        || ' · perguntas: auth ' || has_function_privilege('authenticated', 'privado.perguntas_condicao()', 'execute')::text$$);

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
  raise exception E'TESTES 0003: % de % OK (transação desfeita de propósito)\n%', certos, total, v;
end $f$;

rollback;
