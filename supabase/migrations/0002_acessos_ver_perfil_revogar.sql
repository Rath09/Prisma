-- 0002_acessos_ver_perfil_revogar
-- Sprint S09. Compartilhamento por seção (regra 5): criar_acesso, revogar_acesso,
-- listar_acessos e ver_perfil(token). Trava de compartilhar para perfil sem
-- autorização da pessoa (regra 1) e para a condição sem a escolha do dono (regra 4).
-- Correções do QA da S07: origem honesta do gestor (regra 3) e mostrar_condicao só
-- pelo dono (regra 4).
--
-- Seções que se compartilham (ids de src/data/questionario-perfil.json):
--   nucleo, escola, trabalho, lazer, saude, terapia, casa, crise, opcional_sensivel
--   e a seção virtual 'diagnostico' (as respostas de condição/diagnóstico:
--   A09_condicao e X01_diagnostico). 'automatico' e 'abertura' nunca se compartilham.
--   X01_diagnostico mora em opcional_sensivel, mas só sai pela seção 'diagnostico'.
-- Papéis de acesso: os de papeis_visualizacao do mesmo JSON.

-- ============================================================
-- Correção 1 (regra 3): gestor (papel <> dono) não grava origem 'eu'.
-- ============================================================

create function privado.eh_dono(p_perfil_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.membros m
    where m.perfil_id = p_perfil_id
      and m.user_id = (select auth.uid())
      and m.papel = 'dono'
  );
$$;
revoke all on function privado.eh_dono(uuid) from public, anon;
grant execute on function privado.eh_dono(uuid) to authenticated;

alter policy respostas_insere on public.respostas
  with check (
    autor_id = (select auth.uid())
    and privado.pode_escrever(perfil_id)
    and (origem <> 'eu' or privado.eh_dono(perfil_id))
  );

-- ============================================================
-- Correção 2 (regra 4): mostrar_condicao sai dos grants de insert e update;
-- só muda por definir_mostrar_condicao, e só o dono.
-- ============================================================

revoke insert on public.preferencias from authenticated;
grant insert (perfil_id, condicoes, prefs) on public.preferencias to authenticated;
revoke update (mostrar_condicao) on public.preferencias from authenticated;

create function public.definir_mostrar_condicao(perfil_id uuid, valor boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_perfil uuid := definir_mostrar_condicao.perfil_id;
  v_valor boolean := definir_mostrar_condicao.valor;
begin
  if (select auth.uid()) is null then
    raise exception 'É preciso entrar na conta.' using errcode = '42501';
  end if;
  if v_valor is null then
    raise exception 'Diga sim ou não.' using errcode = '22023';
  end if;
  if not privado.eh_dono(v_perfil) then
    raise exception 'Só a própria pessoa escolhe se a condição aparece no perfil.'
      using errcode = '42501';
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
-- Apoio: quem compartilha, e listas fixas.
-- ============================================================

-- pode_compartilhar: dono ou gestor autorizado (regra 1, §6).
create function privado.pode_compartilhar(p_perfil_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.membros m
    where m.perfil_id = p_perfil_id
      and m.user_id = (select auth.uid())
      and (m.papel = 'dono' or m.autorizado)
  );
$$;
revoke all on function privado.pode_compartilhar(uuid) from public, anon, authenticated;

-- Perguntas que só saem pela seção 'diagnostico' (regra 4).
create function privado.perguntas_condicao()
returns text[]
language sql
immutable
set search_path = ''
as $$ select array['A09_condicao', 'X01_diagnostico']::text[] $$;
revoke all on function privado.perguntas_condicao() from public, anon, authenticated;

-- Trava no próprio dado (vale para qualquer caminho de escrita, não só a RPC):
-- perfil sem autorização da pessoa não compartilha (regra 1);
-- 'diagnostico' só com mostrar_condicao = true (regra 4).
create function privado.acessos_valida()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.perfis p
             where p.id = new.perfil_id and p.modo = 'familia_sem_autorizacao') then
    raise exception 'Este perfil não foi autorizado pela pessoa e não pode ser compartilhado.'
      using errcode = '42501';
  end if;
  if 'diagnostico' = any (new.secoes)
     and not coalesce((select pr.mostrar_condicao from public.preferencias pr
                       where pr.perfil_id = new.perfil_id), false) then
    raise exception 'A condição só pode ser compartilhada se a pessoa escolheu mostrá-la no perfil.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function privado.acessos_valida() from public, anon, authenticated;

create trigger acessos_valida
  before insert or update of perfil_id, secoes on public.acessos
  for each row execute function privado.acessos_valida();

-- acessos e visualizacoes continuam sem grant e sem política para anon e
-- authenticated: só se leem e escrevem pelas RPCs abaixo (token_hash nunca sai).

-- ============================================================
-- criar_acesso: devolve o token em claro UMA vez; guarda só o sha256.
-- ============================================================

create function public.criar_acesso(
  perfil_id uuid,
  papel text,
  rotulo text,
  secoes text[],
  expira_em timestamptz
)
returns table (acesso_id uuid, token text)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_perfil uuid := criar_acesso.perfil_id;
  v_papel text := criar_acesso.papel;
  v_rotulo text := nullif(btrim(criar_acesso.rotulo), '');
  v_expira timestamptz := criar_acesso.expira_em;
  v_secoes text[];
  v_token text;
  v_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'É preciso entrar na conta para compartilhar.' using errcode = '42501';
  end if;
  -- Ordem: não-membro não descobre nada do perfil; membro fica sabendo da regra 1.
  if not privado.eh_membro(v_perfil) then
    raise exception 'Só a pessoa ou um familiar autorizado pode compartilhar este perfil.'
      using errcode = '42501';
  end if;
  if exists (select 1 from public.perfis p
             where p.id = v_perfil and p.modo = 'familia_sem_autorizacao') then
    raise exception 'Este perfil não foi autorizado pela pessoa e não pode ser compartilhado.'
      using errcode = '42501';
  end if;
  if not privado.pode_compartilhar(v_perfil) then
    raise exception 'Só a pessoa ou um familiar autorizado pode compartilhar este perfil.'
      using errcode = '42501';
  end if;

  if v_papel is null or v_papel not in
     ('professor', 'saude', 'terapeuta', 'trabalho', 'lazer', 'cuidador', 'familia') then
    raise exception 'Papel desconhecido: %.', coalesce(v_papel, '(vazio)') using errcode = '22023';
  end if;
  if v_rotulo is not null and char_length(v_rotulo) > 80 then
    raise exception 'O nome do link pode ter até 80 letras.' using errcode = '22023';
  end if;

  select array_agg(distinct s order by s) into v_secoes
    from unnest(criar_acesso.secoes) as s
   where nullif(btrim(s), '') is not null;
  if v_secoes is null then
    raise exception 'Escolha pelo menos uma seção para compartilhar.' using errcode = '22023';
  end if;
  if not (v_secoes <@ array['nucleo', 'escola', 'trabalho', 'lazer', 'saude', 'terapia', 'casa',
                             'crise', 'opcional_sensivel', 'diagnostico']::text[]) then
    raise exception 'Seção que não se compartilha.' using errcode = '22023';
  end if;

  if v_expira is null or v_expira <= now() then
    raise exception 'Escolha até quando o link vale (uma data no futuro).' using errcode = '22023';
  end if;

  -- 256 bits aleatórios, em base64url (43 caracteres).
  v_token := rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=');

  -- O trigger acessos_valida confere de novo a regra 1 e a regra 4 (diagnóstico).
  insert into public.acessos (perfil_id, papel, rotulo, token_hash, secoes, expira_em)
  values (v_perfil, v_papel, v_rotulo,
          encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), v_secoes, v_expira)
  returning id into v_id;

  acesso_id := v_id;
  token := v_token;
  return next;
end;
$$;
revoke all on function public.criar_acesso(uuid, text, text, text[], timestamptz) from public, anon, authenticated;
grant execute on function public.criar_acesso(uuid, text, text, text[], timestamptz) to authenticated;

-- ============================================================
-- revogar_acesso: dono ou gestor autorizado. Idempotente.
-- ============================================================

create function public.revogar_acesso(acesso_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_perfil uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'É preciso entrar na conta.' using errcode = '42501';
  end if;
  select a.perfil_id into v_perfil from public.acessos a where a.id = revogar_acesso.acesso_id;
  -- Mesma mensagem para "não existe" e "não é seu": não revela links de outros.
  if v_perfil is null or not privado.pode_compartilhar(v_perfil) then
    raise exception 'Link não encontrado.' using errcode = '42501';
  end if;
  update public.acessos a
     set revogado_em = now()
   where a.id = revogar_acesso.acesso_id and a.revogado_em is null;
end;
$$;
revoke all on function public.revogar_acesso(uuid) from public, anon, authenticated;
grant execute on function public.revogar_acesso(uuid) to authenticated;

-- ============================================================
-- listar_acessos: a lista da tela de compartilhar, para membros do perfil.
-- ============================================================

create function public.listar_acessos(perfil_id uuid)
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
  if not privado.eh_membro(listar_acessos.perfil_id) then
    raise exception 'Perfil não encontrado.' using errcode = '42501';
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
-- ver_perfil(token): a única porta do convidado (anon ou authenticated).
-- Link inválido, expirado, revogado ou de perfil sem autorização: {"ativo": false},
-- sem nenhum dado e sem dizer qual foi o motivo.
-- ============================================================

create function public.ver_perfil(token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_acesso public.acessos%rowtype;
  v_nome text;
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

  select p.nome_exibicao into v_nome
    from public.perfis p
   where p.id = v_acesso.perfil_id and p.modo <> 'familia_sem_autorizacao';
  if not found then
    return jsonb_build_object('ativo', false);
  end if;

  -- Regra 4 na leitura: se a pessoa desligou mostrar_condicao, 'diagnostico' some
  -- mesmo de links antigos.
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
revoke all on function public.ver_perfil(text) from public, anon, authenticated;
grant execute on function public.ver_perfil(text) to anon, authenticated;
