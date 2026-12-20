-- Testes da migração 0006 (S21a): "dica que funcionou" (regra 10) — sugerir_dica,
-- listar_dicas, decidir_dica e dicas aprovadas dentro de ver_perfil.
-- Só dados fictícios (usuários de teste e perfis inventados).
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

-- Erro esperado com o código (SQLSTATE) e o hint que o front trata.
create function pg_temp.cod(p_n int, p_caso text, p_sqlstate text, p_hint text, p_sql text)
returns void language plpgsql as $f$
declare v_hint text;
begin
  execute p_sql;
  insert into resultado values (p_n, p_caso, p_sqlstate || ' / ' || p_hint, 'passou sem erro', false);
exception when others then
  get stacked diagnostics v_hint = pg_exception_hint;
  insert into resultado values (p_n, p_caso, p_sqlstate || ' / ' || p_hint,
                                sqlstate || ' / ' || coalesce(v_hint, '(sem hint)'),
                                sqlstate = p_sqlstate and v_hint is not distinct from p_hint);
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

-- Envia n dicas pelo token (cada uma com texto diferente).
create function pg_temp.enviar(p_tok text, p_secao text, p_prefixo text, p_n int)
returns text language plpgsql as $f$
begin
  for i in 1..p_n loop
    perform public.sugerir_dica(p_tok, p_secao, p_prefixo || i);
  end loop;
  return p_n::text;
end $f$;

-- Lista os textos das dicas que o convidado enxerga em ver_perfil.
create function pg_temp.textos(p_tok text)
returns text language sql as $f$
  select coalesce(string_agg((d ->> 'secao_id') || ':' || (d ->> 'texto') || ':' || (d ->> 'papel'), ' | '
                             order by d ->> 'texto'), '(nenhuma)')
    from jsonb_array_elements(public.ver_perfil(p_tok) -> 'dicas') d;
$f$;

-- A (dono do Bruno), B (estranho), C (irmão sem autorização), D (irmã autorizada).
insert into auth.users (id, aud, role) values
  ('00000000-0000-4000-a000-0000000000c1', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-0000000000c2', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-0000000000c3', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-0000000000c4', 'authenticated', 'authenticated');

set local role authenticated;

-- ---------- Preparação: perfil, resposta, links ----------
select pg_temp.como('00000000-0000-4000-a000-0000000000c1');
select set_config('t.bruno', public.criar_perfil('Bruno teste', '18mais', 'pessoa')::text, true);
insert into public.respostas (perfil_id, pergunta_id, secao_id, valores, origem)
  values (current_setting('t.bruno')::uuid, 'N01', 'nucleo', '"jogos"', 'eu');

-- tok1: nucleo + escola; tok_esc: só escola; tok_rev: revogado; tok_exp: expira já;
-- tok_lim: só para o limite; tok_dia: link com 'diagnostico' (depois a pessoa desliga).
with r as (select * from public.criar_acesso(current_setting('t.bruno')::uuid, 'professor', null,
                       array['nucleo', 'escola'], now() + interval '7 days'))
  select set_config('t.tok1', r.token, true), set_config('t.ac1', r.acesso_id::text, true) from r;
with r as (select * from public.criar_acesso(current_setting('t.bruno')::uuid, 'saude', null,
                       array['escola'], now() + interval '7 days'))
  select set_config('t.tok_esc', r.token, true) from r;
with r as (select * from public.criar_acesso(current_setting('t.bruno')::uuid, 'lazer', null,
                       array['nucleo'], now() + interval '7 days'))
  select set_config('t.tok_rev', r.token, true), set_config('t.ac_rev', r.acesso_id::text, true) from r;
select public.revogar_acesso(current_setting('t.ac_rev')::uuid);
with r as (select * from public.criar_acesso(current_setting('t.bruno')::uuid, 'trabalho', null,
                       array['nucleo'], now() + interval '7 days'))
  select set_config('t.tok_exp', r.token, true), set_config('t.ac_exp', r.acesso_id::text, true) from r;
with r as (select * from public.criar_acesso(current_setting('t.bruno')::uuid, 'cuidador', null,
                       array['nucleo'], now() + interval '7 days'))
  select set_config('t.tok_lim', r.token, true), set_config('t.ac_lim', r.acesso_id::text, true) from r;
select public.definir_mostrar_condicao(current_setting('t.bruno')::uuid, true);
with r as (select * from public.criar_acesso(current_setting('t.bruno')::uuid, 'terapeuta', null,
                       array['nucleo', 'diagnostico'], now() + interval '7 days'))
  select set_config('t.tok_dia', r.token, true) from r;
select public.definir_mostrar_condicao(current_setting('t.bruno')::uuid, false);

reset role;
-- C: irmão sem autorização da pessoa. D: irmã autorizada.
insert into public.membros (perfil_id, user_id, papel, relacao, autorizado) values
  (current_setting('t.bruno')::uuid, '00000000-0000-4000-a000-0000000000c3', 'gestor_familia', 'irmao', false),
  (current_setting('t.bruno')::uuid, '00000000-0000-4000-a000-0000000000c4', 'gestor_familia', 'irma', true);
update public.acessos set expira_em = now() - interval '1 hour' where id = current_setting('t.ac_exp')::uuid;

-- ---------- Convidado sugere (anon) ----------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select pg_temp.valor(1, 'token válido: sugere dica de seção liberada (nucleo)',
  '{"enviada": true, "restantes_hoje": 9}',
  $$select public.sugerir_dica(current_setting('t.tok1'), 'nucleo', 'Avisar antes de mudar a rotina')::text$$);
select pg_temp.valor(2, 'segunda dica no escola, com espaços nas pontas',
  '{"enviada": true, "restantes_hoje": 8}',
  $$select public.sugerir_dica(current_setting('t.tok1'), 'escola', '   Usar a lista de passos na mesa   ')::text$$);
select pg_temp.valor(3, 'mais três pendentes para decidir depois', '3',
  $$select pg_temp.enviar(current_setting('t.tok1'), 'nucleo', 'Pendente ', 1)::int
         + pg_temp.enviar(current_setting('t.tok1'), 'escola', 'Rejeitar ', 1)::int
         + pg_temp.enviar(current_setting('t.tok1'), 'escola', 'Segunda aprovada ', 1)::int$$);
select pg_temp.valor(4, 'texto de exatamente 140 caracteres vale', '{"enviada": true, "restantes_hoje": 4}',
  $$select public.sugerir_dica(current_setting('t.tok1'), 'nucleo', repeat('a', 140))::text$$);

select pg_temp.cod(5, 'token curto', 'DC001', 'link_inativo',
  $$select public.sugerir_dica('curto', 'nucleo', 'oi')$$);
select pg_temp.cod(6, 'token nulo', 'DC001', 'link_inativo',
  $$select public.sugerir_dica(null, 'nucleo', 'oi')$$);
select pg_temp.cod(7, 'token desconhecido (40 letras)', 'DC001', 'link_inativo',
  $$select public.sugerir_dica(repeat('x', 40), 'nucleo', 'oi')$$);
select pg_temp.cod(8, 'link revogado', 'DC001', 'link_inativo',
  $$select public.sugerir_dica(current_setting('t.tok_rev'), 'nucleo', 'oi')$$);
select pg_temp.cod(9, 'link expirado', 'DC001', 'link_inativo',
  $$select public.sugerir_dica(current_setting('t.tok_exp'), 'nucleo', 'oi')$$);
select pg_temp.cod(10, 'seção que existe mas não está liberada neste link (trabalho)', 'DC002', 'secao_nao_liberada',
  $$select public.sugerir_dica(current_setting('t.tok1'), 'trabalho', 'oi')$$);
select pg_temp.cod(11, 'seção que não existe', 'DC002', 'secao_nao_liberada',
  $$select public.sugerir_dica(current_setting('t.tok1'), 'xyz', 'oi')$$);
select pg_temp.cod(12, 'seção nula', 'DC002', 'secao_nao_liberada',
  $$select public.sugerir_dica(current_setting('t.tok1'), null, 'oi')$$);
select pg_temp.cod(13, 'link só da escola não aceita nucleo', 'DC002', 'secao_nao_liberada',
  $$select public.sugerir_dica(current_setting('t.tok_esc'), 'nucleo', 'oi')$$);
select pg_temp.cod(14, 'diagnostico no link, mas a pessoa desligou mostrar_condicao', 'DC002', 'secao_nao_liberada',
  $$select public.sugerir_dica(current_setting('t.tok_dia'), 'diagnostico', 'oi')$$);
select pg_temp.cod(15, 'texto vazio', 'DC003', 'texto_invalido',
  $$select public.sugerir_dica(current_setting('t.tok1'), 'nucleo', '')$$);
select pg_temp.cod(16, 'texto só com espaços e quebra de linha', 'DC003', 'texto_invalido',
  $$select public.sugerir_dica(current_setting('t.tok1'), 'nucleo', E'   \n  ')$$);
select pg_temp.cod(17, 'texto nulo', 'DC003', 'texto_invalido',
  $$select public.sugerir_dica(current_setting('t.tok1'), 'nucleo', null)$$);
select pg_temp.cod(18, 'texto com 141 caracteres', 'DC003', 'texto_invalido',
  $$select public.sugerir_dica(current_setting('t.tok1'), 'nucleo', repeat('a', 141))$$);
select pg_temp.valor(19, 'o limite é de caracteres, não de bytes: 140 letras com acento valem',
  '{"enviada": true, "restantes_hoje": 9}',
  $$select public.sugerir_dica(current_setting('t.tok_esc'), 'escola', repeat('ã', 140))::text$$);

-- Limite diário: 10 por acesso.
select pg_temp.valor(20, 'tok_lim: 10 dicas passam', '10',
  $$select pg_temp.enviar(current_setting('t.tok_lim'), 'nucleo', 'Limite ', 10)$$);
select pg_temp.cod(21, '11ª dica no dia por este link', 'DC004', 'limite_diario',
  $$select public.sugerir_dica(current_setting('t.tok_lim'), 'nucleo', 'Limite 11')$$);
select pg_temp.valor(22, 'o limite é por link: tok1 ainda aceita (já tem 6, vai a 7)',
  '{"enviada": true, "restantes_hoje": 3}',
  $$select public.sugerir_dica(current_setting('t.tok1'), 'nucleo', 'Dica do outro link')::text$$);

-- Convidado não lê nem decide nada pelo caminho de dono.
select pg_temp.erro(23, 'anon não lê dicas direto', 'permission denied',
  $$select * from public.dicas$$);
select pg_temp.erro(24, 'anon não executa listar_dicas', 'permission denied',
  $$select * from public.listar_dicas(current_setting('t.bruno')::uuid)$$);
select pg_temp.erro(25, 'anon não executa decidir_dica', 'permission denied',
  $$select public.decidir_dica(gen_random_uuid(), true)$$);
select pg_temp.valor(26, 'convidado: pendentes não aparecem em ver_perfil', '(nenhuma)',
  $$select pg_temp.textos(current_setting('t.tok1'))$$);

-- ---------- Fora da transação do convidado: o que foi gravado ----------
reset role;
select pg_temp.valor(27, 'gravadas pendentes, ligadas ao link (tok1: 7; tok_lim: 10; no perfil: 18 com a do tok_esc; recusas não gravaram)',
  '7/10/18 pendentes',
  $$select (select count(*) from public.dicas where acesso_id = current_setting('t.ac1')::uuid)
        || '/' || (select count(*) from public.dicas where acesso_id = current_setting('t.ac_lim')::uuid)
        || '/' || (select count(*) from public.dicas where perfil_id = current_setting('t.bruno')::uuid
                    and status = 'pendente') || ' pendentes'$$);
select pg_temp.valor(28, 'o texto é gravado sem os espaços das pontas', 'Usar a lista de passos na mesa',
  $$select texto from public.dicas where texto like '%lista de passos%'$$);
select set_config('t.d_nucleo', (select id::text from public.dicas where texto = 'Avisar antes de mudar a rotina'), true);
select set_config('t.d_escola', (select id::text from public.dicas where texto = 'Usar a lista de passos na mesa'), true);
select set_config('t.d_rej', (select id::text from public.dicas where texto = 'Rejeitar 1'), true);
select set_config('t.d_pend', (select id::text from public.dicas where texto = 'Pendente 1'), true);
select set_config('t.d_esc2', (select id::text from public.dicas where texto = 'Segunda aprovada 1'), true);

-- Limite por dia: dicas com mais de 24 horas não contam.
update public.dicas set criado_em = now() - interval '25 hours' where acesso_id = current_setting('t.ac_lim')::uuid;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.valor(29, 'dicas de 25 horas atrás não contam: o tok_lim volta a aceitar',
  '{"enviada": true, "restantes_hoje": 9}',
  $$select public.sugerir_dica(current_setting('t.tok_lim'), 'nucleo', 'Dia seguinte')::text$$);

-- ---------- Quem gere o perfil ----------
set local role authenticated;

select pg_temp.como('00000000-0000-4000-a000-0000000000c2');
select pg_temp.erro(30, 'estranho não lista as dicas', 'Perfil não encontrado',
  $$select * from public.listar_dicas(current_setting('t.bruno')::uuid)$$);
select pg_temp.erro(31, 'estranho não aprova', 'Dica não encontrada',
  $$select public.decidir_dica(current_setting('t.d_nucleo')::uuid, true)$$);
select pg_temp.erro(32, 'estranho não rejeita', 'Dica não encontrada',
  $$select public.decidir_dica(current_setting('t.d_nucleo')::uuid, false)$$);
select pg_temp.valor(33, 'estranho não vê dicas pela tabela (RLS): 0 linhas', '0',
  $$select count(*)::text from public.dicas$$);

select pg_temp.como('00000000-0000-4000-a000-0000000000c3');
select pg_temp.erro(34, 'irmão sem autorização da pessoa não lista', 'Perfil não encontrado',
  $$select * from public.listar_dicas(current_setting('t.bruno')::uuid)$$);
select pg_temp.erro(35, 'irmão sem autorização não aprova', 'Dica não encontrada',
  $$select public.decidir_dica(current_setting('t.d_nucleo')::uuid, true)$$);
select pg_temp.valor(36, 'irmão sem autorização não vê dicas pela tabela: 0 linhas', '0',
  $$select count(*)::text from public.dicas$$);

select pg_temp.como('00000000-0000-4000-a000-0000000000c1');
select pg_temp.valor(37, 'dono lista as pendentes: 19 (papel de quem sugeriu junto)', '19 | cuidador,professor,saude',
  $$select count(*) || ' | ' || string_agg(distinct papel, ',') from public.listar_dicas(current_setting('t.bruno')::uuid, 'pendente')$$);
select pg_temp.valor(38, 'dono: a lista traz secao, texto, papel e data',
  'escola|Usar a lista de passos na mesa|professor|true',
  $$select secao_id || '|' || texto || '|' || papel || '|' || (criado_em is not null)
      from public.listar_dicas(current_setting('t.bruno')::uuid) where id = current_setting('t.d_escola')::uuid$$);
select pg_temp.erro(39, 'estado desconhecido no filtro', 'Estado desconhecido',
  $$select * from public.listar_dicas(current_setting('t.bruno')::uuid, 'qualquer')$$);
select pg_temp.erro(40, 'decidir sem dizer sim ou não', 'Diga se aprova',
  $$select public.decidir_dica(current_setting('t.d_nucleo')::uuid, null)$$);
select pg_temp.erro(41, 'dica que não existe', 'Dica não encontrada',
  $$select public.decidir_dica(gen_random_uuid(), true)$$);
select pg_temp.valor(42, 'dono aprova a dica do núcleo', 'aprovada',
  $$select public.decidir_dica(current_setting('t.d_nucleo')::uuid, true)$$);
select pg_temp.valor(43, 'dono aprova a dica da escola', 'aprovada',
  $$select public.decidir_dica(current_setting('t.d_escola')::uuid, true)$$);
select pg_temp.valor(44, 'dono rejeita uma dica', 'rejeitada',
  $$select public.decidir_dica(current_setting('t.d_rej')::uuid, false)$$);

select pg_temp.como('00000000-0000-4000-a000-0000000000c4');
select pg_temp.valor(45, 'irmã autorizada lista as pendentes: 16', '16',
  $$select count(*)::text from public.listar_dicas(current_setting('t.bruno')::uuid, 'pendente')$$);
select pg_temp.valor(46, 'irmã autorizada aprova', 'aprovada',
  $$select public.decidir_dica(current_setting('t.d_esc2')::uuid, true)$$);

-- ---------- ver_perfil: só aprovadas e só de seções liberadas ----------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.valor(47, 'link nucleo+escola: 3 aprovadas, com seção, texto e papel de quem sugeriu',
  'nucleo:Avisar antes de mudar a rotina:professor | escola:Segunda aprovada 1:professor | escola:Usar a lista de passos na mesa:professor',
  $$select pg_temp.textos(current_setting('t.tok1'))$$);
select pg_temp.valor(48, 'link só da escola: não vê a aprovada do núcleo',
  'escola:Segunda aprovada 1:professor | escola:Usar a lista de passos na mesa:professor',
  $$select pg_temp.textos(current_setting('t.tok_esc'))$$);
select pg_temp.valor(49, 'link de outro papel só do núcleo (tok_lim): só a do núcleo, com o papel de quem sugeriu',
  'nucleo:Avisar antes de mudar a rotina:professor',
  $$select pg_temp.textos(current_setting('t.tok_lim'))$$);
select pg_temp.valor(50, 'rejeitada e pendente não aparecem em nenhum link', 'false',
  $$select (pg_temp.textos(current_setting('t.tok1')) like '%Rejeitar%'
         or pg_temp.textos(current_setting('t.tok1')) like '%Pendente%')::text$$);
select pg_temp.valor(51, 'link revogado continua sem nada', '{"ativo": false}',
  $$select public.ver_perfil(current_setting('t.tok_rev'))::text$$);
select pg_temp.valor(52, 'link do diagnóstico (desligado) devolve só nucleo, sem a seção diagnostico', 'nucleo',
  $$select string_agg(s ->> 'secao_id', ',') from jsonb_array_elements(public.ver_perfil(current_setting('t.tok_dia')) -> 'secoes') s$$);

-- O que o ver_perfil devolvia antes continua: chaves, avatar, respostas, visualização.
select pg_temp.valor(53, 'chaves do retorno: as de antes + dicas', 'ativo,avatar,dicas,nome_exibicao,papel,secoes',
  $$select string_agg(k, ',' order by k) from jsonb_object_keys(public.ver_perfil(current_setting('t.tok1'))) k$$);
select pg_temp.valor(54, 'avatar e nome seguem iguais', 'Bruno teste | iniciais',
  $$select (v ->> 'nome_exibicao') || ' | ' || (v -> 'avatar' ->> 'tipo') from public.ver_perfil(current_setting('t.tok1')) v$$);
select pg_temp.valor(55, 'seções: nucleo e escola, com revisado_em e respostas; a resposta do dono vem com origem eu',
  'escola,nucleo|origem eu',
  $$select (select string_agg(s ->> 'secao_id', ',' order by o) from jsonb_array_elements(v -> 'secoes') with ordinality x(s, o))
        || '|origem ' || (v -> 'secoes' -> 1 -> 'respostas' -> 0 ->> 'origem')
      from public.ver_perfil(current_setting('t.tok1')) v$$);
select pg_temp.valor(56, 'campos da resposta iguais aos de antes',
  'ajudante_relacao,aprovado_pela_pessoa,autor_relacao,criado_em,e_acrescimo,origem,pergunta_id,texto_outro,valores',
  $$select string_agg(k, ',' order by k)
      from (select jsonb_object_keys(public.ver_perfil(current_setting('t.tok1')) -> 'secoes' -> 1 -> 'respostas' -> 0) k) q$$);
select pg_temp.valor(57, 'cada dica traz só secao_id, texto, papel e criado_em', 'criado_em,papel,secao_id,texto',
  $$select string_agg(k, ',' order by k)
      from jsonb_object_keys(public.ver_perfil(current_setting('t.tok1')) -> 'dicas' -> 0) k$$);

-- Dono muda de ideia: aprovada -> rejeitada tira do perfil.
set local role authenticated;
select pg_temp.como('00000000-0000-4000-a000-0000000000c1');
select pg_temp.valor(58, 'dono rejeita uma dica que estava aprovada', 'rejeitada',
  $$select public.decidir_dica(current_setting('t.d_escola')::uuid, false)$$);
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.valor(59, 'ela sai de ver_perfil na hora', 'nucleo:Avisar antes de mudar a rotina:professor | escola:Segunda aprovada 1:professor',
  $$select pg_temp.textos(current_setting('t.tok1'))$$);

-- ---------- Visualização continua sendo registrada ----------
reset role;
select pg_temp.valor(60, 'ver_perfil registra visualização (tok1 foi visto mais de 5 vezes)', 'true',
  $$select (count(*) >= 5)::text from public.visualizacoes where acesso_id = current_setting('t.ac1')::uuid$$);

-- ---------- Catálogo ----------
select pg_temp.valor(61, 'funções: security definer, search_path vazio; anon só executa sugerir_dica e ver_perfil',
  'decidir_dica:true:search_path="":anon false:auth true · listar_dicas:true:search_path="":anon false:auth true · sugerir_dica:true:search_path="":anon true:auth true · ver_perfil:true:search_path="":anon true:auth true',
  $$select string_agg(p.proname || ':' || p.prosecdef || ':' || array_to_string(p.proconfig, ',')
                      || ':anon ' || has_function_privilege('anon', p.oid, 'execute')
                      || ':auth ' || has_function_privilege('authenticated', p.oid, 'execute'), ' · ' order by p.proname)
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname in ('sugerir_dica', 'listar_dicas', 'decidir_dica', 'ver_perfil')$$);
select pg_temp.valor(62, 'tabela dicas: RLS ligada; authenticated só select (sem insert/update/delete); anon nada',
  'rls true · auth sel true ins false upd false del false · anon sel false ins false',
  $$select 'rls ' || (select relrowsecurity from pg_class where oid = 'public.dicas'::regclass)
        || ' · auth sel ' || has_table_privilege('authenticated', 'public.dicas', 'select')
        || ' ins ' || has_table_privilege('authenticated', 'public.dicas', 'insert')
        || ' upd ' || has_table_privilege('authenticated', 'public.dicas', 'update')
        || ' del ' || has_table_privilege('authenticated', 'public.dicas', 'delete')
        || ' · anon sel ' || has_table_privilege('anon', 'public.dicas', 'select')
        || ' ins ' || has_table_privilege('anon', 'public.dicas', 'insert')$$);
select pg_temp.valor(63, 'a leitura direta de dicas exige pode_gerir', 'true',
  $$select (pg_get_expr(polqual, polrelid) like '%pode_gerir%')::text from pg_policy where polrelid = 'public.dicas'::regclass and polname = 'dicas_membro_le'$$);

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
  raise exception E'TESTES 0006: % de % OK (transação desfeita de propósito)\n%', certos, total, v;
end $f$;

rollback;
