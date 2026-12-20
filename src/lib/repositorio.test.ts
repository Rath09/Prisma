import { describe, expect, it } from 'vitest';
import { criarRepositorioLocal, type Armazenamento } from './repositorio';

/** Faz o papel do localStorage: sobrevive a "recarregar a página" (um repositório novo por cima). */
function armazenamentoFalso(): Armazenamento & { mapa: Map<string, string> } {
  const mapa = new Map<string, string>();
  return {
    mapa,
    getItem: (k) => mapa.get(k) ?? null,
    setItem: (k, v) => void mapa.set(k, v),
    removeItem: (k) => void mapa.delete(k),
  };
}

describe('repositório localStorage', () => {
  it('cria um perfil vazio', async () => {
    const repo = criarRepositorioLocal(armazenamentoFalso());
    const id = await repo.criar();
    expect(await repo.carregar(id)).toMatchObject({ id, respostas: {}, perguntaAtual: null });
  });

  it('recarregar a página volta na mesma pergunta, com as respostas', async () => {
    const armazenamento = armazenamentoFalso();
    const antes = criarRepositorioLocal(armazenamento);
    const id = await antes.criar();
    await antes.salvarResposta(id, 'A01_quem_responde', { valores: ['eu'] });
    await antes.salvarResposta(id, 'A03_nome', { valores: [], texto_outro: 'Bruno' });
    await antes.salvarPosicao(id, 'A04_faixa');

    // "Recarregou": outro objeto, mesmo armazenamento.
    const depois = criarRepositorioLocal(armazenamento);
    const r = await depois.carregar(id);
    expect(r?.perguntaAtual).toBe('A04_faixa');
    expect(r?.respostas).toEqual({
      A01_quem_responde: { valores: ['eu'] },
      A03_nome: { valores: [], texto_outro: 'Bruno' },
    });
    expect(r?.atualizadoEm).not.toBe('');
  });

  it('resposta undefined apaga só aquela pergunta', async () => {
    const repo = criarRepositorioLocal(armazenamentoFalso());
    const id = await repo.criar();
    await repo.salvarResposta(id, 'A01_quem_responde', { valores: ['eu'] });
    await repo.salvarResposta(id, 'A04_faixa', { valores: ['adulto'] });
    await repo.salvarResposta(id, 'A01_quem_responde', undefined);
    expect((await repo.carregar(id))?.respostas).toEqual({ A04_faixa: { valores: ['adulto'] } });
  });

  it('perfil desconhecido ou apagado dá null; gravar nele dá erro', async () => {
    const repo = criarRepositorioLocal(armazenamentoFalso());
    expect(await repo.carregar('nao-existe')).toBeNull();
    const id = await repo.criar();
    await repo.apagar(id);
    expect(await repo.carregar(id)).toBeNull();
    await expect(repo.salvarPosicao(id, 'A01_quem_responde')).rejects.toThrow();
  });

  it('item corrompido não derruba a tela: vira null', async () => {
    const armazenamento = armazenamentoFalso();
    armazenamento.setItem('sou-assim:perfil:x', '{quebrado');
    expect(await criarRepositorioLocal(armazenamento).carregar('x')).toBeNull();
  });
});
