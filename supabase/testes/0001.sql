-- Testes da migração 0001 (S07): RLS, eh_membro e criar_perfil.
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

-- Quantas linhas um comando (select/update/delete) alcança.
create function pg_temp.linhas(p_n int, p_caso text, p_esperado int, p_sql text)
returns void language plpgsql as $f$
declare v int;
begin
  execute p_sql;
  get diagnostics v = row_count;
  insert into resultado values (p_n, p_caso, p_esperado || ' linha(s)', v || ' linha(s)', v = p_esperado);
exception when others then
  insert into resultado values (p_n, p_caso, p_esperado || ' linha(s)', 'erro: ' || sqlerrm, false);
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

-- Usuários fictícios
-- A = Bruno (24 anos, dono do próprio perfil)   B = mãe do Theo (8 anos)
-- C = irmão do Bruno, gestor SEM autorização      D = pai do Theo, gestor autorizado
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-00000000000a', 'bruno.teste@exemplo.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-00000000000b', 'mae.theo.teste@exemplo.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-00000000000c', 'irmao.bruno.teste@exemplo.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-00000000000d', 'pai.theo.teste@exemplo.invalid', 'authenticated', 'authenticated');

-- ---------- A (Bruno) ----------
set local role authenticated;
select pg_temp.como('00000000-0000-4000-a000-00000000000a');
select set_config('t.bruno', public.criar_perfil('Bruno', '18mais', 'pessoa')::text, true);
select pg_temp.valor(1, 'A cria o próprio perfil adulto (criar_perfil)', 'pessoa / dono',
  $$select p.modo || ' / ' || m.papel from public.perfis p join public.membros m on m.perfil_id = p.id
    where p.id = current_setting('t.bruno')::uuid$$);
with r as (
  insert into public.respostas (perfil_id, pergunta_id, secao_id, valores, origem)
  values (current_setting('t.bruno')::uuid, 'N01', 'nucleo', '"jogos"', 'eu') returning id
) select set_config('t.resp_bruno', id::text, true) from r;
select pg_temp.erro(2, 'A grava resposta em nome de outro autor', 'row-level security',
  $$insert into public.respostas (perfil_id, pergunta_id, secao_id, origem, autor_id)
    values (current_setting('t.bruno')::uuid, 'N02', 'nucleo', 'eu', '00000000-0000-4000-a000-00000000000b')$$);

-- ---------- B (mãe do Theo) ----------
select pg_temp.como('00000000-0000-4000-a000-00000000000b');
select pg_temp.erro(3, 'criar_perfil de criança (ate11) SEM consentimento falha', 'consentimento',
  $$select public.criar_perfil('Theo', 'ate11', 'familia_autorizada', null, null, 'mae_pai')$$);
select set_config('t.theo',
  public.criar_perfil('Theo', 'ate11', 'familia_autorizada', null, now(), 'mae_pai')::text, true);
select pg_temp.valor(4, 'criar_perfil de criança COM consentimento', 'gestor_familia / autorizado=true / consentimento ok',
  $$select m.papel || ' / autorizado=' || m.autorizado || ' / consentimento '
         || case when p.consentimento_responsavel_em is not null then 'ok' else 'faltando' end
    from public.perfis p join public.membros m on m.perfil_id = p.id
    where p.id = current_setting('t.theo')::uuid$$);
select pg_temp.linhas(5, 'B não lê o perfil de A (Bruno)', 0,
  $$select 1 from public.perfis where id = current_setting('t.bruno')::uuid$$);
select set_config('t.adulto_sem',
  public.criar_perfil('Adulto teste', '18mais', 'familia_autorizada', null, null, 'irmao')::text, true);
select pg_temp.valor(6, 'família de adulto sem meio de autorização', 'familia_sem_autorizacao / autorizado=false',
  $$select p.modo || ' / autorizado=' || m.autorizado from public.perfis p
    join public.membros m on m.perfil_id = p.id where p.id = current_setting('t.adulto_sem')::uuid$$);
select set_config('t.adulto_com',
  public.criar_perfil('Adulto teste 2', '18mais', 'familia_autorizada', array['fala', 'caa'], null, 'mae_pai')::text, true);
select pg_temp.valor(7, 'família de adulto com meio (fala, caa)', 'familia_autorizada / {caa,fala} / autorizado=true',
  $$select p.modo || ' / ' || p.autorizacao_meio::text || ' / autorizado=' || m.autorizado from public.perfis p
    join public.membros m on m.perfil_id = p.id where p.id = current_setting('t.adulto_com')::uuid$$);
select pg_temp.erro(8, 'criar_perfil de família sem relação falha', 'relação',
  $$select public.criar_perfil('X', '12a17', 'familia_autorizada')$$);
select pg_temp.erro(9, 'criar_perfil com meio de autorização inválido falha', 'Meio de autorização',
  $$select public.criar_perfil('X', '18mais', 'familia_autorizada', array['telepatia'], null, 'irmao')$$);
with r as (
  insert into public.respostas (perfil_id, pergunta_id, secao_id, valores, origem)
  values (current_setting('t.theo')::uuid, 'N01', 'nucleo', '"desenhar"', 'familia') returning id
) select set_config('t.resp_theo', id::text, true) from r;
select pg_temp.linhas(10, 'regra 1: família monta perfil sem autorização (insere resposta)', 1,
  $$insert into public.respostas (perfil_id, pergunta_id, secao_id, origem)
    values (current_setting('t.adulto_sem')::uuid, 'N01', 'nucleo', 'familia')$$);
select pg_temp.linhas(11, 'gestor sem autorização não altera a linha do perfil adulto', 0,
  $$update public.perfis set nome_exibicao = 'Mudado' where id = current_setting('t.adulto_sem')::uuid$$);

-- Membros extras, como se viessem de um convite (função futura): C sem autorização no Bruno, D no Theo.
reset role;
insert into public.membros (perfil_id, user_id, papel, relacao, autorizado) values
  (current_setting('t.bruno')::uuid, '00000000-0000-4000-a000-00000000000c', 'gestor_familia', 'irmao', false),
  (current_setting('t.theo')::uuid, '00000000-0000-4000-a000-00000000000d', 'gestor_familia', 'mae_pai', true);
set local role authenticated;

-- ---------- C (gestor sem autorização no perfil adulto do Bruno, modo pessoa) ----------
select pg_temp.como('00000000-0000-4000-a000-00000000000c');
select pg_temp.linhas(12, 'C (sem autorização) altera nome do perfil adulto', 0,
  $$update public.perfis set nome_exibicao = 'Mudado' where id = current_setting('t.bruno')::uuid$$);
select pg_temp.erro(13, 'C (sem autorização) grava resposta no perfil adulto', 'row-level security',
  $$insert into public.respostas (perfil_id, pergunta_id, secao_id, origem)
    values (current_setting('t.bruno')::uuid, 'N02', 'nucleo', 'familia')$$);
select pg_temp.erro(14, 'C (sem autorização) grava preferências do perfil adulto', 'row-level security',
  $$insert into public.preferencias (perfil_id) values (current_setting('t.bruno')::uuid)$$);
select pg_temp.erro(15, 'C se dá autorização sozinho (update em membros)', 'permission denied',
  $$update public.membros set autorizado = true where user_id = '00000000-0000-4000-a000-00000000000c'$$);
select pg_temp.linhas(16, 'C apaga resposta do Bruno', 0,
  $$delete from public.respostas where id = current_setting('t.resp_bruno')::uuid$$);

-- ---------- D (pai do Theo) mexe em resposta de outro autor ----------
select pg_temp.como('00000000-0000-4000-a000-00000000000d');
select pg_temp.linhas(17, 'D vê a resposta da mãe (membro lê)', 1,
  $$select 1 from public.respostas where id = current_setting('t.resp_theo')::uuid$$);
select pg_temp.linhas(18, 'D altera resposta de outro autor', 0,
  $$update public.respostas set valores = '"mudado"' where id = current_setting('t.resp_theo')::uuid$$);
select pg_temp.linhas(19, 'D apaga resposta de outro autor', 0,
  $$delete from public.respostas where id = current_setting('t.resp_theo')::uuid$$);
select pg_temp.como('00000000-0000-4000-a000-00000000000b');
select pg_temp.linhas(20, 'B altera a própria resposta', 1,
  $$update public.respostas set valores = '"pintar"' where id = current_setting('t.resp_theo')::uuid$$);

-- ---------- A (Bruno) de novo ----------
select pg_temp.como('00000000-0000-4000-a000-00000000000a');
select pg_temp.valor(21, 'A não lê perfil, membros nem respostas de B (Theo)', '0/0/0',
  $$select (select count(*) from public.perfis where id = current_setting('t.theo')::uuid) || '/'
        || (select count(*) from public.membros where perfil_id = current_setting('t.theo')::uuid) || '/'
        || (select count(*) from public.respostas where perfil_id = current_setting('t.theo')::uuid)$$);
select pg_temp.linhas(22, 'A (dono) altera o nome do próprio perfil', 1,
  $$update public.perfis set nome_exibicao = 'Bruno S.' where id = current_setting('t.bruno')::uuid$$);
select pg_temp.erro(23, 'A muda o modo direto na tabela (só por função)', 'permission denied',
  $$update public.perfis set modo = 'familia_autorizada' where id = current_setting('t.bruno')::uuid$$);
select pg_temp.erro(24, 'A cria perfil direto na tabela (só por criar_perfil)', 'permission denied',
  $$insert into public.perfis (nome_exibicao, faixa_etaria, modo) values ('X', '18mais', 'pessoa')$$);
select pg_temp.erro(25, 'A marca aprovado_pela_pessoa direto na tabela', 'permission denied',
  $$update public.respostas set aprovado_pela_pessoa = true where id = current_setting('t.resp_bruno')::uuid$$);

-- ---------- anon (sem conta) ----------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $f$
declare t text; negadas int := 0;
begin
  foreach t in array array['perfis', 'membros', 'preferencias', 'respostas', 'secoes_revisao',
                           'acessos', 'visualizacoes', 'dicas'] loop
    begin
      execute format('select 1 from public.%I limit 1', t);
    exception when insufficient_privilege then
      negadas := negadas + 1;
    end;
  end loop;
  insert into resultado values (26, 'anon tenta ler as 8 tabelas', '8 de 8 negadas',
                                negadas || ' de 8 negadas', negadas = 8);
end $f$;
select pg_temp.erro(27, 'anon chama criar_perfil', 'permission denied',
  $$select public.criar_perfil('X', '18mais', 'pessoa')$$);
select pg_temp.erro(28, 'anon chama eh_membro', 'permission denied',
  $$select privado.eh_membro(current_setting('t.bruno')::uuid)$$);

-- ---------- sem conta logada, mas com papel authenticated ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select pg_temp.erro(29, 'criar_perfil sem auth.uid()', 'entrar na conta',
  $$select public.criar_perfil('X', '18mais', 'pessoa')$$);

-- ---------- Placar (e desfaz tudo) ----------
reset role;
do $f$
declare v text; total int; certos int;
begin
  select count(*), count(*) filter (where ok),
         string_agg(format('%s. [%s] %s | esperado: %s | obtido: %s',
                           n, case when ok then 'OK' else 'FALHA' end, caso, esperado, obtido),
                    E'\n' order by n)
    into total, certos, v
    from resultado;
  raise exception E'TESTES 0001: % de % OK (transação desfeita de propósito)\n%', certos, total, v;
end $f$;

rollback;
