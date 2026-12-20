// Testes do que o cartão de apresentação tira das respostas (S37a). Dados só fictícios: Theo e Bruno.
import { describe, expect, it } from 'vitest';
import { RESPOSTAS_BRUNO, RESPOSTAS_THEO } from '../../engine/fixtures';
import { montarPerfil, respostasAtuais } from '../../engine/perfil';
import type { RespostaSalva } from '../../engine/tipos';
import { QUESTIONARIO } from '../questionario/dados';
import {
  BLOCOS_DO_CARTAO,
  blocosDoCartao,
  bolhasDePerguntas,
  linhaDeContexto,
  souAssim,
} from './cabecalho';

const THEO = montarPerfil(QUESTIONARIO, RESPOSTAS_THEO);
const BRUNO = montarPerfil(QUESTIONARIO, RESPOSTAS_BRUNO);

function resposta(extra: Partial<RespostaSalva> & { pergunta_id: string }): RespostaSalva {
  return {
    valores: [],
    origem: 'eu',
    criado_em: '2026-11-20T10:00:00Z',
    ...extra,
  };
}

describe('linhaDeContexto', () => {
  it('Theo: faixa e quem montou, sem diagnóstico', () => {
    const linha = linhaDeContexto(QUESTIONARIO, respostasAtuais(RESPOSTAS_THEO));
    expect(linha).toMatch(/^Até 11 anos · Montado com ajuda \(mãe ou pai\)$/);
    expect(linha).not.toMatch(/autis|diagn[oó]stico|condi[cç][aã]o/i);
  });

  it('Bruno: adulto, montado por ele mesmo', () => {
    const linha = linhaDeContexto(QUESTIONARIO, respostasAtuais(RESPOSTAS_BRUNO));
    expect(linha).toBe('18 anos ou mais · Montado pela própria pessoa');
  });

  it('família respondendo: "Montado pela família (relação)"', () => {
    const r = respostasAtuais([
      resposta({ pergunta_id: 'A01_quem_responde', valores: ['familia'] }),
      resposta({ pergunta_id: 'A02_relacao_ajudante', valores: ['avo'] }),
      resposta({ pergunta_id: 'A04_faixa', valores: ['adolescente'] }),
    ]);
    expect(linhaDeContexto(QUESTIONARIO, r)).toBe(
      '12 a 17 anos · Montado pela família (avó ou avô)',
    );
  });

  it('sem nenhuma resposta, não inventa linha', () => {
    expect(linhaDeContexto(QUESTIONARIO, {})).toBeNull();
  });
});

describe('souAssim', () => {
  it('usa o recado (N12) que a pessoa escreveu, com o selo da origem', () => {
    expect(souAssim(THEO.secoes)).toEqual({
      texto: expect.stringContaining('Eu gosto de trens'),
      selo: 'Com apoio de mãe ou pai',
      nomeGrupo: 'Resposta de Theo. Com apoio de mãe ou pai',
    });
    // Bruno sozinho: sem selo visível, mas com a origem para o leitor de tela
    expect(souAssim(BRUNO.secoes)?.selo).toBe('');
    expect(souAssim(BRUNO.secoes)?.nomeGrupo).toBe('Resposta de Bruno');
  });

  it('recado só da família não vira "Sou assim:" (continua na seção, com o selo)', () => {
    const so = montarPerfil(QUESTIONARIO, [
      resposta({ pergunta_id: 'A03_nome', texto_outro: 'Theo' }),
      resposta({ pergunta_id: 'A02_relacao_ajudante', valores: ['mae_pai'] }),
      resposta({ pergunta_id: 'N12_recado', texto_outro: 'Ele gosta de trens', origem: 'familia' }),
    ]);
    expect(so.secoes.flatMap((s) => s.itens).some((i) => i.pergunta_id === 'N12_recado')).toBe(
      true,
    );
    expect(souAssim(so.secoes)).toBeNull();
  });

  it('sem recado, não mostra nada', () => {
    expect(souAssim([])).toBeNull();
  });
});

const IDS_AJUDA = BLOCOS_DO_CARTAO.find((b) => b.id === 'ajuda')?.perguntas ?? [];
const bolhasDoQueMeAjuda = (...args: [typeof QUESTIONARIO, typeof THEO.secoes, string | null]) =>
  bolhasDePerguntas(...args, IDS_AJUDA);

describe('bolhasDePerguntas (bloco "O que me ajuda")', () => {
  it('Theo: bolhas com pictograma e rótulo curto, num grupo com o selo de quem disse', () => {
    const grupos = bolhasDoQueMeAjuda(QUESTIONARIO, THEO.secoes, 'Theo');
    expect(grupos.length).toBeGreaterThanOrEqual(1);
    const [primeiro] = grupos;
    expect(primeiro?.origem).not.toBe('familia');
    expect(primeiro?.selo).toBe('Com apoio de mãe ou pai');
    expect(primeiro?.nomeGrupo).toBe('Resposta de Theo. Com apoio de mãe ou pai');
    const rotulos = primeiro?.bolhas.map((b) => b.rotulo) ?? [];
    expect(rotulos).toContain('Fone abafador');
    for (const b of primeiro?.bolhas ?? []) {
      expect(b.figura).toMatch(/^\/pictogramas\/[a-z0-9-]+\.png$/);
    }
  });

  it('a família fica em grupo próprio, depois da pessoa, nunca misturada (regra 3)', () => {
    const familia = resposta({
      pergunta_id: 'N08_acalma',
      valores: ['respirar'],
      origem: 'familia',
      ajudante_relacao: 'mae_pai',
    });
    const perfil = montarPerfil(QUESTIONARIO, [...RESPOSTAS_THEO, familia]);
    const grupos = bolhasDoQueMeAjuda(QUESTIONARIO, perfil.secoes, 'Theo');
    expect(grupos.map((g) => g.origem)).toEqual(['eu_com_ajuda', 'familia']);
    expect(grupos[1]?.selo).toBe('A família diz (mãe ou pai)');
    expect(grupos[1]?.bolhas.map((b) => b.chave)).toEqual(['N08_acalma:respirar']);
    expect(grupos[0]?.bolhas.some((b) => b.chave === 'N08_acalma:respirar')).toBe(false);
  });

  it('Bruno sozinho: grupo sem selo visível, com o nome acessível "Resposta de Bruno"', () => {
    const grupos = bolhasDoQueMeAjuda(QUESTIONARIO, BRUNO.secoes, 'Bruno');
    expect(grupos).toHaveLength(1);
    expect(grupos[0]?.selo).toBe('');
    expect(grupos[0]?.nomeGrupo).toBe('Resposta de Bruno');
  });

  it('sem as perguntas de ajuda, nenhum grupo', () => {
    expect(bolhasDoQueMeAjuda(QUESTIONARIO, [], null)).toEqual([]);
  });

  it('recebe a lista de ids: só as perguntas pedidas entram, na ordem pedida', () => {
    const grupos = bolhasDePerguntas(QUESTIONARIO, THEO.secoes, 'Theo', ['N09_nao_ajuda']);
    const chaves = grupos.flatMap((g) => g.bolhas.map((b) => b.chave));
    expect(chaves).toEqual(['N09_nao_ajuda:perguntas', 'N09_nao_ajuda:falar_alto']);
  });

  it('texto livre vira bolha sem pictograma; a família fica em grupo próprio (regra 3)', () => {
    const grupos = bolhasDePerguntas(QUESTIONARIO, THEO.secoes, 'Theo', ['N03_comunico']);
    expect(grupos.map((g) => g.selo)).toEqual([
      'Com apoio de mãe ou pai',
      'A família diz (mãe ou pai)',
    ]);
    const livre = grupos[1]?.bolhas.find((b) => b.livre);
    expect(livre?.rotulo).toBe('quando fica muito agitado, para de falar e aponta');
    expect(livre?.figura).toBeNull();
    expect(grupos[0]?.bolhas.some((b) => b.livre)).toBe(false);
  });

  it('pergunta de texto (app ou prancha) leva o título curto na bolha', () => {
    const secoes = montarPerfil(QUESTIONARIO, [
      resposta({ pergunta_id: 'A03_nome', texto_outro: 'Theo' }),
      resposta({ pergunta_id: 'N03_comunico', valores: ['figuras'] }),
      resposta({ pergunta_id: 'N03a_caa', texto_outro: 'Prancha de figuras' }),
    ]).secoes;
    const grupos = bolhasDePerguntas(QUESTIONARIO, secoes, 'Theo', ['N03a_caa']);
    expect(grupos[0]?.bolhas.map((b) => b.rotulo)).toEqual([
      'Meu app ou prancha: Prancha de figuras',
    ]);
  });
});

describe('blocosDoCartao', () => {
  it('Theo: os três blocos, nesta ordem, cada um com o selo de origem', () => {
    const blocos = blocosDoCartao(QUESTIONARIO, THEO.secoes, 'Theo');
    expect(blocos.map((b) => b.id)).toEqual(['comunico', 'ajuda', 'evite']);
    for (const b of blocos) {
      expect(b.grupos[0]?.selo).toBe('Com apoio de mãe ou pai');
    }
    const comunico = blocos[0]?.grupos.flatMap((g) => g.bolhas.map((x) => x.chave)) ?? [];
    expect(comunico).toContain('N03_comunico:falando');
    expect(comunico).toContain('N10_pedir_ajuda:nao_consigo');
    const evite = blocos[2]?.grupos[0]?.bolhas.map((x) => x.chave) ?? [];
    expect(evite.slice(0, 2)).toEqual(['N09_nao_ajuda:perguntas', 'N09_nao_ajuda:falar_alto']);
  });

  it('bloco sem resposta não aparece; sem nenhuma resposta, lista vazia', () => {
    const so = montarPerfil(QUESTIONARIO, [
      resposta({ pergunta_id: 'N09_nao_ajuda', valores: ['perguntas'] }),
    ]);
    expect(blocosDoCartao(QUESTIONARIO, so.secoes, null).map((b) => b.id)).toEqual(['evite']);
    expect(blocosDoCartao(QUESTIONARIO, [], null)).toEqual([]);
  });
});
