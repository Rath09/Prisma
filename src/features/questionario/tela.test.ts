import { describe, expect, it } from 'vitest';
import type { Respostas } from '../../engine/tipos';
import { QUESTIONARIO as q } from './dados';
import {
  passouDeA09,
  perguntaInicial,
  presetLiberadoAoAbrir,
  respostaNaTela,
  valorPreMarcado,
} from './tela';

const un = (v: string) => ({ valores: [v] });
const pergunta = (id: string) => {
  const p = q.perguntas.find((x) => x.id === id);
  if (!p) throw new Error(`sem ${id}`);
  return p;
};

/** Rascunho feito na ordem antiga: tudo respondido até A09, A11–A13 ainda não. */
const rascunhoAntigo: Respostas = {
  A01_quem_responde: un('eu'),
  A03_nome: { valores: [], texto_outro: 'Bruno' },
  A04_faixa: un('adulto'),
  A07_contextos_fazer: { valores: ['trabalho'] },
  A08_contextos_cuidado: { valores: ['nenhum'] },
  A09_condicao: { valores: ['dislexia'] },
};

describe('perguntaInicial (retomar rascunho)', () => {
  it('sem posição salva abre na primeira pergunta da abertura', () => {
    expect(perguntaInicial(q, 'abertura', {}, null)?.id).toBe('A01_quem_responde');
  });

  it('rascunho antigo parado em A10: abre em A11, a primeira não respondida antes dele', () => {
    expect(perguntaInicial(q, 'abertura', rascunhoAntigo, 'A10_mostrar_condicao')?.id).toBe(
      'A11_como_prefere',
    );
  });

  it('A11 pulada conta como respondida: o próximo buraco é A12', () => {
    const r: Respostas = { ...rascunhoAntigo, A11_como_prefere: { valores: [], pulou: true } };
    expect(perguntaInicial(q, 'abertura', r, 'A10_mostrar_condicao')?.id).toBe('A12_texto');
  });

  it('rascunho completo (ou sem buracos antes da posição salva) abre onde parou', () => {
    const r: Respostas = {
      ...rascunhoAntigo,
      A11_como_prefere: un('ler'),
      A12_texto: un('completo'),
      A13_ritmo: un('tudo_bem'),
    };
    expect(perguntaInicial(q, 'abertura', r, 'A09_condicao')?.id).toBe('A09_condicao');
    expect(perguntaInicial(q, 'abertura', {}, 'A01_quem_responde')?.id).toBe('A01_quem_responde');
  });

  it('o questionário (núcleo) não reabre buracos: abre onde parou', () => {
    expect(perguntaInicial(q, 'questionario', rascunhoAntigo, 'N03_comunico')?.id).toBe(
      'N03_comunico',
    );
  });

  it('nenhuma resposta é tirada do rascunho', () => {
    const antes = JSON.stringify(rascunhoAntigo);
    perguntaInicial(q, 'abertura', rascunhoAntigo, 'A10_mostrar_condicao');
    expect(JSON.stringify(rascunhoAntigo)).toBe(antes);
  });
});

describe('presetLiberadoAoAbrir', () => {
  it('perfil novo e perguntas antes de A09: não', () => {
    expect(presetLiberadoAoAbrir(q, 'A01_quem_responde', {})).toBe(false);
    expect(presetLiberadoAoAbrir(q, 'A04_faixa', { A04_faixa: un('adulto') })).toBe(false);
  });

  it('em A09 mesmo já marcada (toque salvo na hora): ainda não', () => {
    expect(presetLiberadoAoAbrir(q, 'A09_condicao', rascunhoAntigo)).toBe(false);
  });

  it('depois de A09: sim', () => {
    expect(passouDeA09(q, 'A10_mostrar_condicao')).toBe(true);
    expect(presetLiberadoAoAbrir(q, 'A10_mostrar_condicao', rascunhoAntigo)).toBe(true);
  });

  it('rascunho antigo (A09 respondida, aberto em A11, que agora vem antes): sim', () => {
    expect(passouDeA09(q, 'A11_como_prefere')).toBe(false);
    expect(presetLiberadoAoAbrir(q, 'A11_como_prefere', rascunhoAntigo)).toBe(true);
  });
});

describe('pré-marcação de A11–A13', () => {
  const prefs = {
    modoLeitura: 'ouvir',
    ouvirAuto: true,
    textoCurto: true,
    pictogramas: 'todas',
    fonte: 'grande',
    pausaACada: 5,
    textoLivre: 'opcional',
  } as const;

  it('sem preset (A11–A13 antes de A09) não vêm marcadas: Continuar não escolhe por ninguém', () => {
    for (const id of ['A11_como_prefere', 'A12_texto', 'A13_ritmo']) {
      expect(valorPreMarcado(pergunta(id), prefs, false)).toBeNull();
      expect(respostaNaTela(pergunta(id), undefined, prefs, false).valores).toEqual([]);
    }
  });

  it('com preset mostram o que o preset escolheu', () => {
    expect(valorPreMarcado(pergunta('A11_como_prefere'), prefs, true)).toBe('ouvir');
    expect(valorPreMarcado(pergunta('A12_texto'), prefs, true)).toBe('curto');
    expect(valorPreMarcado(pergunta('A13_ritmo'), prefs, true)).toBe('com_pausas');
  });

  it('A10 mantém o valor padrão mesmo sem preset', () => {
    expect(valorPreMarcado(pergunta('A10_mostrar_condicao'), prefs, false)).toBe('so_adaptar');
  });
});
