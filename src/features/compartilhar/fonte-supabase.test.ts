import { describe, expect, it } from 'vitest';
import { clienteFalso, type Chamada, type Resposta } from '../../lib/cliente-falso';
import { ErroSemPermissao } from './dados';
import { criarFonteCompartilharSupabase } from './fonte-supabase';

const PERFIL = '22222222-2222-4222-8222-222222222222';

describe('fonte Supabase dos acessos (só RPCs)', () => {
  it('criarAcesso chama criar_acesso com os 5 argumentos e devolve o token da linha', async () => {
    const { cliente, rpcs, chamadas } = clienteFalso((): Resposta => ({
      data: [{ acesso_id: 'acesso-1', token: 'token-longo-o-bastante-123456' }],
      error: null,
    }));
    const r = await criarFonteCompartilharSupabase(cliente).criarAcesso({
      perfilId: PERFIL,
      papel: 'trabalho',
      secoes: ['nucleo', 'trabalho'],
      expiraEm: '2026-12-07T12:00:00.000Z',
    });
    expect(r).toEqual({ acessoId: 'acesso-1', token: 'token-longo-o-bastante-123456' });
    expect(rpcs).toEqual([
      {
        nome: 'criar_acesso',
        args: {
          perfil_id: PERFIL,
          papel: 'trabalho',
          rotulo: null,
          secoes: ['nucleo', 'trabalho'],
          expira_em: '2026-12-07T12:00:00.000Z',
        },
      },
    ]);
    // nenhum select/insert direto na tabela de acessos
    expect(chamadas).toEqual([]);
  });

  it('revogarAcesso chama revogar_acesso', async () => {
    const { cliente, rpcs } = clienteFalso((): Resposta => ({ data: null, error: null }));
    await criarFonteCompartilharSupabase(cliente).revogarAcesso('acesso-1');
    expect(rpcs).toEqual([{ nome: 'revogar_acesso', args: { acesso_id: 'acesso-1' } }]);
  });

  it('listarAcessos converte as linhas (bigint vira número) e usa só a RPC', async () => {
    const { cliente, rpcs } = clienteFalso((c: Chamada): Resposta => ({
      data:
        c.tabela === 'rpc:listar_acessos'
          ? [
              {
                id: 'a1',
                papel: 'trabalho',
                rotulo: null,
                secoes: ['nucleo', 'trabalho'],
                criado_em: '2026-11-30T12:00:00Z',
                expira_em: '2026-12-07T12:00:00Z',
                revogado_em: null,
                ultimo_visto_em: '2026-12-01T09:00:00Z',
                vezes_visto: '3',
              },
            ]
          : null,
      error: null,
    }));
    const lista = await criarFonteCompartilharSupabase(cliente).listarAcessos(PERFIL);
    expect(rpcs).toEqual([{ nome: 'listar_acessos', args: { perfil_id: PERFIL } }]);
    expect(lista).toEqual([
      {
        id: 'a1',
        papel: 'trabalho',
        rotulo: null,
        secoes: ['nucleo', 'trabalho'],
        criadoEm: '2026-11-30T12:00:00Z',
        expiraEm: '2026-12-07T12:00:00Z',
        revogadoEm: null,
        ultimoVistoEm: '2026-12-01T09:00:00Z',
        vezesVisto: 3,
      },
    ]);
  });

  it('erro 42501 do banco vira ErroSemPermissao; outro erro continua erro comum', async () => {
    const semPermissao = clienteFalso((): Resposta => ({
      data: null,
      error: { message: 'Só a pessoa...', code: '42501' } as never,
    }));
    await expect(
      criarFonteCompartilharSupabase(semPermissao.cliente).listarAcessos(PERFIL),
    ).rejects.toBeInstanceOf(ErroSemPermissao);

    const rede = clienteFalso((): Resposta => ({
      data: null,
      error: { message: 'falha de rede' },
    }));
    const erro = await criarFonteCompartilharSupabase(rede.cliente)
      .listarAcessos(PERFIL)
      .catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(Error);
    expect(erro).not.toBeInstanceOf(ErroSemPermissao);
  });
});
