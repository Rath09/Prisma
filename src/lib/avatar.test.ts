import { describe, expect, it } from 'vitest';
import {
  AVATAR_PADRAO,
  CORDOES_AVATAR,
  CORES_AVATAR,
  COR_DO_AVATAR,
  COR_DO_CORDAO,
  FIGURAS_AVATAR,
  caminhoFigura,
  comCordao,
  iniciaisDoNome,
  lerAvatar,
  rotuloDoAvatar,
  sugerirCordao,
} from './avatar';

describe('lerAvatar', () => {
  it('lê iniciais e figura válidas, com a cor', () => {
    expect(lerAvatar({ tipo: 'iniciais', cor: 'roxo' })).toEqual({ tipo: 'iniciais', cor: 'roxo' });
    expect(lerAvatar({ tipo: 'figura', figura: 'trem', cor: 'laranja' })).toEqual({
      tipo: 'figura',
      figura: 'trem',
      cor: 'laranja',
    });
  });

  it('aceita todas as cores e todas as figuras que o banco aceita', () => {
    for (const cor of CORES_AVATAR)
      expect(lerAvatar({ tipo: 'iniciais', cor })).toMatchObject({ cor });
    for (const figura of FIGURAS_AVATAR) {
      expect(lerAvatar({ tipo: 'figura', figura, cor: 'verde' })).toMatchObject({ figura });
    }
  });

  it('tem uma cor em hexadecimal para cada cor', () => {
    for (const cor of CORES_AVATAR) expect(COR_DO_AVATAR[cor]).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('qualquer coisa fora da forma volta ao padrão (iniciais azul)', () => {
    for (const ruim of [null, undefined, 'azul', 7, [], {}, { tipo: 'foto', url: 'x' }]) {
      expect(lerAvatar(ruim)).toEqual(AVATAR_PADRAO);
    }
  });

  it('cor desconhecida usa o azul; figura desconhecida vira iniciais', () => {
    expect(lerAvatar({ tipo: 'iniciais', cor: 'vermelho' })).toEqual(AVATAR_PADRAO);
    expect(lerAvatar({ tipo: 'figura', figura: 'trem', cor: '#fff' })).toEqual({
      tipo: 'figura',
      figura: 'trem',
      cor: 'azul',
    });
    expect(lerAvatar({ tipo: 'figura', figura: 'dragao', cor: 'rosa' })).toEqual({
      tipo: 'iniciais',
      cor: 'rosa',
    });
  });
});

describe('lerAvatar com cordão (D35)', () => {
  it('sem a chave cordao: sem cordão (a chave nem aparece)', () => {
    const a = lerAvatar({ tipo: 'iniciais', cor: 'roxo' });
    expect(a).toEqual({ tipo: 'iniciais', cor: 'roxo' });
    expect('cordao' in a).toBe(false);
  });

  it('aceita os 8 cordões, com iniciais e com figura', () => {
    expect(CORDOES_AVATAR).toEqual([
      'girassol',
      'azul',
      'roxo',
      'amarelo',
      'vermelho',
      'verde',
      'laranja',
      'rosa',
    ]);
    for (const cordao of CORDOES_AVATAR) {
      expect(lerAvatar({ tipo: 'iniciais', cor: 'verde', cordao })).toEqual({
        tipo: 'iniciais',
        cor: 'verde',
        cordao,
      });
      expect(lerAvatar({ tipo: 'figura', figura: 'trem', cor: 'azul', cordao })).toEqual({
        tipo: 'figura',
        figura: 'trem',
        cor: 'azul',
        cordao,
      });
      expect(COR_DO_CORDAO[cordao]).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('cordão inválido vira sem cordão, sem estragar o resto', () => {
    for (const ruim of ['nenhum', 'preto', 'Azul', '', 3, null, true, ['azul'], { cor: 'azul' }]) {
      expect(lerAvatar({ tipo: 'figura', figura: 'musica', cor: 'rosa', cordao: ruim })).toEqual({
        tipo: 'figura',
        figura: 'musica',
        cor: 'rosa',
      });
    }
    // avatar todo errado, mesmo com cordão válido, volta ao padrão... com o cordão que veio
    expect(lerAvatar({ cordao: 'azul' })).toEqual({ ...AVATAR_PADRAO, cordao: 'azul' });
  });

  it('comCordao põe, troca e tira (tirar apaga a chave)', () => {
    const base = { tipo: 'figura', figura: 'trem', cor: 'azul' } as const;
    expect(comCordao(base, 'rosa')).toEqual({ ...base, cordao: 'rosa' });
    expect(comCordao({ ...base, cordao: 'rosa' }, 'azul')).toEqual({ ...base, cordao: 'azul' });
    const sem = comCordao({ ...base, cordao: 'rosa' }, null);
    expect(sem).toEqual(base);
    expect('cordao' in sem).toBe(false);
  });
});

describe('sugerirCordao pela A09 (D35)', () => {
  it('uma condição com cordão próprio: autismo azul, TDAH laranja, deficiência intelectual amarelo', () => {
    expect(sugerirCordao(['autismo'])).toBe('azul');
    expect(sugerirCordao(['tdah'])).toBe('laranja');
    expect(sugerirCordao(['deficiencia_intelectual'])).toBe('amarelo');
  });

  it('outra condição, ou mais de uma: girassol', () => {
    expect(sugerirCordao(['dislexia'])).toBe('girassol');
    expect(sugerirCordao(['deficiencia_visual'])).toBe('girassol');
    expect(sugerirCordao(['outra'])).toBe('girassol');
    expect(sugerirCordao(['tdah', 'dislexia'])).toBe('girassol');
    expect(sugerirCordao(['autismo', 'tdah'])).toBe('girassol');
  });

  it('nada marcado ou só "Prefiro não dizer": sem sugestão', () => {
    expect(sugerirCordao([])).toBeNull();
    expect(sugerirCordao(['prefiro_nao_dizer'])).toBeNull();
    expect(sugerirCordao(['autismo', 'prefiro_nao_dizer'])).toBe('azul');
    expect(sugerirCordao(['autismo', 'autismo'])).toBe('azul');
  });
});

describe('iniciaisDoNome', () => {
  it('nome de uma palavra: as duas primeiras letras', () => {
    expect(iniciaisDoNome('Bruno')).toBe('BR');
    expect(iniciaisDoNome('theo')).toBe('TH');
    expect(iniciaisDoNome('Li')).toBe('LI');
  });

  it('duas ou mais palavras: primeira da primeira e da última', () => {
    expect(iniciaisDoNome('Ana Souza')).toBe('AS');
    expect(iniciaisDoNome('João Pedro da Silva Costa')).toBe('JC');
  });

  it('ignora "de", "da", "do", "dos", "das" e "e" no fim', () => {
    expect(iniciaisDoNome('Maria da Silva')).toBe('MS');
    expect(iniciaisDoNome('Maria de')).toBe('MA');
  });

  it('ignora o que está entre parênteses (a cópia de demonstração)', () => {
    expect(iniciaisDoNome('Theo (demonstração)')).toBe('TH');
    expect(iniciaisDoNome('Bruno Rocha (demonstração)')).toBe('BR');
  });

  it('respeita acento e maiúscula do português', () => {
    expect(iniciaisDoNome('érica álvares')).toBe('ÉÁ');
  });

  it('nome vazio, nulo ou sem letra: texto vazio', () => {
    expect(iniciaisDoNome('')).toBe('');
    expect(iniciaisDoNome(null)).toBe('');
    expect(iniciaisDoNome(undefined)).toBe('');
    expect(iniciaisDoNome('  123 ')).toBe('');
  });
});

describe('caminhoFigura e rotuloDoAvatar', () => {
  it('a figura aponta para o pictograma de mesmo nome', () => {
    expect(caminhoFigura('trem')).toBe('/pictogramas/trem.png');
  });

  it('o rótulo diz de quem é o avatar', () => {
    expect(rotuloDoAvatar('Theo')).toBe('Avatar de Theo');
    expect(rotuloDoAvatar(null)).toBe('Avatar');
  });
});
