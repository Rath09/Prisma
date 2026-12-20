// Ícone de linha no título de cada seção (S39): enfeite, escondido do leitor de tela, um desenho por
// seção conhecida e um desenho padrão para as que ainda não têm.
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { IconeSecao } from './IconeSecao';

function desenho(id: string): string {
  const { container } = render(<IconeSecao id={id} />);
  return container.querySelector('svg')?.innerHTML ?? '';
}

describe('IconeSecao', () => {
  it('é enfeite: o círculo fica escondido do leitor de tela e não leva texto', () => {
    const { container } = render(<IconeSecao id="escola" />);
    const roda = container.querySelector('.secao-perfil-icone');
    expect(roda?.getAttribute('aria-hidden')).toBe('true');
    expect(roda?.textContent).toBe('');
  });

  it('cada seção do questionário tem um desenho próprio', () => {
    const ids = [
      'nucleo',
      'escola',
      'trabalho',
      'lazer',
      'saude',
      'terapia',
      'casa',
      'crise',
      'opcional_sensivel',
    ];
    const desenhos = ids.map(desenho);
    expect(new Set(desenhos).size).toBe(ids.length);
    for (const d of desenhos) expect(d).not.toBe('');
  });

  it('seção desconhecida ganha o desenho de página, sem quebrar', () => {
    expect(desenho('secao-nova')).not.toBe('');
    expect(desenho('secao-nova')).toBe(desenho('outra-secao-nova'));
  });
});
