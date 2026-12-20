import { describe, expect, it } from 'vitest';
import questionarioBruto from '../data/questionario-perfil.json';
import { carregarQuestionario } from './carregar';
import { BRUNO, RESPOSTAS_BRUNO, RESPOSTAS_THEO, THEO, resposta } from './fixtures';
import {
  ID_SECAO_CONDICAO,
  TEXTO_NAO_SEI,
  mostrarCondicao,
  montarPerfil,
  nomeDoGrupo,
  respostasAtuais,
  seloDaOrigem,
  type ItemPerfil,
  type PerfilMontado,
} from './perfil';
import { calcularPrefs } from './presets';
import { rotuloDaOpcao } from './textos';
import type { RespostaSalva } from './tipos';

const q = carregarQuestionario(questionarioBruto);

const item = (p: PerfilMontado, id: string): ItemPerfil | undefined =>
  p.secoes.flatMap((s) => s.itens).find((i) => i.pergunta_id === id);

const idsDeSecoes = (p: PerfilMontado): string[] => p.secoes.map((s) => s.id);

const rotuloDe = (perguntaId: string, valor: string, origem: 'eu' | 'familia'): string => {
  const opcao = q.perguntas.find((p) => p.id === perguntaId)?.opcoes.find((o) => o.valor === valor);
  if (!opcao) throw new Error(`opção ${perguntaId}/${valor} não existe`);
  return rotuloDaOpcao(opcao, { origem });
};

describe('seloDaOrigem (regra 3)', () => {
  it('os três selos', () => {
    expect(seloDaOrigem('eu', null)).toBe('');
    expect(seloDaOrigem('eu_com_ajuda', 'mãe ou pai')).toBe('Com apoio de mãe ou pai');
    expect(seloDaOrigem('familia', 'mãe ou pai')).toBe('A família diz (mãe ou pai)');
  });

  it('sem relação, o selo não deixa parênteses vazios', () => {
    expect(seloDaOrigem('eu_com_ajuda', null)).toBe('Com apoio');
    expect(seloDaOrigem('familia', null)).toBe('A família diz');
  });

  it('"Eu digo" não existe mais em nenhum selo', () => {
    for (const origem of ['eu', 'eu_com_ajuda', 'familia'] as const) {
      expect(seloDaOrigem(origem, 'mãe ou pai')).not.toMatch(/Eu digo/);
    }
  });
});

describe('nomeDoGrupo (nome acessível, só para leitor de tela)', () => {
  it('a pessoa leva "Resposta de [nome]"; com apoio, o selo vem junto; a família usa o selo', () => {
    expect(nomeDoGrupo('eu', '', 'Bruno')).toBe('Resposta de Bruno');
    expect(nomeDoGrupo('eu_com_ajuda', 'Com apoio de mãe ou pai', 'Theo')).toBe(
      'Resposta de Theo. Com apoio de mãe ou pai',
    );
    expect(nomeDoGrupo('familia', 'A família diz (mãe ou pai)', 'Theo')).toBe(
      'A família diz (mãe ou pai)',
    );
  });

  it('sem nome, cai em "Resposta da pessoa"', () => {
    expect(nomeDoGrupo('eu', '', null)).toBe('Resposta da pessoa');
  });
});

describe('Theo: resposta dele e da mãe lado a lado', () => {
  const perfil = montarPerfil(q, RESPOSTAS_THEO);

  it('N02: a resposta dele e o acréscimo da mãe são duas entradas, a dele primeiro', () => {
    const n02 = item(perfil, 'N02_admiram');
    expect(n02?.titulo).toBe('O que admiram em mim');
    expect(n02?.entradas).toHaveLength(2);
    const [ele, mae] = n02?.entradas ?? [];
    expect(ele).toMatchObject({
      origem: 'eu_com_ajuda',
      e_acrescimo: false,
      selo: 'Com apoio de mãe ou pai',
      nome_grupo: 'Resposta de Theo. Com apoio de mãe ou pai',
      rotulos: ['Minha memória'],
    });
    expect(mae).toMatchObject({
      origem: 'familia',
      e_acrescimo: true,
      selo: 'A família diz (mãe ou pai)',
      nome_grupo: 'A família diz (mãe ou pai)',
      rotulos: ['Outro: "sabe o nome de todas as estações de trem"'],
    });
  });

  it('a resposta dele continua inteira quando a mãe acrescenta (nada é apagado nem fundido)', () => {
    const n03 = item(perfil, 'N03_comunico');
    expect(n03?.entradas[0]?.valores).toEqual(['falando', 'sim_nao']);
    expect(n03?.entradas[0]?.rotulos).toEqual(['Falando', 'Com perguntas de sim ou não']);
    expect(n03?.entradas[1]?.rotulos).toEqual([
      'Outro: "quando fica muito agitado, para de falar e aponta"',
    ]);
  });

  it('"Não sei" dele aparece e a resposta da mãe vem ao lado, com o rótulo da família', () => {
    const s03 = item(perfil, 'S03_dor');
    expect(s03?.entradas).toHaveLength(2);
    expect(s03?.entradas[0]).toMatchObject({ nao_sei: true, rotulos: [TEXTO_NAO_SEI] });
    expect(s03?.entradas[1]?.origem).toBe('familia');
    expect(s03?.entradas[1]?.rotulos).toEqual([
      rotuloDe('S03_dor', 'fico_diferente', 'familia'),
      rotuloDe('S03_dor', 'nao_percebo', 'familia'),
    ]);
  });

  it('rotulo_familia vale para a mãe e rotulo para ele, quando a opção tem os dois', () => {
    const n07 = item(perfil, 'N07_sinais');
    expect(n07?.entradas[1]?.rotulos).toEqual([
      rotuloDe('N07_sinais', 'cobrir', 'familia'),
      rotuloDe('N07_sinais', 'mexer', 'familia'),
    ]);
    const comFamilia = q.perguntas
      .flatMap((p) => p.opcoes)
      .find((o) => o.rotulo_familia && o.rotulo_familia !== o.rotulo);
    expect(comFamilia).toBeDefined();
  });

  it('o texto livre "Outro" dele vira Outro: "trens" ao fim da lista', () => {
    expect(item(perfil, 'N01_gosto')?.entradas[0]?.rotulos).toEqual([
      'Animais e natureza',
      'Jogos e videogame',
      'Outro: "trens"',
    ]);
  });

  it('o recado (texto curto) é exibido como texto puro', () => {
    expect(item(perfil, 'N12_recado')?.entradas[0]?.rotulos).toEqual([
      'Eu gosto de trens. Se o barulho for alto eu preciso sair.',
    ]);
  });

  it('o nome vem na seção "Sobre mim", primeiro item', () => {
    expect(perfil.nome).toBe(THEO.nome);
    const nucleo = perfil.secoes.find((s) => s.id === 'nucleo');
    expect(nucleo?.titulo).toBe('Sobre mim');
    expect(nucleo?.itens[0]).toMatchObject({ pergunta_id: 'A03_nome', titulo: 'Meu nome' });
  });

  it('só as seções ligadas por A07/A08 entram; abertura e dados automáticos nunca', () => {
    expect(idsDeSecoes(perfil)).toEqual(['nucleo', 'escola', 'lazer', 'saude', ID_SECAO_CONDICAO]);
    expect(item(perfil, 'A01_quem_responde')).toBeUndefined();
    expect(item(perfil, 'A11_como_prefere')).toBeUndefined();
    expect(item(perfil, 'X00_quer_saude')).toBeUndefined();
  });

  it('a condição entra porque ele (com a mãe) escolheu "mostrar"', () => {
    expect(perfil.condicao_no_perfil).toBe(true);
    const cond = item(perfil, 'A09_condicao');
    expect(cond?.sensivel).toBe(true);
    expect(cond?.visibilidade_padrao).toEqual([]);
    expect(cond?.entradas[0]?.rotulos).toEqual(['Sou autista']);
  });
});

describe('Bruno: sem diagnóstico no perfil (regra 4)', () => {
  const perfil = montarPerfil(q, RESPOSTAS_BRUNO);

  it('marcou TDAH e dislexia só para adaptar: nada de condição no perfil', () => {
    expect(mostrarCondicao(respostasAtuais(RESPOSTAS_BRUNO))).toBe(false);
    expect(perfil.condicao_no_perfil).toBe(false);
    expect(item(perfil, 'A09_condicao')).toBeUndefined();
    expect(item(perfil, 'X01_diagnostico')).toBeUndefined();
    expect(idsDeSecoes(perfil)).not.toContain(ID_SECAO_CONDICAO);
    expect(idsDeSecoes(perfil)).not.toContain('opcional_sensivel');
  });

  it('nenhum texto do perfil cita TDAH ou dislexia como condição', () => {
    const tudo = JSON.stringify(perfil.secoes.flatMap((s) => s.itens.map((i) => i.entradas)));
    expect(tudo).not.toMatch(/TDAH|[Dd]islexia|tdah/);
  });

  it('todas as respostas são da pessoa, sem selo visível, e há só uma entrada por pergunta', () => {
    const itens = perfil.secoes.flatMap((s) => s.itens);
    expect(itens.length).toBeGreaterThan(20);
    for (const i of itens) {
      expect(i.entradas).toHaveLength(1);
      expect(i.entradas[0]?.origem).toBe('eu');
      expect(i.entradas[0]?.selo).toBe('');
      expect(i.entradas[0]?.nome_grupo).toBe('Resposta de Bruno');
    }
    expect(perfil.nome).toBe(BRUNO.nome);
  });

  it('as seções de estudo, trabalho, saúde e terapia entram; casa e crise não', () => {
    expect(idsDeSecoes(perfil)).toEqual(['nucleo', 'escola', 'trabalho', 'terapia']);
  });

  it('se ele mudar para "mostrar", a condição aparece com as palavras dele', () => {
    const com: RespostaSalva[] = [
      ...RESPOSTAS_BRUNO,
      resposta('A10_mostrar_condicao', ['mostrar'], {
        origem: 'eu',
        criadoEm: '2026-11-19T10:00:00-03:00',
      }),
    ];
    const p = montarPerfil(q, com);
    expect(p.condicao_no_perfil).toBe(true);
    expect(item(p, 'A09_condicao')?.entradas[0]?.rotulos).toEqual(['Tenho TDAH', 'Tenho dislexia']);
  });
});

describe('regra 4: detalhes da condição', () => {
  const base: RespostaSalva[] = [
    resposta('A03_nome', [], { origem: 'eu', texto: 'Ana', criadoEm: '2026-11-01T10:00:00Z' }),
    resposta('A04_faixa', ['adulto'], { origem: 'eu', criadoEm: '2026-11-01T10:00:00Z' }),
    resposta('N12_recado', [], { origem: 'eu', texto: 'Oi', criadoEm: '2026-11-01T10:00:00Z' }),
  ];
  const cond = (valores: string[], origem: 'eu' | 'familia' = 'eu') =>
    resposta('A09_condicao', valores, { origem, criadoEm: '2026-11-01T10:01:00Z' });
  const mostrar = resposta('A10_mostrar_condicao', ['mostrar'], {
    origem: 'eu',
    criadoEm: '2026-11-01T10:02:00Z',
  });

  it('sem A10 respondida, a condição não aparece', () => {
    expect(montarPerfil(q, [...base, cond(['autismo'])]).condicao_no_perfil).toBe(false);
  });

  it('A10 "Não sei" ou "Pular" não libera a condição', () => {
    const naoSei = resposta('A10_mostrar_condicao', [], {
      origem: 'eu',
      naoSei: true,
      criadoEm: '2026-11-01T10:02:00Z',
    });
    expect(montarPerfil(q, [...base, cond(['autismo']), naoSei]).condicao_no_perfil).toBe(false);
  });

  it('"Prefiro não dizer" nunca vai ao perfil, nem com "mostrar"', () => {
    const p = montarPerfil(q, [...base, cond(['prefiro_nao_dizer']), mostrar]);
    expect(p.condicao_no_perfil).toBe(false);
  });

  it('com "mostrar", a condição vai na seção própria, depois de todas as outras', () => {
    const p = montarPerfil(q, [...base, cond(['autismo']), mostrar]);
    expect(idsDeSecoes(p)).toEqual(['nucleo', ID_SECAO_CONDICAO]);
  });

  it('um caminho só (D15): o questionário não tem outra pergunta de diagnóstico além de A09', () => {
    const outras = q.perguntas.filter(
      (p) => p.id !== 'A09_condicao' && /diagn[oó]stico/i.test(`${p.id} ${p.texto_eu}`),
    );
    expect(outras.map((p) => p.id)).toEqual([]);
  });
});

describe('nunca mescla (regra 3)', () => {
  it('pessoa e família com a MESMA resposta continuam sendo duas entradas', () => {
    const p = montarPerfil(q, [
      resposta('A03_nome', [], { origem: 'eu', texto: 'Lia', criadoEm: '2026-11-01T10:00:00Z' }),
      resposta('N06_mudanca', ['muito'], { origem: 'eu', criadoEm: '2026-11-01T10:01:00Z' }),
      resposta('N06_mudanca', ['muito'], {
        origem: 'familia',
        relacao: 'avo',
        criadoEm: '2026-11-01T10:02:00Z',
      }),
    ]);
    const n06 = item(p, 'N06_mudanca');
    expect(n06?.entradas.map((e) => e.selo)).toEqual(['', 'A família diz (avó ou avô)']);
  });

  it('respostas divergentes: cada uma com seu selo e nenhuma some', () => {
    const p = montarPerfil(q, [
      resposta('N06_mudanca', ['tranquilo'], { origem: 'eu', criadoEm: '2026-11-01T10:01:00Z' }),
      resposta('N06_mudanca', ['muito'], {
        origem: 'familia',
        relacao: 'mae_pai',
        criadoEm: '2026-11-01T09:00:00Z',
      }),
    ]);
    const entradas = item(p, 'N06_mudanca')?.entradas ?? [];
    expect(entradas.map((e) => e.valores)).toEqual([['tranquilo'], ['muito']]);
  });

  it('a pessoa vem antes da família mesmo que a família tenha respondido primeiro', () => {
    const p = montarPerfil(q, [
      resposta('N06_mudanca', ['muito'], { origem: 'familia', criadoEm: '2026-11-01T08:00:00Z' }),
      resposta('N06_mudanca', ['tranquilo'], { origem: 'eu', criadoEm: '2026-11-01T12:00:00Z' }),
    ]);
    expect(item(p, 'N06_mudanca')?.entradas.map((e) => e.origem)).toEqual(['eu', 'familia']);
  });

  it('a mesma autoria que responde de novo substitui a anterior (vale a mais recente)', () => {
    const p = montarPerfil(q, [
      resposta('N06_mudanca', ['muito'], { origem: 'eu', criadoEm: '2026-11-01T10:00:00Z' }),
      resposta('N06_mudanca', ['um_pouco'], { origem: 'eu', criadoEm: '2026-11-02T10:00:00Z' }),
    ]);
    const entradas = item(p, 'N06_mudanca')?.entradas ?? [];
    expect(entradas).toHaveLength(1);
    expect(entradas[0]?.valores).toEqual(['um_pouco']);
  });

  it('"Pular" sem nada não vira entrada', () => {
    const p = montarPerfil(q, [
      resposta('N06_mudanca', [], { origem: 'eu', criadoEm: '2026-11-01T10:00:00Z' }),
    ]);
    expect(item(p, 'N06_mudanca')).toBeUndefined();
  });

  it('seção cujo contexto não foi marcado em A07/A08 não aparece, mesmo com respostas guardadas', () => {
    const p = montarPerfil(q, [
      resposta('A07_contextos_fazer', ['nenhum'], {
        origem: 'eu',
        criadoEm: '2026-11-01T10:00:00Z',
      }),
      resposta('E01_sentar', ['frente'], { origem: 'eu', criadoEm: '2026-11-01T10:01:00Z' }),
    ]);
    expect(item(p, 'E01_sentar')).toBeUndefined();
  });

  it('sem relação informada, usa a de A02 (e a pessoa sozinha nunca leva relação)', () => {
    const p = montarPerfil(q, [
      resposta('A02_relacao_ajudante', ['irmao'], {
        origem: 'familia',
        criadoEm: '2026-11-01T10:00:00Z',
      }),
      resposta('N06_mudanca', ['muito'], { origem: 'familia', criadoEm: '2026-11-01T10:01:00Z' }),
      resposta('N06_mudanca', ['tranquilo'], { origem: 'eu', criadoEm: '2026-11-01T10:02:00Z' }),
    ]);
    const [eu, fam] = item(p, 'N06_mudanca')?.entradas ?? [];
    expect(eu?.relacao).toBeNull();
    expect(fam?.selo).toBe('A família diz (irmã ou irmão)');
  });
});

describe('fixtures + presets', () => {
  it('Theo recebe o preset de criança', () => {
    const r = calcularPrefs(respostasAtuais(RESPOSTAS_THEO));
    expect(r.presets).toEqual(['padrao', 'crianca', 'autismo']);
    expect(r.prefs).toMatchObject({ modoLeitura: 'figuras', ouvirAuto: true, fonte: 'grande' });
    expect(r.apoios.contadorSempreVisivel).toBe(true);
  });

  it('Bruno: TDAH + dislexia combinados, mas a preferência dele por seguir sem pausas vence', () => {
    const r = calcularPrefs(respostasAtuais(RESPOSTAS_BRUNO));
    expect(r.presets).toEqual(['padrao', 'tdah', 'dislexia']);
    expect(r.prefs).toMatchObject({ modoLeitura: 'ouvir', fonte: 'grande', textoCurto: true });
    expect(r.prefs.pausaACada).toBeNull();
    expect(r.explicitas).toEqual(['pausaACada']);
  });
});
