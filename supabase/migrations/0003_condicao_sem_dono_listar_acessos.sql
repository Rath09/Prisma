-- 0003_condicao_sem_dono_listar_acessos
-- Sprint S09b. Decisões D15, D16 e D17 (docs/decisoes.md).
--
-- 1. D16: definir_mostrar_condicao. Perfil COM dono: só o dono decide (como antes).
--    Perfil SEM dono (criança ou adolescente; adulto em familia_autorizada): o gestor
--    autorizado (membros.autorizado = true) também liga e desliga. Perfil
--    familia_sem_autorizacao continua sem mostrar nem compartilhar nada (o trigger
--    acessos_valida não muda).
-- 2. D17: listar_acessos só para o dono ou o gestor autorizado (privado.pode_compartilhar,
--    a mesma regra de criar_acesso e revogar_acesso). Antes valia para qualquer membro.
-- 3. D15: a pergunta X01_diagnostico saiu do questionário. Substitui a nota do
--    cabeçalho da 0002 (que não se edita, já aplicada): a seção virtual 'diagnostico'
--    é feita só de A09_condicao, e a escolha de mostrá-la vem de A10_mostrar_condicao
--    (gravada por definir_mostrar_condicao em preferencias.mostrar_condicao).
--    Não muda o comportamento: X01 não existe mais no JSON e o banco não tem nenhuma
--    resposta X01 (conferido em 30/11 antes de aplicar).
--
-- Assinaturas iguais às da 0002: create or replace mantém os grants, mas o padrão
-- (revoke de tudo, grant mínimo) se repete abaixo para ficar explícito.

-- ============================================================
-- 1. definir_mostrar_condicao (D16)
-- ============================================================

create or replace function public.definir_mostrar_condicao(perfil_id uuid, valor boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_perfil uuid := definir_mostrar_condicao.perfil_id;
  v_valor boolean := definir_mostrar_condicao.valor;
  v_modo text;
  v_tem_dono boolean;
begin
  if (select auth.uid()) is null then
    raise exception 'É preciso entrar na conta.' using errcode = '42501';
  end if;
  if v_valor is null then
    raise exception 'Diga sim ou não.' using errcode = '22023';
  end if;

  if not privado.eh_dono(v_perfil) then
    -- Não-membro recebe a mesma mensagem de "perfil com dono": não descobre nada.
    if not privado.eh_membro(v_perfil) then
      raise exception 'Só a própria pessoa escolhe se a condição aparece no perfil.'
        using errcode = '42501';
    end if;

    select p.modo,
           exists (select 1 from public.membros d
                    where d.perfil_id = p.id and d.papel = 'dono')
      into v_modo, v_tem_dono
      from public.perfis p
     where p.id = v_perfil;

    -- Com dono, só o dono decide (regra 1 e 4), mesmo que o gestor seja autorizado.
    if v_tem_dono then
      raise exception 'Só a própria pessoa escolhe se a condição aparece no perfil.'
        using errcode = '42501';
    end if;
    -- Sem autorização da pessoa: nada aparece para ninguém (regra 1).
    if v_modo = 'familia_sem_autorizacao' then
      raise exception 'Este perfil não foi autorizado pela pessoa: a condição não aparece para ninguém.'
        using errcode = '42501';
    end if;
    -- Sem dono: só o gestor autorizado (o responsável), com a pessoa participando (regra 2).
    if not privado.pode_compartilhar(v_perfil) then
      raise exception 'Só a pessoa ou um familiar autorizado escolhe se a condição aparece no perfil.'
        using errcode = '42501';
    end if;
  end if;

  insert into public.preferencias as p (perfil_id, mostrar_condicao)
  values (v_perfil, v_valor)
  on conflict on constraint preferencias_pkey
  do update set mostrar_condicao = excluded.mostrar_condicao;

  return v_valor;
end;
$$;
revoke all on function public.definir_mostrar_condicao(uuid, boolean) from public, anon, authenticated;
grant execute on function public.definir_mostrar_condicao(uuid, boolean) to authenticated;

-- ============================================================
-- 2. listar_acessos (D17)
-- ============================================================

create or replace function public.listar_acessos(perfil_id uuid)
returns table (
  id uuid,
  papel text,
  rotulo text,
  secoes text[],
  criado_em timestamptz,
  expira_em timestamptz,
  revogado_em timestamptz,
  ultimo_visto_em timestamptz,
  vezes_visto bigint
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
  -- Não-membro não descobre nem que o perfil existe.
  if not privado.eh_membro(listar_acessos.perfil_id) then
    raise exception 'Perfil não encontrado.' using errcode = '42501';
  end if;
  if not privado.pode_compartilhar(listar_acessos.perfil_id) then
    raise exception 'Só a pessoa ou um familiar autorizado vê os links deste perfil.'
      using errcode = '42501';
  end if;
  return query
    select a.id, a.papel, a.rotulo, a.secoes, a.criado_em, a.expira_em, a.revogado_em,
           max(v.visto_em), count(v.id)
      from public.acessos a
      left join public.visualizacoes v on v.acesso_id = a.id
     where a.perfil_id = listar_acessos.perfil_id
     group by a.id
     order by a.criado_em desc;
end;
$$;
revoke all on function public.listar_acessos(uuid) from public, anon, authenticated;
grant execute on function public.listar_acessos(uuid) to authenticated;

-- ============================================================
-- 3. perguntas_condicao (D15): só A09_condicao.
-- ============================================================

create or replace function privado.perguntas_condicao()
returns text[]
language sql
immutable
set search_path = ''
as $$ select array['A09_condicao']::text[] $$;
revoke all on function privado.perguntas_condicao() from public, anon, authenticated;

comment on function privado.perguntas_condicao() is
  'Perguntas que só saem pela seção virtual diagnostico (regra 4): A09_condicao. '
  'Mostrar ou não vem de A10_mostrar_condicao, gravada em preferencias.mostrar_condicao. '
  'X01_diagnostico saiu do questionário na D15.';
