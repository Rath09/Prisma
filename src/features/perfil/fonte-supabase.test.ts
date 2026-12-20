import { describe, expect, it } from 'vitest';
import { montarPerfil } from '../../engine/perfil';
import { clienteFalso, vazio, type Chamada, type Resposta } from '../../lib/cliente-falso';
import { QUESTIONARIO } from '../questionario/dados';
import { criarFonteSupabase } from './fonte-supabase';

const PERFIL = '22222222-2222-4222-8222-222222222222';

function bancoDoTheo(modo = 'familia_autorizada', revisoes: unknown[] = []) {
  return (c: Chamada): Resposta => {
    if (c.tabela === 'perfis') return { data: { id: PERFIL, modo }, error: null };
    if (c.tabela === 'respostas') {
      return {
        data: [
          {
            pergunta_id: 'A03_nome',
            valores: [],
            texto_outro: 'Theo',
            origem: 'familia',
            ajudante_relacao: 'mae_pai',
            e_acrescimo: false,
            criado_em: '2026-11-30T10:00:00Z',
          },
          {
            pergunta_id: 'N03_comunico',
            valores: ['falando'],
            texto_outro: null,
            origem: 'eu_com_ajuda',
            ajudante_relacao: 'mae_pai',
            e_acrescimo: false,
            criado_em: '2026-11-30T10:01:00Z',
          },
          {
            pergunta_id: 'N03_comunico',
            valores: ['gestos'],
            texto_outro: null,
            origem: 'familia',
            ajudante_relacao: 'mae_pai',
            e_acrescimo: true,
            criado_em: '2026-11-30T10:02:00Z',
          },
        ],
        error: null,
      };
    }
    if (c.tabela === 'secoes_revisao' && c.operacao === 'select') {
      return { data: revisoes, error: null };
    }
    return vazio();
  };
}

describe('fonte Supabase do perfil do dono', () => {
  it('traz as respostas de todas as autorias, com a origem do banco, e o modo do perfil', async () => {
    const { cliente } = clienteFalso(bancoDoTheo('familia_sem_autorizacao'));
    const dados = await criarFonteSupabase(cliente).carregar(PERFIL);

    expect(dados?.modo).toBe('familia_sem_autorizacao');
    expect(dados?.aprovadoEm).toBeNull();
    const n03 = dados?.respostas.filter((r) => r.pergunta_id === 'N03_comunico');
    expect(n03?.map((r) => [r.origem, r.e_acrescimo])).toEqual([
      ['eu_com_ajuda', false],
      ['familia', true],
    ]);
    const perfil = montarPerfil(QUESTIONARIO, dados?.respostas ?? []);
    const item = perfil.secoes
      .flatMap((s) => s.itens)
      .find((i) => i.pergunta_id === 'N03_comunico');
    expect(item?.entradas.map((e) => e.selo)).toEqual([
      'Com apoio de mãe ou pai',
      'A família diz (mãe ou pai)',
    ]);
  });

  it('perfil que não existe ou id que não é uuid: devolve null, sem consultar o banco', async () => {
    const { cliente, chamadas } = clienteFalso((c) =>
      c.tabela === 'perfis' ? { data: null, error: null } : vazio(),
    );
    const fonte = criarFonteSupabase(cliente);
    expect(await fonte.carregar('nao-e-uuid')).toBeNull();
    expect(chamadas).toHaveLength(0);
    expect(await fonte.carregar(PERFIL)).toBeNull();
  });

  it('erro do banco rejeita (a tela mostra "tentar de novo")', async () => {
    const { cliente } = clienteFalso(() => ({ data: null, error: { message: 'falhou' } }));
    await expect(criarFonteSupabase(cliente).carregar(PERFIL)).rejects.toThrow('falhou');
  });

  it('lê a data de revisão de secoes_revisao: a mais recente vale para o perfil', async () => {
    const { cliente } = clienteFalso(
      bancoDoTheo('pessoa', [
        { secao_id: 'nucleo', revisado_em: '2026-11-30T12:00:00Z' },
        { secao_id: 'trabalho', revisado_em: '2026-12-01T09:00:00Z' },
        { secao_id: 'opcional_sensivel', revisado_em: '2026-11-29T08:00:00Z' },
      ]),
    );
    const dados = await criarFonteSupabase(cliente).carregar(PERFIL);
    expect(dados?.aprovadoEm).toBe('2026-12-01T09:00:00Z');
    expect(dados?.revisoes?.nucleo).toBe('2026-11-30T12:00:00Z');
    // A seção de condição da tela lê a data de `opcional_sensivel`.
    expect(dados?.revisoes?.condicao).toBe('2026-11-29T08:00:00Z');
  });

  it('"Está tudo certo": altera as seções que já têm linha e cria as que faltam (nunca upsert)', async () => {
    const { cliente, chamadas } = clienteFalso((c) => {
      if (c.tabela !== 'secoes_revisao') return vazio();
      if (c.operacao === 'select') return { data: [{ secao_id: 'nucleo' }], error: null };
      if (c.operacao === 'update') return { data: [{ secao_id: 'nucleo' }], error: null };
      return vazio();
    });
    const { aprovadoEm } = await criarFonteSupabase(cliente).aprovar(PERFIL, [
      'nucleo',
      'trabalho',
      'condicao',
    ]);

    expect(Number.isNaN(Date.parse(aprovadoEm))).toBe(false);
    const escritas = chamadas.filter((c) => c.operacao !== 'select');
    expect(escritas.map((c) => c.operacao)).toEqual(['update', 'insert']);
    expect(escritas[0]?.dados).toEqual({ revisado_em: aprovadoEm });
    expect(escritas[1]?.dados).toEqual([
      { perfil_id: PERFIL, secao_id: 'trabalho', revisado_em: aprovadoEm },
      { perfil_id: PERFIL, secao_id: 'opcional_sensivel', revisado_em: aprovadoEm },
    ]);
    expect(chamadas.some((c) => c.operacao === 'upsert')).toBe(false);
  });

  it('sem seções ou com o banco recusando a alteração, rejeita (nada de "revisado" falso)', async () => {
    const recusa = clienteFalso((c) => {
      if (c.operacao === 'select') return { data: [{ secao_id: 'nucleo' }], error: null };
      return { data: [], error: null }; // RLS barrou o update: nenhuma linha alterada
    });
    const fonte = criarFonteSupabase(recusa.cliente);
    await expect(fonte.aprovar(PERFIL, ['nucleo'])).rejects.toThrow();
    await expect(fonte.aprovar(PERFIL, [])).rejects.toThrow();
  });
});
