import { describe, expect, it } from 'vitest';
import { alternarSelecao } from './selecao';
import type { OpcaoUi } from './tipos-ui';

const opcoes: OpcaoUi[] = [
  { valor: 'a', rotulo: 'A' },
  { valor: 'b', rotulo: 'B' },
  { valor: 'c', rotulo: 'C' },
  { valor: 'nada', rotulo: 'Prefiro não dizer', exclusiva: true },
];

describe('alternarSelecao', () => {
  it('marca e desmarca opções comuns, na ordem das opções', () => {
    expect(alternarSelecao(opcoes, ['c'], 'a', true)).toEqual(['a', 'c']);
    expect(alternarSelecao(opcoes, ['a', 'c'], 'a', false)).toEqual(['c']);
  });

  it('marcar a exclusiva deixa só ela', () => {
    expect(alternarSelecao(opcoes, ['a', 'b'], 'nada', true)).toEqual(['nada']);
  });

  it('marcar outra opção tira a exclusiva', () => {
    expect(alternarSelecao(opcoes, ['nada'], 'b', true)).toEqual(['b']);
  });

  it('valor desconhecido não muda nada', () => {
    expect(alternarSelecao(opcoes, ['a'], 'x', true)).toEqual(['a']);
  });
});
