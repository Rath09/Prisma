-- Testes da migração 0002 (S09): origem honesta do gestor, mostrar_condicao só pelo dono,
-- criar_acesso, revogar_acesso, listar_acessos e ver_perfil(token).
-- Ajustado à 0003 (testes 11, 33 e 47; D15, D16, D17): roda contra o banco com a 0003 aplicada.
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

-- Quantas linhas um comando (select/insert/update/delete) alcança.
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

-- Ids das respostas de uma chave do resultado de ver_perfil, em ordem: 'secao:pergunta,...'.
create function pg_temp.mapa(p jsonb)
returns text language sql as $f$
  select coalesce(string_agg(s->>'secao_id' || ':' || coalesce(
           (select string_agg(r->>'pergunta_id', '+' order by r->>'pergunta_id')
              from jsonb_array_elements(s->'respostas') r), '-'), ',' order by o), '(nenhuma)')
    from jsonb_array_elements(p->'secoes') with ordinality as e(s, o);
$f$;

-- Usuários fictícios
-- A = Bruno (24 anos, dono)            B = mãe do Theo (8 anos), gestora autorizada
-- C = irmão do Bruno, SEM autorização  D = pai do Theo, gestor autorizado
-- E = estranho, não é membro de nada
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-00000000000a', 'bruno.teste@exemplo.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-00000000000b', 'mae.theo.teste@exemplo.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-00000000000c', 'irmao.bruno.teste@exemplo.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-00000000000d', 'pai.theo.teste@exemplo.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-00000000000e', 'estranho.teste@exemplo.invalid', 'authenticated', 'authenticated');

set local role authenticated;

-- ---------- Perfis ----------
select pg_temp.como('00000000-0000-4000-a000-00000000000a');
select set_config('t.bruno', public.criar_perfil('Bruno', '18mais', 'pessoa')::text, true);
select pg_temp.como('00000000-0000-4000-a000-00000000000b');
select set_config('t.theo',
  public.criar_perfil('Theo', 'ate11', 'familia_autorizada', null, now(), 'mae_pai')::text, true);
select set_config('t.adulto_sem',
  public.criar_perfil('Adulto teste', '18mais', 'familia_autorizada', null, null, 'irmao')::text, true);

reset role;
insert into public.membros (perfil_id, user_id, papel, relacao, autorizado) values
  (current_setting('t.bruno')::uuid, '00000000-0000-4000-a000-00000000000c', 'gestor_familia', 'irmao', false),
  (current_setting('t.theo')::uuid, '00000000-0000-4000-a000-00000000000d', 'gestor_familia', 'mae_pai', true);
set local role authenticated;

-- ---------- Correção 1 (regra 3): gestor não grava origem 'eu' ----------
select pg_temp.como('00000000-0000-4000-a000-00000000000a');
select pg_temp.linhas(1, 'dono (A) grava resposta com origem eu', 1,
  $$insert into public.respostas (perfil_id, pergunta_id, secao_id, valores, origem)
    values (current_setting('t.bruno')::uuid, 'N01', 'nucleo', '"jogos"', 'eu')$$);
select pg_temp.como('00000000-0000-4000-a000-00000000000b');
select pg_temp.erro(2, 'gestora (B) grava origem eu no Theo', 'row-level security',
  $$insert into public.respostas (perfil_id, pergunta_id, secao_id, origem)
    values (current_setting('t.theo')::uuid, 'N01', 'nucleo', 'eu')$$);
select pg_temp.linhas(3, 'gestora (B) grava origem eu_com_ajuda no Theo', 1,
  $$insert into public.respostas (perfil_id, pergunta_id, secao_id, origem, ajudante_relacao)
    values (current_setting('t.theo')::uuid, 'N01', 'nucleo', 'eu_com_ajuda', 'mae_pai')$$);
select pg_temp.linhas(4, 'gestora (B) grava origem familia no Theo', 1,
  $$insert into public.respostas (perfil_id, pergunta_id, secao_id, origem)
    values (current_setting('t.theo')::uuid, 'N02', 'nucleo', 'familia')$$);
select pg_temp.erro(5, 'gestora (B) grava origem eu no perfil sem autorização', 'row-level security',
  $$insert into public.respostas (perfil_id, pergunta_id, secao_id, origem)
    values (current_setting('t.adulto_sem')::uuid, 'N01', 'nucleo', 'eu')$$);
select pg_temp.como('00000000-0000-4000-a000-00000000000d');
select pg_temp.erro(6, 'gestor autorizado (D) grava origem eu no Theo', 'row-level security',
  $$insert into public.respostas (perfil_id, pergunta_id, secao_id, origem)
    values (current_setting('t.theo')::uuid, 'N03', 'nucleo', 'eu')$$);

-- ---------- Correção 2 (regra 4): mostrar_condicao só pelo dono ----------
select pg_temp.como('00000000-0000-4000-a000-00000000000b');
select pg_temp.erro(7, 'B insere preferências já com mostrar_condicao = true', 'permission denied',
  $$insert into public.preferencias (perfil_id, mostrar_condicao) values (current_setting('t.theo')::uuid, true)$$);
select pg_temp.linhas(8, 'B insere preferências sem mostrar_condicao', 1,
  $$insert into public.preferencias (perfil_id, condicoes) values (current_setting('t.theo')::uuid, '{autismo}')$$);
select pg_temp.erro(9, 'B muda mostrar_condicao direto na tabela', 'permission denied',
  $$update public.preferencias set mostrar_condicao = true where perfil_id = current_setting('t.theo')::uuid$$);
select pg_temp.linhas(10, 'B continua mudando condicoes', 1,
  $$update public.preferencias set condicoes = '{autismo,tdah}' where perfil_id = current_setting('t.theo')::uuid$$);
-- Desde a 0003 (D16): no perfil sem dono (Theo), a gestora autorizada pode. Desliga aqui
-- para o Theo seguir sem mostrar_condicao no teste 23.
select pg_temp.valor(11, 'B (gestora autorizada, Theo sem dono) chama definir_mostrar_condicao (D16)', 'false',
  $$select public.definir_mostrar_condicao(current_setting('t.theo')::uuid, false)::text$$);
select pg_temp.como('00000000-0000-4000-a000-00000000000c');
select pg_temp.erro(12, 'C (sem autorização) chama definir_mostrar_condicao no Bruno', 'Só a própria pessoa',
  $$select public.definir_mostrar_condicao(current_setting('t.bruno')::uuid, true)$$);
select pg_temp.como('00000000-0000-4000-a000-00000000000a');
select pg_temp.erro(13, 'A (dono) muda mostrar_condicao direto na tabela', 'permission denied',
  $$update public.preferencias set mostrar_condicao = true where perfil_id = current_setting('t.bruno')::uuid$$);
select public.definir_mostrar_condicao(current_setting('t.bruno')::uuid, true);
select pg_temp.valor(14, 'A (dono) liga pela RPC (cria a linha de preferências)', 'true',
  $$select mostrar_condicao::text from public.preferencias where perfil_id = current_setting('t.bruno')::uuid$$);

-- Respostas do Bruno em várias seções (inclui saúde, opcional_sensivel e a condição da abertura).
insert into public.respostas (perfil_id, pergunta_id, secao_id, valores, origem) values
  (current_setting('t.bruno')::uuid, 'E01', 'escola', '"silencio"', 'eu'),
  (current_setting('t.bruno')::uuid, 'S01', 'saude', '"explicar antes"', 'eu'),
  (current_setting('t.bruno')::uuid, 'X02_medicacao', 'opcional_sensivel', '"remedio ficticio"', 'eu'),
  (current_setting('t.bruno')::uuid, 'A09_condicao', 'abertura', '["autismo"]', 'eu');
insert into public.secoes_revisao (perfil_id, secao_id) values
  (current_setting('t.bruno')::uuid, 'nucleo'), (current_setting('t.bruno')::uuid, 'escola');

-- ---------- criar_acesso ----------
with r as (
  select * from public.criar_acesso(current_setting('t.bruno')::uuid, 'professor', 'Escola 2026',
                                    array['nucleo', 'escola'], now() + interval '7 days')
) select set_config('t.tok_prof', r.token, true), set_config('t.id_prof', r.acesso_id::text, true) from r;
select pg_temp.valor(15, 'token do professor: 43 caracteres base64url (256 bits) e aparece na lista do dono',
  '43 / base64url / na lista',
  $$select char_length(current_setting('t.tok_prof')) || ' / '
        || case when current_setting('t.tok_prof') ~ '^[A-Za-z0-9_-]+$' then 'base64url' else 'formato errado' end
        || ' / ' || (select case when count(*) = 1 then 'na lista' else 'fora da lista' end
                       from public.listar_acessos(current_setting('t.bruno')::uuid) l
                      where l.id = current_setting('t.id_prof')::uuid)$$);
with r as (
  select * from public.criar_acesso(current_setting('t.bruno')::uuid, 'saude', null,
                                    array['saude', 'diagnostico'], now() + interval '30 days')
) select set_config('t.tok_saude', r.token, true), set_config('t.id_saude', r.acesso_id::text, true) from r;
with r as (
  select * from public.criar_acesso(current_setting('t.bruno')::uuid, 'trabalho', null,
                                    array['nucleo'], now() + interval '7 days')
) select set_config('t.tok_venc', r.token, true), set_config('t.id_venc', r.acesso_id::text, true) from r;
select pg_temp.erro(16, 'criar_acesso com data no passado', 'data no futuro',
  $$select public.criar_acesso(current_setting('t.bruno')::uuid, 'professor', null, array['nucleo'], now() - interval '1 day')$$);
select pg_temp.erro(17, 'criar_acesso com papel inventado', 'Papel desconhecido',
  $$select public.criar_acesso(current_setting('t.bruno')::uuid, 'vizinho', null, array['nucleo'], now() + interval '7 days')$$);
select pg_temp.erro(18, 'criar_acesso com a seção abertura', 'não se compartilha',
  $$select public.criar_acesso(current_setting('t.bruno')::uuid, 'professor', null, array['abertura'], now() + interval '7 days')$$);
select pg_temp.erro(19, 'A tenta ler acessos direto na tabela', 'permission denied',
  $$select token_hash from public.acessos$$);

-- Conferência do hash (como dono do banco).
reset role;
select pg_temp.valor(20, 'token_hash = sha256(token) e o token em claro não está na tabela', 'ok',
  $$select case when a.token_hash = encode(sha256(convert_to(current_setting('t.tok_prof'), 'UTF8')), 'hex')
                 and position(current_setting('t.tok_prof') in a::text) = 0 then 'ok' else 'falhou' end
      from public.acessos a where a.id = current_setting('t.id_prof')::uuid$$);
set local role authenticated;

-- ---------- Bloqueios de quem compartilha ----------
select pg_temp.como('00000000-0000-4000-a000-00000000000b');
select pg_temp.erro(21, 'regra 1: perfil familia_sem_autorizacao não cria acesso', 'não pode ser compartilhado',
  $$select public.criar_acesso(current_setting('t.adulto_sem')::uuid, 'professor', null, array['nucleo'], now() + interval '7 days')$$);
select set_config('t.teen_sem',
  public.criar_perfil('Adolescente teste', '12a17', 'familia_sem_autorizacao', null, null, 'mae_pai')::text, true);
select pg_temp.erro(50, 'regra 1: adolescente marcado sem autorização (gestora autorizada) não cria acesso',
  'não pode ser compartilhado',
  $$select public.criar_acesso(current_setting('t.teen_sem')::uuid, 'professor', null, array['nucleo'], now() + interval '7 days')$$);
select pg_temp.valor(22, 'gestora autorizada do Theo cria acesso', '1',
  $$select count(*)::text from public.criar_acesso(current_setting('t.theo')::uuid, 'professor', null,
                                                   array['nucleo'], now() + interval '7 days')$$);
select pg_temp.erro(23, 'condição: Theo sem mostrar_condicao não compartilha diagnostico', 'escolheu mostrá-la',
  $$select public.criar_acesso(current_setting('t.theo')::uuid, 'saude', null, array['diagnostico'], now() + interval '7 days')$$);
select pg_temp.como('00000000-0000-4000-a000-00000000000c');
select pg_temp.erro(24, 'C (sem autorização) cria acesso no Bruno', 'familiar autorizado',
  $$select public.criar_acesso(current_setting('t.bruno')::uuid, 'professor', null, array['nucleo'], now() + interval '7 days')$$);
reset role;
select pg_temp.erro(25, 'trigger: insert direto (dono do banco) em perfil sem autorização', 'não pode ser compartilhado',
  $$insert into public.acessos (perfil_id, papel, token_hash, secoes, expira_em)
    values (current_setting('t.adulto_sem')::uuid, 'professor', 'x', '{nucleo}', now() + interval '1 day')$$);
set local role authenticated;

-- ---------- Não-membro ----------
select pg_temp.como('00000000-0000-4000-a000-00000000000e');
select pg_temp.erro(26, 'não-membro (E) lista acessos do Bruno', 'Perfil não encontrado',
  $$select * from public.listar_acessos(current_setting('t.bruno')::uuid)$$);
select pg_temp.erro(27, 'não-membro (E) revoga acesso do Bruno', 'Link não encontrado',
  $$select public.revogar_acesso(current_setting('t.id_saude')::uuid)$$);
select pg_temp.erro(28, 'não-membro (E) cria acesso no Bruno', 'familiar autorizado',
  $$select public.criar_acesso(current_setting('t.bruno')::uuid, 'professor', null, array['nucleo'], now() + interval '7 days')$$);

-- ---------- ver_perfil como convidado (anon) ----------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select set_config('t.r_prof', public.ver_perfil(current_setting('t.tok_prof'))::text, true);
select pg_temp.valor(29, 'professor (escola+núcleo): ativo, nome, papel', 'true / Bruno / professor',
  $$select (r->>'ativo') || ' / ' || (r->>'nome_exibicao') || ' / ' || (r->>'papel')
      from (select current_setting('t.r_prof')::jsonb as r) x$$);
select pg_temp.valor(30, 'professor: só escola e núcleo, nada de saúde nem diagnóstico', 'escola:E01,nucleo:N01',
  $$select pg_temp.mapa(current_setting('t.r_prof')::jsonb)$$);
select pg_temp.valor(31, 'professor: resultado não tem S01, X01, X02, A09, token_hash nem autor_id', '0',
  $$select (position('S01' in v) + position('X01' in v) + position('X02' in v) + position('A09' in v)
            + position('token_hash' in v) + position('autor_id' in v))::text
      from (select current_setting('t.r_prof') as v) x$$);
select pg_temp.valor(32, 'professor: data de revisão por seção (escola e núcleo revisadas)', '2 de 2',
  $$select count(*) filter (where s->>'revisado_em' is not null) || ' de ' || count(*)
      from jsonb_array_elements(current_setting('t.r_prof')::jsonb->'secoes') s$$);
select pg_temp.valor(33, 'saúde+diagnóstico com mostrar_condicao = true (desde a 0003, D15: só A09)', 'diagnostico:A09_condicao,saude:S01',
  $$select pg_temp.mapa(public.ver_perfil(current_setting('t.tok_saude')))$$);
select pg_temp.erro(34, 'anon lê acessos direto', 'permission denied', $$select 1 from public.acessos$$);
select pg_temp.erro(35, 'anon lê visualizacoes direto', 'permission denied', $$select 1 from public.visualizacoes$$);
select pg_temp.erro(36, 'anon chama criar_acesso', 'permission denied',
  $$select public.criar_acesso(current_setting('t.bruno')::uuid, 'professor', null, array['nucleo'], now() + interval '7 days')$$);
select pg_temp.erro(37, 'anon chama revogar_acesso', 'permission denied',
  $$select public.revogar_acesso(current_setting('t.id_saude')::uuid)$$);
select pg_temp.erro(38, 'anon chama listar_acessos', 'permission denied',
  $$select * from public.listar_acessos(current_setting('t.bruno')::uuid)$$);
select pg_temp.erro(39, 'anon chama definir_mostrar_condicao', 'permission denied',
  $$select public.definir_mostrar_condicao(current_setting('t.bruno')::uuid, true)$$);
select pg_temp.valor(40, 'token inventado e token nulo devolvem inativo', '{"ativo": false} / {"ativo": false}',
  $$select public.ver_perfil('nao-existe-este-token-de-teste-123456')::text || ' / ' || public.ver_perfil(null)::text$$);

-- ---------- Dono desliga a condição: some até de link antigo ----------
set local role authenticated;
select pg_temp.como('00000000-0000-4000-a000-00000000000a');
select public.definir_mostrar_condicao(current_setting('t.bruno')::uuid, false);
select pg_temp.valor(41, 'mostrar_condicao = false: link saúde+diagnóstico mostra só saúde', 'saude:S01',
  $$select pg_temp.mapa(public.ver_perfil(current_setting('t.tok_saude')))$$);
select pg_temp.erro(42, 'mostrar_condicao = false: novo acesso com diagnostico é recusado', 'escolheu mostrá-la',
  $$select public.criar_acesso(current_setting('t.bruno')::uuid, 'saude', null, array['diagnostico'], now() + interval '7 days')$$);

-- ---------- Revogado e expirado ----------
select public.revogar_acesso(current_setting('t.id_prof')::uuid);
select pg_temp.linhas(43, 'revogar de novo não dá erro (idempotente)', 1,
  $$select public.revogar_acesso(current_setting('t.id_prof')::uuid)$$);
reset role;
update public.acessos set expira_em = now() - interval '1 minute' where id = current_setting('t.id_venc')::uuid;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.valor(44, 'token revogado devolve inativo, sem dados', '{"ativo": false}',
  $$select public.ver_perfil(current_setting('t.tok_prof'))::text$$);
select pg_temp.valor(45, 'token expirado devolve inativo, sem dados', '{"ativo": false}',
  $$select public.ver_perfil(current_setting('t.tok_venc'))::text$$);

-- ---------- Lista da tela de compartilhar ----------
set local role authenticated;
select pg_temp.como('00000000-0000-4000-a000-00000000000a');
select pg_temp.valor(46, 'dono lista: professor revogado, visto 1 vez (ativos não contam leitura recusada)',
  '3 links / professor: revogado, visto 1x, com data',
  $$select (select count(*) from public.listar_acessos(current_setting('t.bruno')::uuid)) || ' links / '
        || l.papel || ': ' || case when l.revogado_em is not null then 'revogado' else 'ativo' end
        || ', visto ' || l.vezes_visto || 'x, ' || case when l.ultimo_visto_em is not null then 'com data' else 'sem data' end
      from public.listar_acessos(current_setting('t.bruno')::uuid) l
     where l.id = current_setting('t.id_prof')::uuid$$);
select pg_temp.como('00000000-0000-4000-a000-00000000000c');
select pg_temp.erro(47, 'membro sem autorização (C) não vê a lista do perfil (D17, desde a 0003)', 'familiar autorizado',
  $$select * from public.listar_acessos(current_setting('t.bruno')::uuid)$$);
select pg_temp.erro(48, 'C (sem autorização) revoga acesso do Bruno', 'Link não encontrado',
  $$select public.revogar_acesso(current_setting('t.id_saude')::uuid)$$);
reset role;
select pg_temp.valor(49, 'acesso saúde continua ativo depois das tentativas de E e C', 'ativo',
  $$select case when revogado_em is null then 'ativo' else 'revogado' end
      from public.acessos where id = current_setting('t.id_saude')::uuid$$);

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
  raise exception E'TESTES 0002: % de % OK (transação desfeita de propósito)\n%', certos, total, v;
end $f$;

rollback;
