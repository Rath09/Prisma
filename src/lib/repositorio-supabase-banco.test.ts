import { describe, expect, it } from 'vitest';
import { clienteFalso, vazio, type Chamada, type Resposta } from './cliente-falso';
import { criarRepositorioLocal, PREFIXO_RASCUNHO, type Armazenamento } from './repositorio';
import { chavePerfilCriado, criarRepositorioSupabase } from './repositorio-supabase';

function memoria(): Armazenamento & { chaves: () => string[] } {
  const mapa = new Map<string, string>();
  return {
    getItem: (k) => mapa.get(k) ?? null,
    setItem: (k, v) => void mapa.set(k, v),
    removeItem: (k) => void mapa.delete(k),
    chaves: () => [...mapa.keys()],
  };
}

const secaoDe = () => 'nucleo';
const PERFIL = '11111111-1111-4111-8111-111111111111';

function repositorio(responder: (c: Chamada) => Resposta, armazenamento = memoria()) {
  const falso = clienteFalso(responder);
  const repo = criarRepositorioSupabase({
    cliente: falso.cliente,
    rascunhos: criarRepositorioLocal(armazenamento, PREFIXO_RASCUNHO),
    secaoDe,
    armazenamento,
  });
  return { ...falso, repo, armazenamento };
}

const ehPreferencias = (c: Chamada) => c.tabela === 'preferencias';

describe('gravarPreferencias: update e, sem linha, insert (nunca upsert)', () => {
  it('com a linha já criada, só altera', async () => {
    const { repo, chamadas } = repositorio((c) =>
      c.tabela === 'preferencias' && c.operacao === 'update'
        ? { data: [{ perfil_id: PERFIL }], error: null }
        : vazio(),
    );
    await repo.salvarPosicao(PERFIL, 'N03_comunico');

    const ops = chamadas.filter(ehPreferencias).map((c) => c.operacao);
    expect(ops).toEqual(['update']);
    const [alteracao] = chamadas.filter(ehPreferencias);
    expect(alteracao?.dados).toEqual({ prefs: { posicao: 'N03_comunico' } });
    expect(alteracao?.filtros).toContainEqual(['perfil_id', PERFIL]);
  });

  it('sem a linha, altera (nada muda) e então cria com o perfil_id', async () => {
    const { repo, chamadas } = repositorio((c) =>
      c.tabela === 'preferencias' && c.operacao === 'update' ? { data: [], error: null } : vazio(),
    );
    await repo.salvarPosicao(PERFIL, 'N03_comunico');

    const doBanco = chamadas.filter(ehPreferencias);
    expect(doBanco.map((c) => c.operacao)).toEqual(['update', 'insert']);
    expect(doBanco[1]?.dados).toEqual({ perfil_id: PERFIL, prefs: { posicao: 'N03_comunico' } });
  });

  it('nenhuma gravação de preferências usa upsert', async () => {
    const { repo, chamadas } = repositorio((c) =>
      c.tabela === 'preferencias' && c.operacao === 'update' ? { data: [], error: null } : vazio(),
    );
    await repo.salvarPosicao(PERFIL, 'N01');
    await repo.salvarPosicao(PERFIL, 'N02');
    expect(chamadas.some((c) => c.operacao === 'upsert')).toBe(false);
  });

  it('posição e camada 3 moram no mesmo JSON: gravar uma não apaga a outra (S20)', async () => {
    const { repo, chamadas } = repositorio((c) =>
      c.tabela === 'preferencias' && c.operacao === 'update'
        ? { data: [{ perfil_id: PERFIL }], error: null }
        : vazio(),
    );
    const estado = { sugestaoLeitura: 'recusada', leituraAutomatica: null } as const;
    await repo.salvarAdaptacao(PERFIL, estado);
    await repo.salvarPosicao(PERFIL, 'N04');

    const gravacoes = chamadas.filter(ehPreferencias);
    expect(gravacoes[0]?.dados).toEqual({ prefs: { adaptacao: estado } });
    expect(gravacoes[1]?.dados).toEqual({ prefs: { adaptacao: estado, posicao: 'N04' } });
    expect(gravacoes.some((c) => c.operacao === 'upsert')).toBe(false);
  });

  it('erro do banco rejeita a gravação (a tela mostra "não salvou")', async () => {
    const { repo } = repositorio((c) =>
      c.tabela === 'preferencias' && c.operacao === 'update'
        ? { data: null, error: { message: 'permission denied' } }
        : vazio(),
    );
    await expect(repo.salvarPosicao(PERFIL, 'N01')).rejects.toThrow('permission denied');
  });
});

describe('concluirAbertura lembra o perfil já criado (neste aparelho)', () => {
  it('recarregar depois de um erro não cria um segundo perfil', async () => {
    const armazenamento = memoria();
    let apagarFalha = true;
    const responder = (c: Chamada): Resposta => {
      if (c.tabela === 'rpc:criar_perfil') return { data: PERFIL, error: null };
      // Primeira tentativa: o passo seguinte ao criar_perfil falha.
      if (c.tabela === 'respostas' && c.operacao === 'delete' && apagarFalha) {
        return { data: null, error: { message: 'rede caiu' } };
      }
      return vazio();
    };

    const antes = repositorio(responder, armazenamento);
    const rascunho = await antes.repo.criar();
    await antes.repo.salvarResposta(rascunho, 'A03_nome', { valores: [], texto_outro: 'Bruno' });
    await expect(antes.repo.concluirAbertura(rascunho)).rejects.toThrow('rede caiu');
    expect(armazenamento.getItem(chavePerfilCriado(rascunho))).toBe(PERFIL);

    // "Recarrega a página": repositório novo (memória zerada), mesmo armazenamento do aparelho.
    apagarFalha = false;
    const depois = repositorio(responder, armazenamento);
    await expect(depois.repo.concluirAbertura(rascunho)).resolves.toBe(PERFIL);

    expect(antes.rpcs.filter((r) => r.nome === 'criar_perfil')).toHaveLength(1);
    expect(depois.rpcs.filter((r) => r.nome === 'criar_perfil')).toHaveLength(0);
    // Deu certo: some o rascunho e a lembrança.
    expect(armazenamento.chaves()).toEqual([]);
  });
});
