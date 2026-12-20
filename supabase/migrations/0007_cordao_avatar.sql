-- 0007_cordao_avatar
-- Sprint S55a. Decisão D35: cordão no avatar (o dono põe ou tira; padrão é sem cordão).
--
-- 1. O avatar ganha a chave opcional "cordao", com um destes 8 valores: girassol, azul, roxo,
--    amarelo, vermelho, verde, laranja, rosa. Vale nos dois tipos (iniciais e figura).
--    Sem a chave = sem cordão. É assim que todo perfil que já existe está, então nenhum dado muda.
--    Recusados: "cordao": null, texto vazio, maiúscula, espaço, número, lista, objeto e qualquer
--    outro nome. Sem cordão se escreve de um jeito só (tirando a chave), para o front e o banco
--    não precisarem tratar dois "nenhum".
--    O resto da regra de 0005 fica igual: tipos, figuras, cores (a lista de cores NÃO ganha os
--    nomes de cordão) e nenhuma outra chave.
-- 2. Troca do check: drop e add dentro da mesma migração (uma transação), então não existe momento
--    sem regra. O add confere as linhas que já existem; a regra nova aceita tudo o que a antiga
--    aceitava, então nenhuma linha é recusada.
-- 3. Nada mais muda:
--    - ver_perfil(token) já devolve o avatar inteiro, então o cordão vai junto. É o que D35 pede:
--      escolher o cordão conta como marcar (regra 4) e aparece para quem a pessoa compartilhar.
--    - criar_demo copia o avatar inteiro do modelo (os modelos seguem sem cordão).
--    - Grant: authenticated continua com update só em avatar e nome_exibicao; anon, nada.

-- ============================================================
-- 1. Validação do avatar com o cordão
-- ============================================================

alter table public.perfis drop constraint perfis_avatar_valido;

-- coalesce(..., false): sem ele, uma chave que falta daria nulo e o check deixaria passar.
-- "avatar -> 'cordao' is null" quer dizer "sem a chave": um "cordao": null do JSON vira o jsonb
-- 'null', que não é nulo do SQL; ele cai na segunda parte (tipo string) e é recusado.
alter table public.perfis
  add constraint perfis_avatar_valido check (coalesce(
    jsonb_typeof(avatar) = 'object'
    and jsonb_typeof(avatar -> 'cor') = 'string'
    and avatar ->> 'cor' in ('azul', 'verde', 'rosa', 'roxo', 'laranja', 'grafite')
    and (
      avatar -> 'cordao' is null
      or (jsonb_typeof(avatar -> 'cordao') = 'string'
          and avatar ->> 'cordao' in ('girassol', 'azul', 'roxo', 'amarelo',
                                      'vermelho', 'verde', 'laranja', 'rosa'))
    )
    and (
      (avatar ->> 'tipo' = 'iniciais'
        and (avatar - array['tipo', 'cor', 'cordao']) = '{}'::jsonb)
      or
      (avatar ->> 'tipo' = 'figura'
        and jsonb_typeof(avatar -> 'figura') = 'string'
        and avatar ->> 'figura' in ('trem', 'futebol', 'musica', 'videogame', 'desenhar', 'tartaruga')
        and (avatar - array['tipo', 'cor', 'figura', 'cordao']) = '{}'::jsonb)
    ), false));

comment on column public.perfis.avatar is
  'Avatar sem foto (D23) com cordão opcional (D35). {"tipo":"iniciais","cor":C} ou '
  '{"tipo":"figura","figura":F,"cor":C}; os dois aceitam "cordao":K (sem a chave = sem cordão). '
  'C: azul, verde, rosa, roxo, laranja, grafite. F: trem, futebol, musica, videogame, desenhar, '
  'tartaruga. K: girassol, azul, roxo, amarelo, vermelho, verde, laranja, rosa. '
  'As iniciais o front calcula do nome. Validado por perfis_avatar_valido.';
