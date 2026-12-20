-- 0006_dicas
-- Sprint S21a. "Dica que funcionou" (regra 10): o convidado sugere UMA linha sobre uma
-- estratégia; ela só entra no perfil depois que o dono (ou gestor autorizado) aprova.
-- Sem contagem de comportamento, sem metas, sem lembretes: a tabela guarda só texto,
-- seção, quem sugeriu (o acesso) e o estado.
--
-- A tabela public.dicas, o check de 1..140 caracteres, o status e a RLS já vieram da 0001.
-- Aqui entram:
--   * sugerir_dica(token, secao_id, texto)   convidado (anon), security definer
--   * listar_dicas(perfil_id, status)        dono/gestor que pode gerir o perfil
--   * decidir_dica(dica_id, aprovar)         dono/gestor que pode gerir o perfil
--   * ver_perfil passa a devolver "dicas" (só aprovadas, só de seções liberadas no acesso)
--   * a leitura direta de dicas passa de "qualquer membro" para "quem pode gerir" (regra 1):
--     família sem autorização da pessoa não vê nem decide dicas de perfil de adulto.
--
-- Erros que o front trata (errcode próprio; o código textual vai em "hint"):
--   DC001 link_inativo        link inválido, revogado, expirado ou de perfil sem autorização
--   DC002 secao_nao_liberada  a seção não está liberada nesse link
--   DC003 texto_invalido      texto vazio (depois de tirar espaços) ou com mais de 140 caracteres
--   DC004 limite_diario       já são 10 dicas nas últimas 24 horas neste link
--   42501                     (listar/decidir) sem conta, ou sem permissão sobre o perfil/dica

-- ============================================================
-- Leitura direta da tabela: só quem pode gerir o perfil (regra 1).
-- ============================================================

alter policy dicas_membro_le on public.dicas
  using (privado.pode_gerir(perfil_id));

-- ============================================================
-- sugerir_dica: porta do convidado. Nunca devolve dado do perfil.
-- ============================================================

create function public.sugerir_dica(token text, secao_id text, texto text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_token text := sugerir_dica.token;
  v_secao text := sugerir_dica.secao_id;
  -- Tira espaços, tabs e quebras de linha das pontas (btrim sozinho só tira espaço).
  v_texto text := regexp_replace(sugerir_dica.texto, '^\s+|\s+$', '', 'g');
  v_acesso public.acessos%rowtype;
  v_mostrar boolean;
  v_hoje integer;
begin
  if v_token is null or char_length(v_token) not between 20 and 200 then
    raise exception 'Este link não está mais ativo.' using errcode = 'DC001', hint = 'link_inativo';
  end if;

  -- Trava a linha do acesso: duas sugestões ao mesmo tempo não furam o limite.
  select a.* into v_acesso
    from public.acessos a
   where a.token_hash = encode(sha256(convert_to(v_token, 'UTF8')), 'hex')
     and a.revogado_em is null
     and (a.expira_em is null or a.expira_em > now())
     for update;
  if not found then
    raise exception 'Este link não está mais ativo.' using errcode = 'DC001', hint = 'link_inativo';
  end if;

  -- Perfil sem autorização da pessoa não se compartilha (regra 1): link inativo.
  if not exists (select 1 from public.perfis p
                  where p.id = v_acesso.perfil_id and p.modo <> 'familia_sem_autorizacao') then
    raise exception 'Este link não está mais ativo.' using errcode = 'DC001', hint = 'link_inativo';
  end if;

  -- Mesma regra do ver_perfil (regra 4): 'diagnostico' só vale se a pessoa escolheu mostrar.
  select coalesce((select pr.mostrar_condicao from public.preferencias pr
                    where pr.perfil_id = v_acesso.perfil_id), false)
    into v_mostrar;
  if v_secao is null
     or not (v_secao = any (v_acesso.secoes))
     or (v_secao = 'diagnostico' and not v_mostrar) then
    raise exception 'Esta seção não está liberada neste link.'
      using errcode = 'DC002', hint = 'secao_nao_liberada';
  end if;

  if v_texto is null or char_length(v_texto) < 1 or char_length(v_texto) > 140 then
    raise exception 'A dica precisa ter de 1 a 140 letras.'
      using errcode = 'DC003', hint = 'texto_invalido';
  end if;

  select count(*) into v_hoje
    from public.dicas d
   where d.acesso_id = v_acesso.id
     and d.criado_em > now() - interval '24 hours';
  if v_hoje >= 10 then
    raise exception 'Você já enviou 10 dicas hoje por este link. Tente de novo amanhã.'
      using errcode = 'DC004', hint = 'limite_diario';
  end if;

  insert into public.dicas (perfil_id, acesso_id, secao_id, texto, status)
  values (v_acesso.perfil_id, v_acesso.id, v_secao, v_texto, 'pendente');

  return jsonb_build_object('enviada', true, 'restantes_hoje', 9 - v_hoje);
end;
$$;
revoke all on function public.sugerir_dica(text, text, text) from public, anon, authenticated;
grant execute on function public.sugerir_dica(text, text, text) to anon, authenticated;

-- ============================================================
-- listar_dicas: pendentes (ou o estado pedido) para quem gere o perfil.
-- p_status nulo = todas. Papel e rótulo vêm do link que sugeriu.
-- ============================================================

create function public.listar_dicas(perfil_id uuid, p_status text default null)
returns table (
  id uuid,
  secao_id text,
  texto text,
  status text,
  papel text,
  criado_em timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'É preciso entrar na conta.' using errcode = '42501';
  end if;
  if not privado.pode_gerir(listar_dicas.perfil_id) then
    raise exception 'Perfil não encontrado.' using errcode = '42501';
  end if;
  if listar_dicas.p_status is not null
     and listar_dicas.p_status not in ('pendente', 'aprovada', 'rejeitada') then
    raise exception 'Estado desconhecido.' using errcode = '22023';
  end if;
  return query
    select d.id, d.secao_id, d.texto, d.status, a.papel, d.criado_em
      from public.dicas d
      left join public.acessos a on a.id = d.acesso_id
     where d.perfil_id = listar_dicas.perfil_id
       and (listar_dicas.p_status is null or d.status = listar_dicas.p_status)
     order by d.criado_em desc;
end;
$$;
revoke all on function public.listar_dicas(uuid, text) from public, anon, authenticated;
grant execute on function public.listar_dicas(uuid, text) to authenticated;

-- ============================================================
-- decidir_dica: aprova ou rejeita. Quem pode gerir pode mudar de ideia depois
-- (aprovada -> rejeitada tira do perfil). Devolve o novo estado.
-- ============================================================

create function public.decidir_dica(dica_id uuid, aprovar boolean)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_perfil uuid;
  v_status text;
begin
  if (select auth.uid()) is null then
    raise exception 'É preciso entrar na conta.' using errcode = '42501';
  end if;
  if decidir_dica.aprovar is null then
    raise exception 'Diga se aprova ou não.' using errcode = '22023';
  end if;
  select d.perfil_id into v_perfil from public.dicas d where d.id = decidir_dica.dica_id;
  -- Mesma mensagem para "não existe" e "não é seu": não revela dicas de outros.
  if v_perfil is null or not privado.pode_gerir(v_perfil) then
    raise exception 'Dica não encontrada.' using errcode = '42501';
  end if;

  v_status := case when decidir_dica.aprovar then 'aprovada' else 'rejeitada' end;
  update public.dicas d set status = v_status where d.id = decidir_dica.dica_id;
  return v_status;
end;
$$;
revoke all on function public.decidir_dica(uuid, boolean) from public, anon, authenticated;
grant execute on function public.decidir_dica(uuid, boolean) to authenticated;

-- ============================================================
-- ver_perfil: igual à versão da 0005 (nome, avatar, papel, seções, respostas,
-- registro de visualização) + "dicas": só aprovadas, só de seções liberadas neste acesso.
-- ============================================================

create or replace function public.ver_perfil(token text)
returns jsonb
language plpgsql
volatile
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
             ) order by u.o), '[]'::jsonb),
           'dicas', (
             select coalesce(jsonb_agg(jsonb_build_object(
                      'secao_id', d.secao_id,
                      'texto', d.texto,
                      'papel', da.papel,
                      'criado_em', d.criado_em
                    ) order by d.criado_em, d.id), '[]'::jsonb)
               from public.dicas d
               left join public.acessos da on da.id = d.acesso_id
              where d.perfil_id = v_acesso.perfil_id
                and d.status = 'aprovada'
                and d.secao_id = any (v_secoes)
           )
         )
    into v_resultado
    from unnest(v_secoes) with ordinality as u(s, o);

  return v_resultado;
end;
$$;
revoke all on function public.ver_perfil(text) from public, anon, authenticated;
grant execute on function public.ver_perfil(text) to anon, authenticated;
