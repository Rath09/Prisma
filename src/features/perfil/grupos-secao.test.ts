// Agrupamento das respostas por origem numa seção (S38a, D26). Dados só fictícios.
import { describe, expect, it } from 'vitest';
import { RESPOSTAS_BRUNO, RESPOSTAS_THEO } from '../../engine/fixtures';
import { montarPerfil, type EntradaPerfil, type SecaoPerfil } from '../../engine/perfil';
import { QUESTIONARIO } from '../questionario/dados';
import { textoParaOuvir } from './formatar';
import { LIMITE_TEXTO_LIVRE_EM_BOLINHA, agruparSecao, seloBaseDaSecao } from './grupos-secao';

function entrada(parcial: Partial<EntradaPerfil>): EntradaPerfil {
  return {
    origem: 'eu',
    relacao: null,
    relacao_rotulo: null,
    selo: '',
    nome_grupo: 'Resposta de Bruno',
    valores: ['a'],
    rotulos: ['A'],
    texto_outro: null,
    nao_sei: false,
    e_acrescimo: false,
    criado_em: '2026-11-20T10:00:00-03:00',
    ...parcial,
  };
}

function secao(...entradasPorItem: EntradaPerfil[][]): SecaoPerfil {
  return {
    id: 'trabalho',
    titulo: 'Trabalho',
    itens: entradasPorItem.map((entradas, i) => ({
      pergunta_id: `T0${i}`,
      titulo: `Item ${i}`,
      sensivel: false,
      visibilidade_padrao: [],
      entradas,
    })),
  };
}

const FAMILIA = {
  origem: 'familia' as const,
  relacao: 'mae_pai',
  selo: 'A família diz (mãe ou pai)',
  nome_grupo: 'A família diz (mãe ou pai)',
  e_acrescimo: true,
};

describe('seloBaseDaSecao', () => {
  it('origem única, a pessoa sozinha: o selo da seção é vazio (nada a mostrar)', () => {
    expect(seloBaseDaSecao(secao([entrada({})], [entrada({})]))).toEqual({
      origem: 'eu',
      selo: '',
    });
  });

  it('pessoa + família: a pessoa sozinha não mostra selo; a família continua marcada à parte', () => {
    const s = secao([entrada({}), entrada(FAMILIA)], [entrada({})]);
    expect(seloBaseDaSecao(s)?.selo).toBe('');
    const { itens } = agruparSecao(s);
    expect(itens[0]?.grupos.map((g) => [g.selo, g.mostrarSelo])).toEqual([
      ['', false],
      ['A família diz (mãe ou pai)', true],
    ]);
    expect(itens[1]?.grupos.map((g) => g.mostrarSelo)).toEqual([false]);
  });

  it('só a família respondeu: o selo dela vai no topo, uma vez', () => {
    const s = secao([entrada({ ...FAMILIA, e_acrescimo: false })]);
    expect(seloBaseDaSecao(s)).toEqual({ origem: 'familia', selo: 'A família diz (mãe ou pai)' });
  });

  it('a pessoa sozinha e a pessoa com apoio na mesma seção: só o apoio mostra selo', () => {
    const apoio = {
      origem: 'eu_com_ajuda' as const,
      selo: 'Com apoio de mãe ou pai',
      nome_grupo: 'Resposta de Theo. Com apoio de mãe ou pai',
    };
    const s = secao([entrada({})], [entrada(apoio)]);
    expect(seloBaseDaSecao(s)).toBeNull();
    const grupos = agruparSecao(s).itens.flatMap((i) => i.grupos);
    expect(grupos.map((g) => [g.selo, g.mostrarSelo])).toEqual([
      ['', false],
      ['Com apoio de mãe ou pai', true],
    ]);
  });

  it('o grupo da pessoa mantém o nome acessível, mesmo sem selo visível', () => {
    const grupos = agruparSecao(secao([entrada({}), entrada(FAMILIA)])).itens.flatMap(
      (i) => i.grupos,
    );
    expect(grupos.map((g) => g.nomeGrupo)).toEqual([
      'Resposta de Bruno',
      'A família diz (mãe ou pai)',
    ]);
  });

  it('seção sem resposta não tem selo', () => {
    expect(seloBaseDaSecao({ id: 'x', titulo: 'X', itens: [] })).toBeNull();
  });
});

describe('texto livre', () => {
  it('curto vira bolinha; longo vira parágrafo, e as opções continuam bolinhas', () => {
    const curto = entrada({ rotulos: ['A', 'Outro: "pouco"'], texto_outro: 'pouco' });
    const textoLongo = 'x'.repeat(LIMITE_TEXTO_LIVRE_EM_BOLINHA + 1);
    const longo = entrada({
      rotulos: ['A', `Outro: "${textoLongo}"`],
      texto_outro: textoLongo,
    });
    const [g1, g2] = agruparSecao(secao([curto], [longo])).itens.map((i) => i.grupos[0]);
    // só o texto da pessoa: sem o prefixo `Outro:` e sem aspas
    expect(g1?.bolinhas).toEqual(['A', 'pouco']);
    expect(g1?.paragrafo).toBeNull();
    expect(g2?.bolinhas).toEqual(['A']);
    expect(g2?.paragrafo).toBe(textoLongo);
  });
});

describe('perfis fictícios', () => {
  it('Bruno: nenhuma seção tem selo visível, nem no topo nem em grupo', () => {
    const { secoes } = montarPerfil(QUESTIONARIO, RESPOSTAS_BRUNO);
    for (const s of secoes) {
      const g = agruparSecao(s);
      expect(g.seloBase?.selo).toBe('');
      expect(g.itens.flatMap((i) => i.grupos).some((x) => x.mostrarSelo)).toBe(false);
    }
  });

  it('Theo: a resposta da mãe nunca perde o selo e a dele nunca some (regra 3)', () => {
    const { secoes } = montarPerfil(QUESTIONARIO, RESPOSTAS_THEO);
    const grupos = secoes.flatMap((s) => agruparSecao(s).itens.flatMap((i) => i.grupos));
    const damae = grupos.filter((g) => g.origem === 'familia');
    expect(damae.length).toBeGreaterThan(0);
    expect(damae.every((g) => g.mostrarSelo && g.selo.startsWith('A família diz'))).toBe(true);
    // cada item com resposta da família guarda também a da pessoa, antes dela
    const n02 = secoes
      .flatMap((s) => agruparSecao(s).itens)
      .find((i) => i.pergunta_id === 'N02_admiram');
    expect(n02?.grupos.map((g) => g.origem)).toEqual(['eu_com_ajuda', 'familia']);
  });
});

describe('textoParaOuvir', () => {
  it('lê o texto livre sem o prefixo "Outro" nem aspas', () => {
    const s = secao([entrada({ rotulos: ['A', 'Outro: "trens"'], texto_outro: 'trens' })]);
    expect(textoParaOuvir(s)).toBe('Trabalho. Item 0. A, trens.');
  });

  it('a pessoa sozinha não ganha selo; só o de outra origem é dito', () => {
    const s = secao([entrada({ rotulos: ['A'] }), entrada({ ...FAMILIA, rotulos: ['B'] })]);
    expect(textoParaOuvir(s)).toBe('Trabalho. Item 0. A. A família diz (mãe ou pai): B.');
  });
});
