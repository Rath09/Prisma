import { describe, expect, it } from 'vitest';
import questionarioBruto from '../data/questionario-perfil.json';
import { carregarQuestionario } from './carregar';
import {
  aprofundamentosVisiveisDe,
  avisoAprofundamento,
  contador,
  faixaDoContexto,
  infoDaTela,
  opcoesVisiveis,
  perguntaAnterior,
  perguntasVisiveis,
  primeiraPergunta,
  proximaPergunta,
  secaoAtiva,
  type ContextoFluxo,
} from './fluxo';
import type { Pergunta, Questionario, Respostas } from './tipos';

const q = carregarQuestionario(questionarioBruto);

const ids = (ps: Pergunta[]): string[] => ps.map((p) => p.id);
const un = (v: string) => ({ valores: [v] });
const mu = (...v: string[]) => ({ valores: v });

const theo: Respostas = {
  A01_quem_responde: un('eu_com_ajuda'),
  A02_relacao_ajudante: un('mae_pai'),
  A03_nome: { valores: [], texto_outro: 'Theo' },
  A04_faixa: un('crianca'),
  A05_consentimento: un('autorizo'),
  A07_contextos_fazer: mu('escola'),
  A08_contextos_cuidado: mu('nenhum'),
};

const bruno: Respostas = {
  A01_quem_responde: un('eu'),
  A03_nome: { valores: [], texto_outro: 'Bruno' },
  A04_faixa: un('adulto'),
  A07_contextos_fazer: mu('trabalho'),
  A08_contextos_cuidado: mu('nenhum'),
};

/** Questionário pequeno e sintético, para casos que o JSON real não cobre. */
const mini: Questionario = {
  versao: 't',
  nome: 't',
  papeis_visualizacao: {} as Questionario['papeis_visualizacao'],
  tipos: [],
  secoes: [
    { id: 'abertura', titulo: 'Abertura' },
    { id: 'nucleo', titulo: 'Núcleo' },
    { id: 'extra', titulo: 'Extra', ligada_por: 'P0=extra' },
  ],
  perguntas: [
    {
      id: 'AU1',
      secao: 'abertura',
      tipo: 'auto',
      texto_eu: '',
      texto_familia: '',
      opcoes: [],
      faixa_etaria: ['adulto'],
    },
    {
      id: 'P0',
      secao: 'abertura',
      tipo: 'multipla',
      texto_eu: 'a',
      texto_familia: 'a',
      opcoes: [],
      faixa_etaria: ['crianca', 'adulto'],
    },
    {
      id: 'P1',
      secao: 'nucleo',
      tipo: 'multipla',
      texto_eu: 'b',
      texto_familia: 'b',
      opcoes: [],
      faixa_etaria: ['crianca', 'adulto'],
      conta_no_contador: true,
    },
    {
      id: 'P1a',
      secao: 'nucleo',
      tipo: 'texto_curto',
      texto_eu: 'c',
      texto_familia: 'c',
      opcoes: [],
      faixa_etaria: ['crianca', 'adulto'],
      aprofundamento_de: 'P1',
      aviso_antes: 'Mais 1 pergunta sobre isso',
      conta_no_contador: false,
      showIf: { campo: 'P1', op: 'inclui', valor: 'x' },
    },
    {
      id: 'P2',
      secao: 'nucleo',
      tipo: 'unica',
      texto_eu: 'd',
      texto_familia: 'd',
      opcoes: [],
      faixa_etaria: ['adulto'],
      conta_no_contador: true,
    },
    {
      id: 'P3',
      secao: 'extra',
      tipo: 'unica',
      texto_eu: 'e',
      texto_familia: 'e',
      opcoes: [],
      faixa_etaria: ['crianca', 'adulto'],
      conta_no_contador: true,
    },
    {
      id: 'P4',
      secao: 'nucleo',
      tipo: 'unica',
      texto_eu: 'f',
      texto_familia: 'f',
      opcoes: [],
      faixa_etaria: ['crianca', 'adulto'],
      conta_no_contador: true,
    },
  ],
};

describe('faixaDoContexto', () => {
  it('usa a faixa do contexto, senão a de A04_faixa, senão null', () => {
    expect(faixaDoContexto({ respostas: theo, faixa: 'adulto' })).toBe('adulto');
    expect(faixaDoContexto({ respostas: theo })).toBe('crianca');
    expect(faixaDoContexto({ respostas: {} })).toBeNull();
  });
});

describe('secaoAtiva', () => {
  const escola = q.secoes.find((s) => s.id === 'escola');
  it('seção sem ligada_por está sempre ativa', () => {
    expect(secaoAtiva({ id: 'x', titulo: 'x' }, {})).toBe(true);
  });
  it('seção ligada por uma resposta múltipla', () => {
    expect(escola).toBeDefined();
    if (!escola) return;
    expect(secaoAtiva(escola, {})).toBe(false);
    expect(secaoAtiva(escola, { A07_contextos_fazer: mu('lazer') })).toBe(false);
    expect(secaoAtiva(escola, { A07_contextos_fazer: mu('lazer', 'escola') })).toBe(true);
  });
});

describe('perguntasVisiveis (JSON real)', () => {
  it('perguntas automáticas nunca aparecem', () => {
    expect(perguntasVisiveis(q, { respostas: theo }).filter((p) => p.tipo === 'auto')).toEqual([]);
  });

  it('começo vazio: A01, A03 e A04 aparecem; A02, A05 e A06 esperam as respostas', () => {
    const v = ids(perguntasVisiveis(q, { respostas: {} }));
    expect(v[0]).toBe('A01_quem_responde');
    expect(v).toContain('A03_nome');
    expect(v).toContain('A04_faixa');
    expect(v).not.toContain('A02_relacao_ajudante');
    expect(v).not.toContain('A05_consentimento');
    expect(v).not.toContain('A06_concordancia_adulto');
  });

  it('Theo (criança, com a mãe): A02 e A05 aparecem; A06 (só adulto) não', () => {
    const v = ids(perguntasVisiveis(q, { respostas: theo }));
    expect(v).toContain('A02_relacao_ajudante');
    expect(v).toContain('A05_consentimento');
    expect(v).not.toContain('A06_concordancia_adulto');
  });

  it('família sobre adulto: A06 aparece; A05 não', () => {
    const v = ids(
      perguntasVisiveis(q, {
        respostas: { A01_quem_responde: un('familia'), A04_faixa: un('adulto') },
      }),
    );
    expect(v).toContain('A06_concordancia_adulto');
    expect(v).not.toContain('A05_consentimento');
  });

  it('seção de escola só entra quando A07 inclui escola', () => {
    const daEscola = (r: Respostas) =>
      perguntasVisiveis(q, { respostas: r }).filter((p) => p.secao === 'escola');
    expect(daEscola(bruno)).toEqual([]);
    expect(daEscola(theo).length).toBeGreaterThan(0);
  });

  it('seção de trabalho nunca aparece para criança, mesmo que A07 a traga', () => {
    const r: Respostas = { ...theo, A07_contextos_fazer: mu('trabalho') };
    expect(perguntasVisiveis(q, { respostas: r }).filter((p) => p.secao === 'trabalho')).toEqual(
      [],
    );
  });

  it('só devolve perguntas da faixa da pessoa', () => {
    for (const r of [theo, bruno]) {
      const faixa = faixaDoContexto({ respostas: r });
      for (const p of perguntasVisiveis(q, { respostas: r })) {
        expect(p.faixa_etaria, p.id).toContain(faixa);
      }
    }
  });

  it('opção com showIf próprio some: "trabalho" não é oferecido a criança', () => {
    const a07 = q.perguntas.find((p) => p.id === 'A07_contextos_fazer');
    if (!a07) throw new Error('A07 não existe');
    const valores = (r: Respostas) => opcoesVisiveis(a07, { respostas: r }).map((o) => o.valor);
    expect(valores(theo)).not.toContain('trabalho');
    expect(valores(bruno)).toContain('trabalho');
  });
});

describe('perguntasVisiveis (mini sintético)', () => {
  it('seção ligada por P0=extra', () => {
    const sem = ids(perguntasVisiveis(mini, { respostas: {}, faixa: 'adulto' }));
    expect(sem).not.toContain('P3');
    const com = ids(perguntasVisiveis(mini, { respostas: { P0: mu('extra') }, faixa: 'adulto' }));
    expect(com).toContain('P3');
  });
  it('faixa etária filtra', () => {
    expect(ids(perguntasVisiveis(mini, { respostas: {}, faixa: 'crianca' }))).not.toContain('P2');
    expect(ids(perguntasVisiveis(mini, { respostas: {}, faixa: 'adulto' }))).toContain('P2');
  });
  it('sem faixa conhecida não filtra por faixa', () => {
    expect(ids(perguntasVisiveis(mini, { respostas: {} }))).toContain('P2');
  });
  it('aprofundamento só aparece quando o showIf dele manda', () => {
    expect(ids(perguntasVisiveis(mini, { respostas: { P1: mu('y') } }))).not.toContain('P1a');
    expect(ids(perguntasVisiveis(mini, { respostas: { P1: mu('x') } }))).toContain('P1a');
  });
  it('aprofundamento some se a pergunta de origem não está visível', () => {
    const m: Questionario = {
      ...mini,
      perguntas: mini.perguntas.map((p) =>
        p.id === 'P1' ? { ...p, showIf: { campo: 'P0', op: 'respondida' as const } } : p,
      ),
    };
    expect(ids(perguntasVisiveis(m, { respostas: { P1: mu('x') } }))).not.toContain('P1a');
  });
});

describe('primeira, próxima e anterior', () => {
  const ctx = (r: Respostas): ContextoFluxo => ({ respostas: r });

  it('primeira pergunta é A01 (quem responde)', () => {
    expect(primeiraPergunta(q, ctx({}))?.id).toBe('A01_quem_responde');
  });
  it('D19: a comunicação vem antes de tudo (A01, A11, A12, A13) e A02 só depois delas', () => {
    const eu = ctx({ A01_quem_responde: un('eu') });
    expect(proximaPergunta(q, 'A01_quem_responde', eu)?.id).toBe('A11_como_prefere');
    expect(proximaPergunta(q, 'A11_como_prefere', eu)?.id).toBe('A12_texto');
    expect(proximaPergunta(q, 'A12_texto', eu)?.id).toBe('A13_ritmo');
    expect(proximaPergunta(q, 'A13_ritmo', eu)?.id).toBe('A03_nome'); // A02 escondida
    const ajuda = ctx({ A01_quem_responde: un('eu_com_ajuda') });
    expect(proximaPergunta(q, 'A13_ritmo', ajuda)?.id).toBe('A02_relacao_ajudante');
    expect(proximaPergunta(q, 'A02_relacao_ajudante', ajuda)?.id).toBe('A03_nome');
  });
  it('D19: ordem completa da abertura no JSON (Theo, A09 respondida com condição)', () => {
    const r: Respostas = { ...theo, A09_condicao: mu('autismo') };
    const abertura = ids(perguntasVisiveis(q, { respostas: r })).filter((id) =>
      q.perguntas.find((p) => p.id === id && p.secao === 'abertura'),
    );
    expect(abertura).toEqual([
      'A01_quem_responde',
      'A11_como_prefere',
      'A12_texto',
      'A13_ritmo',
      'A02_relacao_ajudante',
      'A03_nome',
      'A04_faixa',
      'A05_consentimento',
      'A07_contextos_fazer',
      'A08_contextos_cuidado',
      'A09_condicao',
      'A10_mostrar_condicao',
    ]);
    // A06 e A06a (família sobre adulto) ficam entre A05 e A07 na ordem do JSON.
    const ordem = q.perguntas.filter((p) => p.secao === 'abertura').map((p) => p.id);
    expect(ordem).toEqual([
      'A01_quem_responde',
      'A11_como_prefere',
      'A12_texto',
      'A13_ritmo',
      'A02_relacao_ajudante',
      'A03_nome',
      'A04_faixa',
      'A05_consentimento',
      'A06_concordancia_adulto',
      'A06a_meio_autorizacao',
      'A07_contextos_fazer',
      'A08_contextos_cuidado',
      'A09_condicao',
      'A10_mostrar_condicao',
    ]);
  });
  it('anterior volta sem passar pelo que está escondido', () => {
    expect(perguntaAnterior(q, 'A03_nome', ctx({ A01_quem_responde: un('eu') }))?.id).toBe(
      'A13_ritmo',
    );
    expect(perguntaAnterior(q, 'A11_como_prefere', ctx({}))?.id).toBe('A01_quem_responde');
    expect(perguntaAnterior(q, 'A01_quem_responde', ctx({}))).toBeNull();
  });
  it('próxima funciona mesmo quando a pergunta atual acabou de ficar escondida', () => {
    // estava em A02 e voltou a A01 trocando para "eu": A02 sumiu, mas ainda dá para seguir dela
    expect(
      proximaPergunta(q, 'A02_relacao_ajudante', ctx({ A01_quem_responde: un('eu') }))?.id,
    ).toBe('A03_nome');
  });
  it('id desconhecido e fim do questionário dão null', () => {
    expect(proximaPergunta(q, 'nao_existe', ctx({}))).toBeNull();
    expect(perguntaAnterior(q, 'nao_existe', ctx({}))).toBeNull();
    const visiveis = perguntasVisiveis(q, ctx(bruno));
    const ultima = visiveis[visiveis.length - 1];
    expect(ultima).toBeDefined();
    expect(proximaPergunta(q, ultima?.id ?? '', ctx(bruno))).toBeNull();
  });
});

describe('contador "Pergunta X de N"', () => {
  it('N conta só as visíveis com conta_no_contador', () => {
    const ctx = { respostas: bruno };
    const esperado = perguntasVisiveis(q, ctx).filter((p) => p.conta_no_contador === true).length;
    expect(esperado).toBeGreaterThan(0);
    expect(contador(q, 'N01_gosto', ctx).total).toBe(esperado);
  });

  it('abertura não conta: sem posição', () => {
    expect(contador(q, 'A01_quem_responde', { respostas: bruno }).posicao).toBeNull();
  });

  it('a primeira pergunta do núcleo é a "1"', () => {
    expect(contador(q, 'N01_gosto', { respostas: bruno }).posicao).toBe(1);
    expect(contador(q, 'N02_admiram', { respostas: bruno }).posicao).toBe(2);
  });

  it('aprofundamento não conta: não entra no N e não tem X', () => {
    const sem = { respostas: { ...bruno, N03_comunico: mu('falando') } };
    const com = { respostas: { ...bruno, N03_comunico: mu('falando', 'figuras') } };
    expect(ids(perguntasVisiveis(q, sem))).not.toContain('N03a_caa');
    expect(ids(perguntasVisiveis(q, com))).toContain('N03a_caa');
    expect(contador(q, 'N03_comunico', com).total).toBe(contador(q, 'N03_comunico', sem).total);
    expect(contador(q, 'N03a_caa', com).posicao).toBeNull();
    // a pergunta seguinte ao aprofundamento mantém a numeração, sem pular um número
    expect(contador(q, 'N04_explicar', com).posicao).toBe(
      contador(q, 'N03_comunico', com).posicao! + 1,
    );
  });

  it('percorrendo o fluxo inteiro, as posições vão de 1 a N, sem buraco e sem repetir', () => {
    for (const r of [bruno, theo]) {
      const ctx = { respostas: r };
      let atual = primeiraPergunta(q, ctx);
      const posicoes: number[] = [];
      let total = 0;
      let passos = 0;
      while (atual && passos++ < 500) {
        const c = contador(q, atual.id, ctx);
        total = c.total;
        if (c.posicao !== null) posicoes.push(c.posicao);
        atual = proximaPergunta(q, atual.id, ctx);
      }
      expect(total).toBeGreaterThan(0);
      expect(posicoes).toEqual(Array.from({ length: total }, (_, i) => i + 1));
    }
  });

  it('mini sintético: aprofundamento fora da conta, seção ligada entra quando ativa', () => {
    const sem = { respostas: { P1: mu('x') }, faixa: 'adulto' as const };
    expect(contador(mini, 'P1', sem)).toEqual({ posicao: 1, total: 3 }); // P1, P2, P4
    expect(contador(mini, 'P1a', sem)).toEqual({ posicao: null, total: 3 });
    expect(contador(mini, 'P2', sem)).toEqual({ posicao: 2, total: 3 });
    const com = { respostas: { P0: mu('extra'), P1: mu('x') }, faixa: 'adulto' as const };
    expect(contador(mini, 'P3', com)).toEqual({ posicao: 3, total: 4 });
    expect(contador(mini, 'P4', com)).toEqual({ posicao: 4, total: 4 });
  });

  it('pergunta desconhecida: sem posição', () => {
    expect(contador(q, 'nao_existe', { respostas: {} }).posicao).toBeNull();
  });
});

describe('aprofundamento anunciado', () => {
  const com = { respostas: { ...bruno, N03_comunico: mu('figuras') } };

  it('aviso vem do JSON ("Mais 1 pergunta sobre isso") e só existe em aprofundamento', () => {
    const n03a = q.perguntas.find((p) => p.id === 'N03a_caa');
    const n03 = q.perguntas.find((p) => p.id === 'N03_comunico');
    expect(n03a && avisoAprofundamento(n03a)).toBe('Mais 1 pergunta sobre isso');
    expect(n03 && avisoAprofundamento(n03)).toBeNull();
  });

  it('a próxima depois de N03 é o aprofundamento; sem gatilho, pula', () => {
    expect(proximaPergunta(q, 'N03_comunico', com)?.id).toBe('N03a_caa');
    expect(
      proximaPergunta(q, 'N03_comunico', { respostas: { ...bruno, N03_comunico: mu('falando') } })
        ?.id,
    ).toBe('N04_explicar');
  });

  it('aprofundamentosVisiveisDe lista os que partem da pergunta', () => {
    expect(ids(aprofundamentosVisiveisDe(q, 'N03_comunico', com))).toEqual(['N03a_caa']);
    expect(aprofundamentosVisiveisDe(q, 'N03_comunico', { respostas: bruno })).toEqual([]);
  });

  it('infoDaTela junta pergunta, contador, aviso e vizinhas', () => {
    const info = infoDaTela(q, 'N03a_caa', com);
    expect(info?.pergunta.id).toBe('N03a_caa');
    expect(info?.aviso).toBe('Mais 1 pergunta sobre isso');
    expect(info?.contador.posicao).toBeNull();
    expect(info?.anterior?.id).toBe('N03_comunico');
    expect(info?.proxima?.id).toBe('N04_explicar');
    expect(infoDaTela(q, 'nao_existe', com)).toBeNull();
  });
});

describe('integridade do JSON para o motor', () => {
  it('ids são únicos', () => {
    const todos = q.perguntas.map((p) => p.id);
    expect(new Set(todos).size).toBe(todos.length);
  });

  it('aprofundamento: nunca conta, parte de uma pergunta anterior e tem aviso', () => {
    const problemas: string[] = [];
    q.perguntas.forEach((p, i) => {
      if (!p.aprofundamento_de) return;
      if (p.conta_no_contador === true) problemas.push(`${p.id} conta no contador`);
      if (!p.aviso_antes) problemas.push(`${p.id} sem aviso_antes`);
      const origem = q.perguntas.findIndex((x) => x.id === p.aprofundamento_de);
      if (origem < 0 || origem > i)
        problemas.push(`${p.id} aponta para ${p.aprofundamento_de} que não vem antes`);
    });
    expect(problemas).toEqual([]);
  });

  it('toda seção ligada_por tem o formato campo=valor com campo existente', () => {
    for (const s of q.secoes) {
      if (!s.ligada_por) continue;
      const [campo, valor] = s.ligada_por.split('=');
      expect(valor, s.id).toBeTruthy();
      expect(
        q.perguntas.some((p) => p.id === campo),
        s.id,
      ).toBe(true);
    }
  });

  it('o JSON de perguntas novas da abertura (A09 a A13), se presente, é visível no começo', () => {
    // Não depende do conteúdo: só garante que, se existirem, o fluxo as entrega.
    const novas = q.perguntas.filter((p) => /^A(09|1[0-3])_/.test(p.id)).map((p) => p.id);
    const visiveis = ids(perguntasVisiveis(q, { respostas: theo }));
    for (const id of novas) {
      const p = q.perguntas.find((x) => x.id === id);
      if (p?.showIf == null) expect(visiveis, id).toContain(id);
    }
  });
});
