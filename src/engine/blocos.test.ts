import { describe, expect, it } from 'vitest';
import questionarioBruto from '../data/questionario-perfil.json';
import {
  BLOCO_ESSENCIAL,
  BLOCO_MAIS_SOBRE_MIM,
  anteriorNoBloco,
  blocoDaPergunta,
  blocosDoQuestionario,
  contadorDoBloco,
  destinoAoAbrir,
  minutosEstimados,
  perguntasDoBloco,
  primeiraDoBloco,
  proximaNoBloco,
  segundosEstimados,
} from './blocos';
import { carregarQuestionario } from './carregar';
import type { Pergunta, Respostas } from './tipos';

const q = carregarQuestionario(questionarioBruto);
const ids = (ps: { id: string }[]) => ps.map((p) => p.id);
const r = (...valores: string[]) => ({ valores });
const pulou = { valores: [], pulou: true };

const adulto: Respostas = { A04_faixa: r('adulto'), A01_quem_responde: r('eu') };
const crianca: Respostas = { A04_faixa: r('crianca'), A01_quem_responde: r('eu_com_ajuda') };

const ESSENCIAL_ADULTO = [
  'N01_gosto',
  'N03_comunico',
  'N05_incomoda',
  'N08_acalma',
  'N10_pedir_ajuda',
  'N11_importante',
  'N12_recado',
  'N13_mais',
];
/** Essencial inteiro respondido (valores que não abrem aprofundamento). */
const essencialPronto: Respostas = {
  ...adulto,
  ...Object.fromEntries(ESSENCIAL_ADULTO.map((id) => [id, r('x')])),
};

const comTrabalhoESaude: Respostas = {
  ...adulto,
  A07_contextos_fazer: r('trabalho'),
  A08_contextos_cuidado: r('saude'),
};

describe('blocoDaPergunta', () => {
  const bloco = (id: string) => {
    const p = q.perguntas.find((x) => x.id === id);
    if (!p) throw new Error(`pergunta ${id} não existe`);
    return blocoDaPergunta(q, p);
  };

  it('núcleo: as essenciais e "mais sobre mim", pelo campo `bloco` do JSON', () => {
    for (const id of ESSENCIAL_ADULTO) expect(bloco(id)).toBe(BLOCO_ESSENCIAL);
    for (const id of [
      'N02_admiram',
      'N04_explicar',
      'N06_mudanca',
      'N07_sinais',
      'N09_nao_ajuda',
    ]) {
      expect(bloco(id)).toBe(BLOCO_MAIS_SOBRE_MIM);
    }
  });

  it('aprofundamento fica no bloco da pergunta de que parte', () => {
    expect(bloco('N03a_caa')).toBe(BLOCO_ESSENCIAL);
    expect(bloco('N05a_ajuda_sensorial')).toBe(BLOCO_ESSENCIAL);
    expect(bloco('N10a_sinal')).toBe(BLOCO_ESSENCIAL);
    expect(bloco('N06a_avisos')).toBe(BLOCO_MAIS_SOBRE_MIM);
  });

  it('módulos usam o id da seção; abertura e automáticas não têm bloco', () => {
    expect(bloco('W01_instrucoes')).toBe('trabalho');
    expect(bloco('K01_durante')).toBe('crise');
    expect(bloco('X02_medicacao')).toBe('opcional_sensivel');
    expect(bloco('A03_nome')).toBeNull();
    expect(bloco('AU01_criado_em')).toBeNull();
  });

  it('toda pergunta do núcleo que não é aprofundamento diz o seu bloco no JSON', () => {
    const sem = q.perguntas.filter((p) => p.secao === 'nucleo' && !p.bloco).map((p) => p.id);
    expect(sem).toEqual([]);
  });
});

describe('o essencial', () => {
  it('adulto: 8 perguntas, e a última é o espaço aberto N13_mais', () => {
    const lista = perguntasDoBloco(q, BLOCO_ESSENCIAL, adulto);
    expect(ids(lista)).toEqual(ESSENCIAL_ADULTO);
    expect(lista[lista.length - 1]?.id).toBe('N13_mais');
  });

  it('os ramos entram no lugar certo (N03a, N05a, N10a)', () => {
    const resp: Respostas = {
      ...adulto,
      N03_comunico: r('figuras'),
      N05_incomoda: r('barulho'),
      N10_pedir_ajuda: r('sinal'),
    };
    expect(ids(perguntasDoBloco(q, BLOCO_ESSENCIAL, resp))).toEqual([
      'N01_gosto',
      'N03_comunico',
      'N03a_caa',
      'N05_incomoda',
      'N05a_ajuda_sensorial',
      'N08_acalma',
      'N10_pedir_ajuda',
      'N10a_sinal',
      'N11_importante',
      'N12_recado',
      'N13_mais',
    ]);
    // Aprofundamento não conta no "X de N".
    expect(blocosDoQuestionario(q, resp).essencial.total).toBe(8);
  });

  it('criança: o espaço aberto também vem no fim', () => {
    const lista = perguntasDoBloco(q, BLOCO_ESSENCIAL, crianca);
    expect(lista[lista.length - 1]?.id).toBe('N13_mais');
    expect(lista.length).toBeGreaterThanOrEqual(7);
  });

  it('estimativa: soma o tempo de cada pergunta (310 s) = uns 6 min', () => {
    const { essencial } = blocosDoQuestionario(q, adulto);
    expect(essencial.total).toBe(8);
    const soma = perguntasDoBloco(q, BLOCO_ESSENCIAL, adulto).reduce(
      (s, p) => s + (p.tempo_estimado_seg ?? 30),
      0,
    );
    expect(soma).toBe(310);
    expect(essencial.minutos).toBe(6);
  });

  it('aprofundamento não entra na estimativa (como não entra na contagem)', () => {
    const resp: Respostas = { ...adulto, N03_comunico: r('figuras'), N10_pedir_ajuda: r('sinal') };
    expect(blocosDoQuestionario(q, resp).essencial.minutos).toBe(6);
  });

  it('N13_mais: texto livre, opcional, com Pular, sem Não sei, com apoio nas duas vozes', () => {
    const n13 = q.perguntas.find((p) => p.id === 'N13_mais');
    expect(n13?.tipo).toBe('texto_curto');
    expect(n13?.permite_pular).toBe(true);
    expect(n13?.obrigatoria).toBe(false);
    expect(n13?.apoio_eu).toBeTruthy();
    expect(n13?.apoio_familia).toContain('[nome]');
    expect(n13?.texto_familia).toContain('[nome]');
  });
});

describe('blocos opcionais', () => {
  it('"Mais sobre mim" (5 perguntas) vem primeiro, depois cada contexto na ordem do JSON, e o opcional de saúde', () => {
    const { opcionais } = blocosDoQuestionario(q, {
      ...adulto,
      A07_contextos_fazer: r('trabalho', 'escola'),
      A08_contextos_cuidado: r('crise', 'saude'),
    });
    expect(opcionais.map((b) => b.id)).toEqual([
      BLOCO_MAIS_SOBRE_MIM,
      'escola',
      'trabalho',
      'saude',
      'crise',
      'opcional_sensivel',
    ]);
    expect(opcionais[0]?.total).toBe(5);
  });

  it('só aparecem os contextos escolhidos na abertura', () => {
    const { opcionais } = blocosDoQuestionario(q, adulto);
    expect(opcionais.map((b) => b.id)).toEqual([BLOCO_MAIS_SOBRE_MIM, 'opcional_sensivel']);
  });

  it('trabalho: 4 perguntas (140 s), uns 3 min; mostra o título da seção do JSON', () => {
    const trabalho = blocosDoQuestionario(q, comTrabalhoESaude).opcionais.find(
      (b) => b.id === 'trabalho',
    );
    expect(trabalho).toMatchObject({ total: 4, minutos: 3, tituloSecao: 'Trabalho' });
  });

  it('"Mais sobre mim": 5 perguntas (165 s), uns 3 min', () => {
    const mais = blocosDoQuestionario(q, adulto).opcionais.find(
      (b) => b.id === BLOCO_MAIS_SOBRE_MIM,
    );
    expect(mais).toMatchObject({ total: 5, minutos: 3 });
  });

  it('estado: novo, em andamento e feito (Não sei e Pular valem como respondida)', () => {
    const estado = (resp: Respostas) =>
      blocosDoQuestionario(q, { ...comTrabalhoESaude, ...resp }).opcionais.find(
        (b) => b.id === 'trabalho',
      );
    expect(estado({})?.estado).toBe('novo');
    expect(estado({ W01_instrucoes: r('escrito') })).toMatchObject({
      estado: 'em_andamento',
      respondidas: 1,
    });
    const tudo = {
      W01_instrucoes: r('a'),
      W02_ambiente: pulou,
      W03_feedback: { valores: [], nao_sei: true },
      W04_social: r('b'),
    };
    expect(estado(tudo)).toMatchObject({ estado: 'feito', respondidas: 4 });
  });

  it('"Mais sobre mim": o aprofundamento N06a pendente deixa o bloco em andamento', () => {
    const base: Respostas = {
      ...adulto,
      N02_admiram: r('a'),
      N04_explicar: r('a'),
      N06_mudanca: r('um_pouco'),
      N07_sinais: r('a'),
      N09_nao_ajuda: r('a'),
    };
    const bloco = (resp: Respostas) =>
      blocosDoQuestionario(q, resp).opcionais.find((b) => b.id === BLOCO_MAIS_SOBRE_MIM);
    expect(bloco(base)).toMatchObject({ estado: 'em_andamento', total: 5, respondidas: 5 });
    expect(bloco({ ...base, N06a_avisos: r('escrito') })?.estado).toBe('feito');
  });

  it('opcional de saúde: antes da porta (X00) conta a seção toda; "Agora não" encerra o bloco', () => {
    const saude = (resp: Respostas) =>
      blocosDoQuestionario(q, { ...adulto, ...resp }).opcionais.find(
        (b) => b.id === 'opcional_sensivel',
      );
    expect(saude({})).toMatchObject({ total: 4, estado: 'novo', minutos: 3 });
    expect(saude({ X00_quer_saude: r('agora_nao') })).toMatchObject({
      total: 1,
      estado: 'feito',
      minutos: 1,
    });
    expect(saude({ X00_quer_saude: r('sim') })).toMatchObject({
      total: 4,
      respondidas: 1,
      estado: 'em_andamento',
    });
  });

  it('X00 aparece sem a seção estar ligada (regra da pergunta-porta); X02 só depois do "sim"', () => {
    expect(ids(perguntasDoBloco(q, 'opcional_sensivel', adulto))).toEqual(['X00_quer_saude']);
    expect(
      ids(perguntasDoBloco(q, 'opcional_sensivel', { ...adulto, X00_quer_saude: r('sim') })),
    ).toEqual(['X00_quer_saude', 'X02_medicacao', 'X03_alergias', 'X04_contato_emergencia']);
  });

  it('X00 respondida com "Não sei" não abre X02 a X04', () => {
    const resp: Respostas = { ...adulto, X00_quer_saude: { valores: [], nao_sei: true } };
    expect(ids(perguntasDoBloco(q, 'opcional_sensivel', resp))).toEqual(['X00_quer_saude']);
    const pulada: Respostas = { ...adulto, X00_quer_saude: pulou };
    expect(ids(perguntasDoBloco(q, 'opcional_sensivel', pulada))).toEqual(['X00_quer_saude']);
  });

  it('minutosEstimados arredonda os segundos para cima e nunca dá 0', () => {
    expect(minutosEstimados(0)).toBe(1);
    expect(minutosEstimados(1)).toBe(1);
    expect(minutosEstimados(60)).toBe(1);
    expect(minutosEstimados(61)).toBe(2);
    expect(minutosEstimados(125)).toBe(3);
    expect(minutosEstimados(310)).toBe(6);
  });

  it('segundosEstimados soma o campo de cada pergunta e usa 30 s se faltar', () => {
    const com = { tempo_estimado_seg: 15 } as Pergunta;
    const sem = {} as Pergunta;
    expect(segundosEstimados([com, sem, com])).toBe(60);
    expect(segundosEstimados([])).toBe(0);
  });
});

describe('navegação dentro do bloco', () => {
  it('o bloco termina na última pergunta dele (N13), sem passar para os módulos', () => {
    expect(proximaNoBloco(q, BLOCO_ESSENCIAL, 'N12_recado', adulto)?.id).toBe('N13_mais');
    expect(proximaNoBloco(q, BLOCO_ESSENCIAL, 'N13_mais', adulto)).toBeNull();
  });

  it('pula as perguntas de outro bloco: de N01 vai a N03 (N02 é de "Mais sobre mim")', () => {
    expect(proximaNoBloco(q, BLOCO_ESSENCIAL, 'N01_gosto', adulto)?.id).toBe('N03_comunico');
    expect(anteriorNoBloco(q, BLOCO_ESSENCIAL, 'N03_comunico', adulto)?.id).toBe('N01_gosto');
    expect(proximaNoBloco(q, BLOCO_MAIS_SOBRE_MIM, 'N02_admiram', adulto)?.id).toBe('N04_explicar');
  });

  it('anterior da primeira do bloco é null', () => {
    expect(anteriorNoBloco(q, BLOCO_ESSENCIAL, 'N01_gosto', adulto)).toBeNull();
    expect(anteriorNoBloco(q, 'trabalho', 'W01_instrucoes', comTrabalhoESaude)).toBeNull();
  });

  it('acha a próxima mesmo se a resposta que acabou de ser dada esconde a pergunta atual', () => {
    const resp: Respostas = { ...adulto, N05_incomoda: r('nada') }; // N05a não aparece
    expect(proximaNoBloco(q, BLOCO_ESSENCIAL, 'N05a_ajuda_sensorial', resp)?.id).toBe('N08_acalma');
  });

  it('o contador conta só o bloco atual: "Trabalho: 2 de 4"', () => {
    expect(contadorDoBloco(q, 'trabalho', 'W02_ambiente', comTrabalhoESaude)).toEqual({
      posicao: 2,
      total: 4,
    });
    expect(contadorDoBloco(q, BLOCO_ESSENCIAL, 'N13_mais', adulto)).toEqual({
      posicao: 8,
      total: 8,
    });
  });

  it('aprofundamento não recebe número', () => {
    const resp: Respostas = { ...adulto, N03_comunico: r('figuras') };
    expect(contadorDoBloco(q, BLOCO_ESSENCIAL, 'N03a_caa', resp)).toEqual({
      posicao: null,
      total: 8,
    });
  });

  it('X00: "1 de 4" antes de responder (a seção toda conta)', () => {
    expect(contadorDoBloco(q, 'opcional_sensivel', 'X00_quer_saude', adulto)).toEqual({
      posicao: 1,
      total: 4,
    });
  });

  it('primeiraDoBloco: a primeira sem resposta; tudo respondido, a primeira', () => {
    const resp: Respostas = { ...adulto, N01_gosto: r('a'), N03_comunico: r('a') };
    expect(primeiraDoBloco(q, BLOCO_ESSENCIAL, resp)?.id).toBe('N05_incomoda');
    expect(primeiraDoBloco(q, BLOCO_ESSENCIAL, essencialPronto)?.id).toBe('N01_gosto');
  });
});

describe('destinoAoAbrir (rascunho novo e rascunho de antes da S40)', () => {
  it('questionário que ainda não começou: abre na primeira do essencial', () => {
    expect(destinoAoAbrir(q, adulto, null)).toEqual({
      tipo: 'pergunta',
      bloco: BLOCO_ESSENCIAL,
      perguntaId: 'N01_gosto',
    });
  });

  it('essencial no meio: volta à pergunta salva', () => {
    const resp = { ...adulto, N01_gosto: r('a'), N03_comunico: r('a') };
    expect(destinoAoAbrir(q, resp, 'N05_incomoda')).toMatchObject({ perguntaId: 'N05_incomoda' });
  });

  it('essencial pronto: vai ao hub, mesmo com a posição salva em N13', () => {
    expect(destinoAoAbrir(q, essencialPronto, 'N13_mais')).toEqual({ tipo: 'hub' });
    expect(destinoAoAbrir(q, essencialPronto, null)).toEqual({ tipo: 'hub' });
  });

  it('parou no meio de um bloco opcional: volta à pergunta onde parou', () => {
    const resp = { ...essencialPronto, ...comTrabalhoESaude, W01_instrucoes: r('a') };
    expect(destinoAoAbrir(q, resp, 'W02_ambiente')).toEqual({
      tipo: 'pergunta',
      bloco: 'trabalho',
      perguntaId: 'W02_ambiente',
    });
  });

  it('bloco opcional já terminado, ou nunca começado: hub', () => {
    const feito = {
      ...essencialPronto,
      ...comTrabalhoESaude,
      W01_instrucoes: r('a'),
      W02_ambiente: r('a'),
      W03_feedback: r('a'),
      W04_social: r('a'),
    };
    expect(destinoAoAbrir(q, feito, 'W04_social')).toEqual({ tipo: 'hub' });
    expect(
      destinoAoAbrir(q, { ...essencialPronto, ...comTrabalhoESaude }, 'W01_instrucoes'),
    ).toEqual({
      tipo: 'hub',
    });
  });

  it('rascunho antigo parado num módulo, com o núcleo antigo respondido sem N13: pede só o que falta do essencial', () => {
    const antigo: Respostas = {
      ...comTrabalhoESaude,
      ...Object.fromEntries(
        [...ESSENCIAL_ADULTO.filter((id) => id !== 'N13_mais'), 'N02_admiram', 'N04_explicar'].map(
          (id) => [id, r('x')],
        ),
      ),
      W01_instrucoes: r('a'),
    };
    expect(destinoAoAbrir(q, antigo, 'W02_ambiente')).toEqual({
      tipo: 'pergunta',
      bloco: BLOCO_ESSENCIAL,
      perguntaId: 'N13_mais',
    });
  });

  it('rascunho antigo parado em "Mais sobre mim" com o essencial pela metade: abre na primeira do essencial que falta', () => {
    const antigo: Respostas = {
      ...adulto,
      N01_gosto: r('a'),
      N02_admiram: r('a'),
      N03_comunico: r('a'),
      N04_explicar: r('a'),
    };
    expect(destinoAoAbrir(q, antigo, 'N07_sinais')).toMatchObject({ perguntaId: 'N05_incomoda' });
  });

  it('pergunta salva que sumiu (resposta mudou): não quebra, cai no essencial ou no hub', () => {
    expect(destinoAoAbrir(q, adulto, 'N03a_caa').tipo).toBe('pergunta');
    expect(destinoAoAbrir(q, essencialPronto, 'N03a_caa')).toEqual({ tipo: 'hub' });
    expect(destinoAoAbrir(q, essencialPronto, 'nao_existe')).toEqual({ tipo: 'hub' });
  });
});
