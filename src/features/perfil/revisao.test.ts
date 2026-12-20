import { describe, expect, it } from 'vitest';
import type { EntradaPerfil, SecaoPerfil } from '../../engine/perfil';
import { secoesComRespostaNova } from './revisao';

function entrada(criado_em: string): EntradaPerfil {
  return {
    origem: 'eu',
    relacao: null,
    relacao_rotulo: null,
    selo: '',
    nome_grupo: 'Resposta de Bruno',
    valores: ['x'],
    rotulos: ['X'],
    texto_outro: null,
    nao_sei: false,
    e_acrescimo: false,
    criado_em,
  };
}

function secao(id: string, ...datas: string[]): SecaoPerfil {
  return {
    id,
    titulo: id,
    itens: datas.map((d, i) => ({
      pergunta_id: `${id}${i}`,
      titulo: `Item ${i}`,
      sensivel: false,
      visibilidade_padrao: [],
      entradas: [entrada(d)],
    })),
  };
}

const GERAL = '2026-11-20T12:00:00Z';

describe('secoesComRespostaNova', () => {
  it('seção com resposta depois da revisão da própria seção reabre', () => {
    const secoes = [
      secao('escola', '2026-11-10T10:00:00Z', '2026-11-21T10:00:00Z'),
      secao('lazer', '2026-11-10T10:00:00Z'),
    ];
    expect(secoesComRespostaNova(secoes, { escola: GERAL, lazer: GERAL }, GERAL)).toEqual([
      'escola',
    ]);
  });

  it('seção sem data própria usa a revisão geral', () => {
    const secoes = [
      secao('escola', '2026-11-21T10:00:00Z'),
      secao('lazer', '2026-11-19T10:00:00Z'),
    ];
    expect(secoesComRespostaNova(secoes, {}, GERAL)).toEqual(['escola']);
    expect(secoesComRespostaNova(secoes, undefined, GERAL)).toEqual(['escola']);
  });

  it('a data da própria seção vale mais que a geral', () => {
    const secoes = [secao('escola', '2026-11-15T10:00:00Z')];
    // geral é depois da resposta, mas a seção foi revisada antes dela
    expect(secoesComRespostaNova(secoes, { escola: '2026-11-12T10:00:00Z' }, GERAL)).toEqual([
      'escola',
    ]);
  });

  it('perfil nunca revisado não reabre nada', () => {
    expect(secoesComRespostaNova([secao('escola', '2026-11-21T10:00:00Z')], {}, null)).toEqual([]);
  });

  it('resposta na mesma hora da revisão não conta como nova', () => {
    expect(secoesComRespostaNova([secao('escola', GERAL)], { escola: GERAL }, GERAL)).toEqual([]);
  });

  it('tolera 2 minutos de diferença entre o relógio do banco e o do aparelho', () => {
    const umMinutoDepois = secao('escola', '2026-11-20T12:01:00Z');
    const tresMinutosDepois = secao('escola', '2026-11-20T12:03:00Z');
    expect(secoesComRespostaNova([umMinutoDepois], { escola: GERAL }, GERAL)).toEqual([]);
    expect(secoesComRespostaNova([tresMinutosDepois], { escola: GERAL }, GERAL)).toEqual([
      'escola',
    ]);
  });

  it('data ilegível é ignorada, sem quebrar', () => {
    const secoes = [secao('escola', 'não é data'), secao('lazer', '2026-11-21T10:00:00Z')];
    expect(secoesComRespostaNova(secoes, { escola: 'ruim' }, GERAL)).toEqual(['lazer']);
    expect(secoesComRespostaNova([secao('escola', '2026-11-21T10:00:00Z')], {}, 'ruim')).toEqual(
      [],
    );
  });
});
