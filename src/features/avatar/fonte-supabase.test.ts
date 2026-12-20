import { describe, expect, it } from 'vitest';
import { clienteFalso, vazio, type Chamada, type Resposta } from '../../lib/cliente-falso';
import { SemPermissaoAvatar } from './dados';
import { criarFonteAvatarSupabase } from './fonte-supabase';

const PERFIL = '22222222-2222-4222-8222-222222222222';

describe('fonte Supabase do avatar', () => {
  it('carrega nome e avatar; avatar fora da forma vira o padrão', async () => {
    const { cliente } = clienteFalso((c: Chamada): Resposta =>
      c.tabela === 'perfis'
        ? {
            data: { id: PERFIL, nome_exibicao: 'Bruno (demonstração)', avatar: { tipo: 'x' } },
            error: null,
          }
        : vazio(),
    );
    const dados = await criarFonteAvatarSupabase(cliente).carregar(PERFIL);
    expect(dados).toEqual({
      id: PERFIL,
      nome: 'Bruno (demonstração)',
      avatar: { tipo: 'iniciais', cor: 'azul' },
      condicoes: [],
    });
  });

  it('lê o cordão do avatar e as condições de A09 (para a sugestão, D35)', async () => {
    const { cliente } = clienteFalso((c: Chamada): Resposta =>
      c.tabela === 'perfis'
        ? {
            data: {
              id: PERFIL,
              nome_exibicao: 'Bruno',
              avatar: { tipo: 'iniciais', cor: 'roxo', cordao: 'girassol' },
            },
            error: null,
          }
        : c.tabela === 'preferencias'
          ? { data: { condicoes: ['tdah', 'dislexia'] }, error: null }
          : vazio(),
    );
    const dados = await criarFonteAvatarSupabase(cliente).carregar(PERFIL);
    expect(dados?.avatar).toEqual({ tipo: 'iniciais', cor: 'roxo', cordao: 'girassol' });
    expect(dados?.condicoes).toEqual(['tdah', 'dislexia']);
  });

  it('sem conseguir ler as condições: a tela abre igual, só sem sugestão', async () => {
    const { cliente } = clienteFalso((c: Chamada): Resposta =>
      c.tabela === 'perfis'
        ? { data: { id: PERFIL, nome_exibicao: 'Bruno', avatar: null }, error: null }
        : { data: null, error: { message: 'rede caiu' } },
    );
    expect((await criarFonteAvatarSupabase(cliente).carregar(PERFIL))?.condicoes).toEqual([]);
  });

  it('salvar com cordão manda o cordão no JSON do avatar', async () => {
    const { cliente, chamadas } = clienteFalso(() => ({ data: [{ id: PERFIL }], error: null }));
    await criarFonteAvatarSupabase(cliente).salvar(PERFIL, {
      tipo: 'iniciais',
      cor: 'azul',
      cordao: 'azul',
    });
    expect(chamadas[0]).toMatchObject({
      tabela: 'perfis',
      operacao: 'update',
      dados: { avatar: { tipo: 'iniciais', cor: 'azul', cordao: 'azul' } },
    });
  });

  it('id que não é uuid ou perfil que não é seu: null, sem erro', async () => {
    const { cliente, chamadas } = clienteFalso(() => ({ data: null, error: null }));
    const fonte = criarFonteAvatarSupabase(cliente);
    expect(await fonte.carregar('nao-e-uuid')).toBeNull();
    expect(chamadas).toHaveLength(0);
    expect(await fonte.carregar(PERFIL)).toBeNull();
  });

  it('salvar faz UPDATE só do avatar, filtrado pelo id, e NUNCA upsert', async () => {
    const { cliente, chamadas } = clienteFalso(() => ({ data: [{ id: PERFIL }], error: null }));
    await criarFonteAvatarSupabase(cliente).salvar(PERFIL, {
      tipo: 'figura',
      figura: 'tartaruga',
      cor: 'verde',
    });
    expect(chamadas).toHaveLength(1);
    expect(chamadas[0]).toMatchObject({
      tabela: 'perfis',
      operacao: 'update',
      dados: { avatar: { tipo: 'figura', figura: 'tartaruga', cor: 'verde' } },
      filtros: [['id', PERFIL]],
    });
    expect(chamadas.some((c) => c.operacao === 'upsert')).toBe(false);
  });

  it('banco que recusa (42501) ou update que não alterou nenhuma linha: SemPermissaoAvatar', async () => {
    const recusa = clienteFalso(() => ({
      data: null,
      error: { message: 'permission denied for table perfis', code: '42501' },
    }));
    await expect(
      criarFonteAvatarSupabase(recusa.cliente).salvar(PERFIL, { tipo: 'iniciais', cor: 'rosa' }),
    ).rejects.toBeInstanceOf(SemPermissaoAvatar);

    const semLinha = clienteFalso(() => ({ data: [], error: null }));
    await expect(
      criarFonteAvatarSupabase(semLinha.cliente).salvar(PERFIL, { tipo: 'iniciais', cor: 'rosa' }),
    ).rejects.toBeInstanceOf(SemPermissaoAvatar);
  });

  it('outro erro do banco: erro comum, que a tela mostra como "não deu para salvar"', async () => {
    const { cliente } = clienteFalso(() => ({ data: null, error: { message: 'rede caiu' } }));
    const falha = criarFonteAvatarSupabase(cliente).salvar(PERFIL, {
      tipo: 'iniciais',
      cor: 'rosa',
    });
    await expect(falha).rejects.toThrow('rede caiu');
    await expect(falha).rejects.not.toBeInstanceOf(SemPermissaoAvatar);
  });
});
