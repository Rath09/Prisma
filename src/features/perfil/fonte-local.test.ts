import { describe, expect, it } from 'vitest';
import { montarPerfil } from '../../engine/perfil';
import type { Respostas } from '../../engine/tipos';
import { criarRepositorioLocal } from '../../lib/repositorio';
import { QUESTIONARIO } from '../questionario/dados';
import { criarFonteLocal, origemDeA01, respostasParaSalvas } from './fonte-local';

function memoria() {
  const mapa = new Map<string, string>();
  return {
    getItem: (k: string) => mapa.get(k) ?? null,
    setItem: (k: string, v: string) => void mapa.set(k, v),
    removeItem: (k: string) => void mapa.delete(k),
  };
}

const THEO_LOCAL: Respostas = {
  A01_quem_responde: { valores: ['eu_com_ajuda'] },
  A02_relacao_ajudante: { valores: ['mae_pai'] },
  A03_nome: { valores: [], texto_outro: 'Theo' },
  A04_faixa: { valores: ['crianca'] },
  N03_comunico: { valores: ['falando'] },
};

describe('fonte local do perfil (até a S10 trocar pelo Supabase)', () => {
  it('a autoria vem de A01: "Eu, com ajuda" vira origem eu_com_ajuda com a relação de A02', () => {
    expect(origemDeA01(THEO_LOCAL)).toBe('eu_com_ajuda');
    const salvas = respostasParaSalvas(THEO_LOCAL, '2026-11-30T12:00:00Z');
    const n03 = salvas.find((r) => r.pergunta_id === 'N03_comunico');
    expect(n03).toMatchObject({ origem: 'eu_com_ajuda', ajudante_relacao: 'mae_pai' });
    const perfil = montarPerfil(QUESTIONARIO, salvas);
    const item = perfil.secoes
      .flatMap((s) => s.itens)
      .find((i) => i.pergunta_id === 'N03_comunico');
    expect(item?.entradas[0]?.selo).toBe('Com apoio de mãe ou pai');
  });

  it('sem A01 ou com "Só eu", a origem é eu e não há relação', () => {
    expect(origemDeA01({})).toBe('eu');
    const salvas = respostasParaSalvas({ N03_comunico: { valores: ['falando'] } }, 'x');
    expect(salvas[0]).toMatchObject({ origem: 'eu', ajudante_relacao: null });
  });

  it('carregar devolve null para perfil que não existe', async () => {
    const fonte = criarFonteLocal(criarRepositorioLocal(memoria()), memoria());
    expect(await fonte.carregar('nao-existe')).toBeNull();
  });

  it('aprovar grava a data e o perfil volta aprovado ao carregar de novo', async () => {
    const armazenamento = memoria();
    const repo = criarRepositorioLocal(armazenamento);
    const id = await repo.criar();
    await repo.salvarResposta(id, 'N03_comunico', { valores: ['falando'] });
    const fonte = criarFonteLocal(repo, armazenamento);

    expect((await fonte.carregar(id))?.aprovadoEm).toBeNull();
    const { aprovadoEm } = await fonte.aprovar(id);
    expect((await fonte.carregar(id))?.aprovadoEm).toBe(aprovadoEm);
    // outra fonte sobre o mesmo armazenamento (ex.: recarregou a página) também enxerga
    expect((await criarFonteLocal(repo, armazenamento).carregar(id))?.aprovadoEm).toBe(aprovadoEm);
  });

  it('sem armazenamento, aprovar vale na memória e não quebra', async () => {
    const repo = criarRepositorioLocal(memoria());
    const id = await repo.criar();
    const fonte = criarFonteLocal(repo, null);
    const { aprovadoEm } = await fonte.aprovar(id);
    expect((await fonte.carregar(id))?.aprovadoEm).toBe(aprovadoEm);
  });
});
