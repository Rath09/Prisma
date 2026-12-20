-- 0008_demo_theo_crise
-- Sprint S61. O botão "Em caso de crise" só aparece quando o perfil tem respostas K01–K04 e a
-- seção crise está ligada (A08_contextos_cuidado inclui 'crise'; ver src/features/crise/secao-crise.ts
-- e "ligada_por" no questionário). O modelo do Theo (D22) não tinha nada disso, então "Ver
-- demonstração" → Theo nunca mostrava o botão.
--
-- O que muda (só no perfil-modelo do Theo; Bruno fica igual, criar_demo fica igual):
-- 1. A08_contextos_cuidado do Theo passa de ["saude"] para ["saude", "crise"] (§7: "Contextos:
--    escola, esporte/lazer, saúde, crise").
-- 2. Respostas de crise, dados fictícios do docs/pesquisa/questionario-perfil.md §7 (regra 11),
--    só com valores que existem nas opções do JSON:
--    - dele, "Eu digo, com apoio de mãe" (eu_com_ajuda, mae_pai), 20/11 10h00:
--      K01 falar pouco, dar espaço, oferecer o fone · K02 só se eu deixar · K03 às vezes ·
--      K04 descanso e água;
--    - da mãe, acréscimo em K02 (familia, linha nova; nunca apaga a dele, regra 3), 20/11 10h30:
--      "abraço apertado, só depois que parar de gritar".
-- 3. "Revisado por Theo com a mãe em 20/11" também na seção crise (secoes_revisao).
--
-- criar_demo copia todas as respostas e revisões do modelo, então só as cópias NOVAS ganham a
-- seção. Cópias já feitas (de testadores) não são mexidas: são dados de quem já abriu a demo.
-- Regra 7: o aviso fixo "não use contenção física, ameaças ou castigo" é da tela, não do dado.

do $crise$
declare
  v_theo uuid;
  t1 constant timestamptz := '2026-11-20T10:00:00-03:00';  -- Theo e a mãe respondem juntos
  t2 constant timestamptz := '2026-11-20T10:30:00-03:00';  -- a mãe acrescenta
  v_a08 int;
begin
  select m.perfil_id into v_theo from privado.demo_modelos m where m.persona = 'theo';
  if v_theo is null then
    raise exception '0008: modelo do Theo não encontrado em privado.demo_modelos';
  end if;

  -- 1. Liga a seção crise (mantém 'saude'; não duplica se já tiver).
  update public.respostas r
     set valores = r.valores || '["crise"]'::jsonb
   where r.perfil_id = v_theo
     and r.pergunta_id = 'A08_contextos_cuidado'
     and not r.e_acrescimo
     and not r.valores ? 'crise';
  select count(*) into v_a08
    from public.respostas r
   where r.perfil_id = v_theo and r.pergunta_id = 'A08_contextos_cuidado'
     and not r.e_acrescimo and r.valores ? 'crise';
  if v_a08 <> 1 then
    raise exception '0008: esperava 1 resposta A08 do Theo com crise, achei %', v_a08;
  end if;

  -- 2. Respostas de crise (só entram se o modelo ainda não tiver nenhuma K0x).
  if exists (select 1 from public.respostas r
              where r.perfil_id = v_theo and r.secao_id = 'crise') then
    raise exception '0008: o modelo do Theo já tem respostas de crise';
  end if;

  insert into public.respostas (perfil_id, pergunta_id, secao_id, valores, texto_outro, origem,
                                autor_id, ajudante_relacao, e_acrescimo, criado_em)
  select v_theo, x.pergunta_id, 'crise', x.valores::jsonb, x.texto_outro, x.origem,
         null, 'mae_pai', x.e_acrescimo, x.criado_em
    from (values
      ('K01_durante', '["falar_pouco", "espaco", "objeto"]', null::text, 'eu_com_ajuda', false, t1),
      ('K02_toque',   '["se_deixar"]', null, 'eu_com_ajuda', false, t1),
      ('K03_falar',   '["as_vezes"]', null, 'eu_com_ajuda', false, t1),
      ('K04_depois',  '["descanso", "agua"]', null, 'eu_com_ajuda', false, t1),
      -- Acréscimo da mãe (linha nova, lado a lado com a dele).
      ('K02_toque',   '[]', 'abraço apertado, só depois que parar de gritar', 'familia', true, t2)
    ) as x (pergunta_id, valores, texto_outro, origem, e_acrescimo, criado_em);

  -- 3. Revisão da seção crise, igual às outras do modelo.
  insert into public.secoes_revisao (perfil_id, secao_id, revisado_em)
  values (v_theo, 'crise', '2026-11-20T11:00:00-03:00')
  on conflict (perfil_id, secao_id) do nothing;
end;
$crise$;
