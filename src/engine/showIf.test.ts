import { describe, expect, it } from 'vitest';
import questionarioBruto from '../data/questionario-perfil.json';
import { carregarQuestionario } from './carregar';
import { avaliarCondicao, avaliarShowIf, temRespostaDeVerdade, valoresEfetivos } from './showIf';
import type { Condicao, Respostas, ShowIf } from './tipos';

const respostas: Respostas = {
  unica: { valores: ['a'] },
  multipla: { valores: ['a', 'b'] },
  vazia: { valores: [], nao_sei: true },
  pulada: { valores: [], pulou: true },
  com_outro: { valores: ['a'], texto_outro: 'algo meu' },
  so_outro: { valores: [], texto_outro: '  texto  ' },
  outro_em_branco: { valores: ['a'], texto_outro: '   ' },
};

const c = (campo: string, op: Condicao['op'], valor?: Condicao['valor']): Condicao => ({
  campo,
  op,
  valor,
});

describe('valoresEfetivos', () => {
  it('sem resposta é lista vazia', () => {
    expect(valoresEfetivos(undefined)).toEqual([]);
  });
  it('acrescenta _outro, _nao_sei e _pulou conforme a resposta', () => {
    expect(valoresEfetivos(respostas['com_outro'])).toEqual(['a', '_outro']);
    expect(valoresEfetivos(respostas['vazia'])).toEqual(['_nao_sei']);
    expect(valoresEfetivos(respostas['pulada'])).toEqual(['_pulou']);
  });
  it('texto em branco em "Outro" não conta', () => {
    expect(valoresEfetivos(respostas['outro_em_branco'])).toEqual(['a']);
  });
  it('não duplica um valor especial já presente', () => {
    expect(valoresEfetivos({ valores: ['_outro'], texto_outro: 'x' })).toEqual(['_outro']);
  });
});

describe('op igual', () => {
  it('resposta única igual ao valor', () => {
    expect(avaliarCondicao(c('unica', 'igual', 'a'), respostas)).toBe(true);
    expect(avaliarCondicao(c('unica', 'igual', 'b'), respostas)).toBe(false);
  });
  it('resposta com mais de um valor não é igual a um só', () => {
    expect(avaliarCondicao(c('multipla', 'igual', 'a'), respostas)).toBe(false);
    expect(avaliarCondicao(c('multipla', 'igual', ['b', 'a']), respostas)).toBe(true);
  });
  it('sem resposta é falso', () => {
    expect(avaliarCondicao(c('nada', 'igual', 'a'), respostas)).toBe(false);
  });
});

describe('op em', () => {
  it('o valor da resposta está na lista', () => {
    expect(avaliarCondicao(c('unica', 'em', ['a', 'z']), respostas)).toBe(true);
    expect(avaliarCondicao(c('unica', 'em', ['b', 'z']), respostas)).toBe(false);
  });
  it('todos os valores da resposta precisam estar na lista', () => {
    expect(avaliarCondicao(c('multipla', 'em', ['a', 'b', 'c']), respostas)).toBe(true);
    expect(avaliarCondicao(c('multipla', 'em', ['a']), respostas)).toBe(false);
  });
  it('sem resposta é falso', () => {
    expect(avaliarCondicao(c('nada', 'em', ['a']), respostas)).toBe(false);
  });
});

describe('op inclui', () => {
  it('a resposta múltipla contém o valor', () => {
    expect(avaliarCondicao(c('multipla', 'inclui', 'b'), respostas)).toBe(true);
    expect(avaliarCondicao(c('multipla', 'inclui', 'z'), respostas)).toBe(false);
  });
  it('sem resposta é falso', () => {
    expect(avaliarCondicao(c('nada', 'inclui', 'a'), respostas)).toBe(false);
  });
});

describe('op inclui_algum', () => {
  it('basta um dos valores da lista', () => {
    expect(avaliarCondicao(c('multipla', 'inclui_algum', ['z', 'b']), respostas)).toBe(true);
    expect(avaliarCondicao(c('multipla', 'inclui_algum', ['y', 'z']), respostas)).toBe(false);
  });
  it('sem resposta é falso', () => {
    expect(avaliarCondicao(c('nada', 'inclui_algum', ['a']), respostas)).toBe(false);
  });
});

describe('op respondida', () => {
  it('há resposta de verdade', () => {
    expect(avaliarCondicao(c('unica', 'respondida'), respostas)).toBe(true);
    expect(avaliarCondicao(c('nada', 'respondida'), respostas)).toBe(false);
  });
  it('"Não sei" e "Pular" não contam como resposta', () => {
    expect(avaliarCondicao(c('vazia', 'respondida'), respostas)).toBe(false);
    expect(avaliarCondicao(c('pulada', 'respondida'), respostas)).toBe(false);
    expect(temRespostaDeVerdade(respostas['vazia'])).toBe(false);
  });
  it('texto em "Outro" conta', () => {
    expect(avaliarCondicao(c('so_outro', 'respondida'), respostas)).toBe(true);
  });
  it('valor false inverte (ainda sem resposta)', () => {
    expect(avaliarCondicao(c('nada', 'respondida', false), respostas)).toBe(true);
    expect(avaliarCondicao(c('unica', 'respondida', false), respostas)).toBe(false);
  });
});

describe('valores especiais', () => {
  it('_nao_sei', () => {
    expect(avaliarCondicao(c('vazia', 'inclui', '_nao_sei'), respostas)).toBe(true);
    expect(avaliarCondicao(c('unica', 'inclui', '_nao_sei'), respostas)).toBe(false);
    expect(avaliarCondicao(c('vazia', 'igual', '_nao_sei'), respostas)).toBe(true);
  });
  it('_pulou', () => {
    expect(avaliarCondicao(c('pulada', 'inclui', '_pulou'), respostas)).toBe(true);
    expect(avaliarCondicao(c('unica', 'em', ['_pulou']), respostas)).toBe(false);
  });
  it('_outro (texto digitado em "Outro")', () => {
    expect(avaliarCondicao(c('com_outro', 'inclui', '_outro'), respostas)).toBe(true);
    expect(avaliarCondicao(c('so_outro', 'inclui_algum', ['x', '_outro']), respostas)).toBe(true);
    expect(avaliarCondicao(c('unica', 'inclui', '_outro'), respostas)).toBe(false);
  });
});

describe('avaliarShowIf', () => {
  it('null e undefined são sempre visíveis', () => {
    expect(avaliarShowIf(null, {})).toBe(true);
    expect(avaliarShowIf(undefined, {})).toBe(true);
  });
  it('todos = E', () => {
    const s: ShowIf = { todos: [c('unica', 'igual', 'a'), c('multipla', 'inclui', 'b')] };
    expect(avaliarShowIf(s, respostas)).toBe(true);
    expect(
      avaliarShowIf({ todos: [c('unica', 'igual', 'a'), c('multipla', 'inclui', 'z')] }, respostas),
    ).toBe(false);
    expect(avaliarShowIf({ todos: [] }, respostas)).toBe(true);
  });
  it('algum = OU', () => {
    expect(
      avaliarShowIf({ algum: [c('unica', 'igual', 'z'), c('multipla', 'inclui', 'b')] }, respostas),
    ).toBe(true);
    expect(
      avaliarShowIf({ algum: [c('unica', 'igual', 'z'), c('multipla', 'inclui', 'y')] }, respostas),
    ).toBe(false);
    expect(avaliarShowIf({ algum: [] }, respostas)).toBe(false);
  });
  it('combinadores aninham', () => {
    const s: ShowIf = {
      todos: [
        c('unica', 'igual', 'a'),
        { algum: [c('multipla', 'inclui', 'z'), c('vazia', 'inclui', '_nao_sei')] },
      ],
    };
    expect(avaliarShowIf(s, respostas)).toBe(true);
  });
});

describe('showIf do JSON real', () => {
  const q = carregarQuestionario(questionarioBruto);

  it('só usa operadores, combinadores e campos que existem', () => {
    const ids = new Set(q.perguntas.map((p) => p.id));
    const ops = new Set(['igual', 'em', 'inclui', 'inclui_algum', 'respondida']);
    const problemas: string[] = [];
    const visitar = (onde: string, no: ShowIf | undefined): void => {
      if (!no) return;
      if ('todos' in no) no.todos.forEach((n) => visitar(onde, n));
      else if ('algum' in no) no.algum.forEach((n) => visitar(onde, n));
      else {
        if (!ops.has(no.op)) problemas.push(`${onde}: operador ${no.op}`);
        if (!ids.has(no.campo)) problemas.push(`${onde}: campo ${no.campo}`);
      }
    };
    for (const p of q.perguntas) {
      visitar(p.id, p.showIf);
      p.opcoes.forEach((o) => visitar(`${p.id}/${o.valor}`, o.showIf));
    }
    expect(problemas).toEqual([]);
  });

  it('A02 só aparece quando A01 é eu_com_ajuda ou familia', () => {
    const a02 = q.perguntas.find((p) => p.id === 'A02_relacao_ajudante');
    expect(avaliarShowIf(a02?.showIf, { A01_quem_responde: { valores: ['eu'] } })).toBe(false);
    expect(avaliarShowIf(a02?.showIf, { A01_quem_responde: { valores: ['eu_com_ajuda'] } })).toBe(
      true,
    );
    expect(avaliarShowIf(a02?.showIf, { A01_quem_responde: { valores: ['familia'] } })).toBe(true);
  });

  it('N03a_caa (inclui_algum) depende de figuras ou gestos em N03', () => {
    const n03a = q.perguntas.find((p) => p.id === 'N03a_caa');
    expect(avaliarShowIf(n03a?.showIf, { N03_comunico: { valores: ['falando'] } })).toBe(false);
    expect(avaliarShowIf(n03a?.showIf, { N03_comunico: { valores: ['falando', 'figuras'] } })).toBe(
      true,
    );
  });
});
