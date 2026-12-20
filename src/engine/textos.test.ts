import { describe, expect, it } from 'vitest';
import questionarioBruto from '../data/questionario-perfil.json';
import { carregarQuestionario } from './carregar';
import { aplicarNome, faixaPorIdade, rotuloDaOpcao, textoDaPergunta } from './textos';
import type { Opcao, Pergunta } from './tipos';

const pergunta: Pergunta = {
  id: 'T01',
  secao: 'nucleo',
  tipo: 'unica',
  texto_eu: 'Como eu me comunico melhor',
  texto_familia: 'Como [nome] se comunica melhor',
  texto_eu_infantil: 'Como você fala com as pessoas?',
  texto_curto: 'Como eu me comunico?',
  texto_curto_familia: 'Como [nome] se comunica?',
  opcoes: [],
  faixa_etaria: ['crianca', 'adolescente', 'adulto'],
};

const so_eu_e_familia: Pergunta = {
  ...pergunta,
  texto_eu_infantil: undefined,
  texto_curto: undefined,
  texto_curto_familia: undefined,
};

const opcao: Opcao = {
  valor: 'autismo',
  rotulo: 'Sou autista',
  rotulo_familia: 'É autista',
  texto_curto: 'Autismo',
};

describe('faixaPorIdade', () => {
  it('criança até 11, adolescente 12 a 17, adulto 18+', () => {
    expect(faixaPorIdade(8)).toBe('crianca');
    expect(faixaPorIdade(11)).toBe('crianca');
    expect(faixaPorIdade(12)).toBe('adolescente');
    expect(faixaPorIdade(17)).toBe('adolescente');
    expect(faixaPorIdade(18)).toBe('adulto');
    expect(faixaPorIdade(24)).toBe('adulto');
  });
});

describe('aplicarNome', () => {
  it('troca todas as ocorrências de [nome]', () => {
    expect(aplicarNome('[nome] e [nome]', 'Theo')).toBe('Theo e Theo');
  });
  it('sem nome usa o texto de reserva', () => {
    expect(aplicarNome('Coisas que [nome] gosta', '  ')).toBe('Coisas que a pessoa gosta');
    expect(aplicarNome('[nome]', null, 'essa pessoa')).toBe('essa pessoa');
  });
});

describe('textoDaPergunta: variante eu', () => {
  it('adulto responde por si: texto_eu', () => {
    expect(textoDaPergunta(pergunta, { origem: 'eu', faixa: 'adulto' })).toEqual({
      texto: 'Como eu me comunico melhor',
      variante: 'eu',
    });
  });
  it('eu com ajuda, adulto: texto_eu', () => {
    expect(textoDaPergunta(pergunta, { origem: 'eu_com_ajuda', faixa: 'adulto' }).variante).toBe(
      'eu',
    );
  });
  it('adolescente não recebe o texto infantil', () => {
    expect(textoDaPergunta(pergunta, { origem: 'eu', faixa: 'adolescente' }).variante).toBe('eu');
  });
});

describe('textoDaPergunta: variante família', () => {
  it('usa texto_familia e troca [nome]', () => {
    expect(
      textoDaPergunta(pergunta, { origem: 'familia', faixa: 'adulto', nome: 'Bruno' }),
    ).toEqual({
      texto: 'Como Bruno se comunica melhor',
      variante: 'familia',
    });
  });
  it('família responde sobre criança: não usa o texto infantil', () => {
    expect(
      textoDaPergunta(pergunta, { origem: 'familia', faixa: 'crianca', nome: 'Theo' }).variante,
    ).toBe('familia');
  });
  it('família com texto curto ligado usa texto_curto_familia (nunca o texto_curto em 1ª pessoa)', () => {
    expect(
      textoDaPergunta(pergunta, { origem: 'familia', textoCurto: true, nome: 'Theo' }),
    ).toEqual({ texto: 'Como Theo se comunica?', variante: 'curto' });
  });
  it('família com texto curto ligado e sem texto_curto_familia: cai em texto_familia', () => {
    const p = { ...pergunta, texto_curto_familia: undefined };
    expect(textoDaPergunta(p, { origem: 'familia', textoCurto: true, nome: 'Theo' }).variante).toBe(
      'familia',
    );
  });
});

describe('textoDaPergunta: variante infantil (criança até 11, como o Theo)', () => {
  it('criança com ajuda da mãe (eu_com_ajuda): texto_eu_infantil', () => {
    expect(textoDaPergunta(pergunta, { origem: 'eu_com_ajuda', faixa: 'crianca' })).toEqual({
      texto: 'Como você fala com as pessoas?',
      variante: 'infantil',
    });
  });
  it('infantil vale mesmo com texto curto ligado (texto feito para criança vem primeiro)', () => {
    expect(
      textoDaPergunta(pergunta, { origem: 'eu_com_ajuda', faixa: 'crianca', textoCurto: true })
        .variante,
    ).toBe('infantil');
  });
  it('sem texto_eu_infantil: criança cai no curto e depois no texto_eu', () => {
    const semInfantil = { ...pergunta, texto_eu_infantil: undefined };
    expect(
      textoDaPergunta(semInfantil, { origem: 'eu_com_ajuda', faixa: 'crianca', textoCurto: true })
        .variante,
    ).toBe('curto');
    expect(
      textoDaPergunta(so_eu_e_familia, { origem: 'eu_com_ajuda', faixa: 'crianca' }).variante,
    ).toBe('eu');
  });
  it('nivelLeitura infantil explícito vale para quem não é criança', () => {
    expect(
      textoDaPergunta(pergunta, { origem: 'eu', faixa: 'adolescente', nivelLeitura: 'infantil' })
        .variante,
    ).toBe('infantil');
  });
  it('nivelLeitura normal desliga o infantil de uma criança', () => {
    expect(
      textoDaPergunta(pergunta, { origem: 'eu', faixa: 'crianca', nivelLeitura: 'normal' })
        .variante,
    ).toBe('eu');
  });
});

describe('textoDaPergunta: variante curta', () => {
  it('adulto com texto curto ligado: texto_curto', () => {
    expect(textoDaPergunta(pergunta, { origem: 'eu', faixa: 'adulto', textoCurto: true })).toEqual({
      texto: 'Como eu me comunico?',
      variante: 'curto',
    });
  });
  it('sem texto_curto na pergunta: cai no texto_eu', () => {
    expect(textoDaPergunta(so_eu_e_familia, { origem: 'eu', textoCurto: true }).variante).toBe(
      'eu',
    );
  });
  it('texto curto desligado ignora o texto_curto', () => {
    expect(
      textoDaPergunta(pergunta, { origem: 'eu', faixa: 'adulto', textoCurto: false }).variante,
    ).toBe('eu');
  });
});

describe('textoDaPergunta: texto vazio', () => {
  it('texto_eu vazio (A06 só existe em 3ª pessoa) cai em texto_familia', () => {
    const p = { ...so_eu_e_familia, texto_eu: '' };
    expect(textoDaPergunta(p, { origem: 'eu', nome: 'Bruno' })).toEqual({
      texto: 'Como Bruno se comunica melhor',
      variante: 'familia',
    });
  });
});

describe('rotuloDaOpcao', () => {
  it('origem eu e eu com ajuda: rotulo', () => {
    expect(rotuloDaOpcao(opcao, { origem: 'eu' })).toBe('Sou autista');
    expect(rotuloDaOpcao(opcao, { origem: 'eu_com_ajuda' })).toBe('Sou autista');
  });
  it('origem família: rotulo_familia', () => {
    expect(rotuloDaOpcao(opcao, { origem: 'familia' })).toBe('É autista');
  });
  it('família sem rotulo_familia: rotulo', () => {
    expect(rotuloDaOpcao({ valor: 'x', rotulo: 'Música' }, { origem: 'familia' })).toBe('Música');
  });
  it('texto curto: texto_curto; família com texto_curto_familia usa esse', () => {
    expect(rotuloDaOpcao(opcao, { origem: 'eu', textoCurto: true })).toBe('Autismo');
    expect(
      rotuloDaOpcao(
        { ...opcao, texto_curto_familia: 'Autismo de [nome]' },
        { origem: 'familia', textoCurto: true, nome: 'Theo' },
      ),
    ).toBe('Autismo de Theo');
  });
  it('texto curto sem texto_curto na opção: rótulo normal da origem', () => {
    const semCurto: Opcao = { valor: 'x', rotulo: 'Eu quero', rotulo_familia: 'Quer' };
    expect(rotuloDaOpcao(semCurto, { origem: 'eu', textoCurto: true })).toBe('Eu quero');
    expect(rotuloDaOpcao(semCurto, { origem: 'familia', textoCurto: true })).toBe('Quer');
  });
});

describe('textos com o JSON real', () => {
  const q = carregarQuestionario(questionarioBruto);
  const perguntaDe = (id: string): Pergunta => {
    const p = q.perguntas.find((x) => x.id === id);
    if (!p) throw new Error(`pergunta ${id} não existe no JSON`);
    return p;
  };

  it('N01_gosto em família troca [nome] e não deixa colchete', () => {
    const t = textoDaPergunta(perguntaDe('N01_gosto'), { origem: 'familia', nome: 'Theo' });
    expect(t.texto).toBe('Coisas que Theo gosta');
  });

  it('nenhuma variante de nenhuma pergunta deixa [nome] sem trocar', () => {
    const sobras: string[] = [];
    for (const p of q.perguntas) {
      for (const origem of ['eu', 'eu_com_ajuda', 'familia'] as const) {
        for (const textoCurto of [false, true]) {
          for (const faixa of ['crianca', 'adulto'] as const) {
            const { texto } = textoDaPergunta(p, { origem, faixa, textoCurto, nome: 'Theo' });
            if (texto.includes('[')) sobras.push(`${p.id}/${origem}/${faixa}/${textoCurto}`);
            for (const o of p.opcoes) {
              if (rotuloDaOpcao(o, { origem, textoCurto, nome: 'Theo' }).includes('[')) {
                sobras.push(`${p.id}.${o.valor}`);
              }
            }
          }
        }
      }
    }
    expect(sobras).toEqual([]);
  });

  it('toda pergunta que o usuário vê tem texto não vazio em todas as origens', () => {
    const vazias: string[] = [];
    for (const p of q.perguntas.filter((x) => x.tipo !== 'auto')) {
      for (const origem of ['eu', 'eu_com_ajuda', 'familia'] as const) {
        if (textoDaPergunta(p, { origem, faixa: 'adulto' }).texto.trim() === '')
          vazias.push(`${p.id}/${origem}`);
      }
    }
    expect(vazias).toEqual([]);
  });

  it('toda opção tem rótulo não vazio em todas as origens', () => {
    const vazias: string[] = [];
    for (const p of q.perguntas) {
      for (const o of p.opcoes) {
        for (const origem of ['eu', 'familia'] as const) {
          if (rotuloDaOpcao(o, { origem, textoCurto: true }).trim() === '')
            vazias.push(`${p.id}.${o.valor}/${origem}`);
        }
      }
    }
    expect(vazias).toEqual([]);
  });

  it('criança (Theo, 8 anos) com a mãe: usa o texto infantil onde ele existe', () => {
    const comInfantil = q.perguntas.filter((p) => p.texto_eu_infantil);
    expect(comInfantil.length).toBeGreaterThan(0);
    for (const p of comInfantil) {
      const t = textoDaPergunta(p, {
        origem: 'eu_com_ajuda',
        faixa: faixaPorIdade(8),
        nome: 'Theo',
      });
      expect(t.variante).toBe('infantil');
      expect(t.texto).toBe(p.texto_eu_infantil);
    }
  });

  it('A06 (família sobre adulto) com texto curto usa o curto de família', () => {
    const p = perguntaDe('A06_concordancia_adulto');
    const t = textoDaPergunta(p, { origem: 'familia', textoCurto: true, nome: 'Bruno' });
    expect(t).toEqual({ texto: 'Bruno autorizou este perfil?', variante: 'curto' });
  });
});
