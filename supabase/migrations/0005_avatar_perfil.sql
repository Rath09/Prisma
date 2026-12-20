-- 0005_avatar_perfil
-- Sprint S36. Decisões D23 e D25: avatar do perfil, SEM foto (cor, iniciais ou figura).
--
-- 1. perfis.avatar jsonb, um valor só: o cliente troca tudo num update e o check garante a forma
--    inteira (figura só quando tipo = figura) numa regra; colunas soltas precisariam de 3 colunas
--    e uma regra cruzada. Formatos aceitos (nada de URL nem texto livre; as iniciais o front
--    calcula do nome):
--      {"tipo": "iniciais", "cor": <cor>}
--      {"tipo": "figura", "figura": <figura>, "cor": <cor>}
--    Padrão: {"tipo": "iniciais", "cor": "azul"}. Perfis que já existem recebem o padrão.
-- 2. Quem muda: grant de update só na coluna avatar, no padrão de nome_exibicao. A linha de
--    perfis já tem a política perfis_gerir_altera (privado.pode_gerir), a regra de quem altera
--    o próprio perfil; o avatar segue a mesma regra do nome.
-- 3. ver_perfil(token) devolve o avatar junto com o nome (não é dado sensível).
-- 4. criar_demo: a cópia herda o avatar do modelo. Theo: figura de trem; Bruno: iniciais.

-- ============================================================
-- 1. Coluna e validação
-- ============================================================

alter table public.perfis
  add column avatar jsonb not null default '{"tipo": "iniciais", "cor": "azul"}'::jsonb;

-- coalesce(..., false): sem ele, uma chave que falta daria nulo e o check deixaria passar.
alter table public.perfis
  add constraint perfis_avatar_valido check (coalesce(
    jsonb_typeof(avatar) = 'object'
    and jsonb_typeof(avatar -> 'cor') = 'string'
    and avatar ->> 'cor' in ('azul', 'verde', 'rosa', 'roxo', 'laranja', 'grafite')
    and (
      (avatar ->> 'tipo' = 'iniciais'
        and (avatar - array['tipo', 'cor']) = '{}'::jsonb)
      or
      (avatar ->> 'tipo' = 'figura'
        and jsonb_typeof(avatar -> 'figura') = 'string'
        and avatar ->> 'figura' in ('trem', 'futebol', 'musica', 'videogame', 'desenhar', 'tartaruga')
        and (avatar - array['tipo', 'cor', 'figura']) = '{}'::jsonb)
    ), false));

comment on column public.perfis.avatar is
  'Avatar sem foto (D23). {"tipo":"iniciais","cor":C} ou {"tipo":"figura","figura":F,"cor":C}. '
  'C: azul, verde, rosa, roxo, laranja, grafite. F: trem, futebol, musica, videogame, desenhar, '
  'tartaruga. As iniciais o front calcula do nome. Validado por perfis_avatar_valido.';

grant update (avatar) on public.perfis to authenticated;

-- ============================================================
-- 2. Avatar dos modelos da demonstração
-- ============================================================

update public.perfis p
   set avatar = case m.persona
                  when 'theo' then '{"tipo": "figura", "figura": "trem", "cor": "azul"}'::jsonb
                  when 'bruno' then '{"tipo": "iniciais", "cor": "roxo"}'::jsonb
                end
  from privado.demo_modelos m
 where m.perfil_id = p.id;

-- ============================================================
-- 3. criar_demo: a cópia herda o avatar do modelo
-- ============================================================

create or replace function public.criar_demo(persona text)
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
                             consentimento_responsavel_em, status, avatar)
  values (left(v_perfil.nome_exibicao, 64) || ' (demonstração)', v_perfil.faixa_etaria,
          v_perfil.modo, v_perfil.autorizacao_meio, v_perfil.consentimento_responsavel_em,
          v_perfil.status, v_perfil.avatar)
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
-- 4. ver_perfil(token): devolve o avatar junto com o nome
-- ============================================================

create or replace function public.ver_perfil(token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_acesso public.acessos%rowtype;
  v_nome text;
  v_avatar jsonb;
  v_mostrar boolean;
  v_secoes text[];
  v_cond text[] := privado.perguntas_condicao();
  v_resultado jsonb;
begin
  if ver_perfil.token is null or char_length(ver_perfil.token) not between 20 and 200 then
    return jsonb_build_object('ativo', false);
  end if;

  select a.* into v_acesso
    from public.acessos a
   where a.token_hash = encode(sha256(convert_to(ver_perfil.token, 'UTF8')), 'hex')
     and a.revogado_em is null
     and (a.expira_em is null or a.expira_em > now());
  if not found then
    return jsonb_build_object('ativo', false);
  end if;

  select p.nome_exibicao, p.avatar into v_nome, v_avatar
    from public.perfis p
   where p.id = v_acesso.perfil_id and p.modo <> 'familia_sem_autorizacao';
  if not found then
    return jsonb_build_object('ativo', false);
  end if;

  select coalesce((select pr.mostrar_condicao from public.preferencias pr
                    where pr.perfil_id = v_acesso.perfil_id), false)
    into v_mostrar;
  select coalesce(array_agg(s order by o), '{}') into v_secoes
    from unnest(v_acesso.secoes) with ordinality as u(s, o)
   where s <> 'diagnostico' or v_mostrar;

  insert into public.visualizacoes (acesso_id) values (v_acesso.id);

  select jsonb_build_object(
           'ativo', true,
           'nome_exibicao', v_nome,
           'avatar', v_avatar,
           'papel', v_acesso.papel,
           'secoes', coalesce(jsonb_agg(
             jsonb_build_object(
               'secao_id', u.s,
               'revisado_em', (select sr.revisado_em from public.secoes_revisao sr
                                where sr.perfil_id = v_acesso.perfil_id
                                  and sr.secao_id = case when u.s = 'diagnostico'
                                                         then 'opcional_sensivel' else u.s end),
               'respostas', (
                 select coalesce(jsonb_agg(jsonb_build_object(
                          'pergunta_id', r.pergunta_id,
                          'valores', r.valores,
                          'texto_outro', r.texto_outro,
                          'origem', r.origem,
                          'ajudante_relacao', r.ajudante_relacao,
                          'autor_relacao', m.relacao,
                          'e_acrescimo', r.e_acrescimo,
                          'aprovado_pela_pessoa', r.aprovado_pela_pessoa,
                          'criado_em', r.criado_em
                        ) order by r.pergunta_id, r.criado_em), '[]'::jsonb)
                   from public.respostas r
                   left join public.membros m
                     on m.perfil_id = r.perfil_id and m.user_id = r.autor_id
                  where r.perfil_id = v_acesso.perfil_id
                    and case when u.s = 'diagnostico'
                             then r.pergunta_id = any (v_cond)
                             else r.secao_id = u.s and r.pergunta_id <> all (v_cond) end
               )
             ) order by u.o), '[]'::jsonb)
         )
    into v_resultado
    from unnest(v_secoes) with ordinality as u(s, o);

  return v_resultado;
end;
$$;
