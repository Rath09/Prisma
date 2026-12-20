// Avisos do app em chips (S39): "Demonstração. Os dados são fictícios." vai para a faixa do topo quando ela
// existe e, fora do app, aparece no lugar onde foi posto. O ícone ⓘ é enfeite.
import { afterEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AvisoDemonstracao, ChipAviso, ID_AVISOS_APP } from './Avisos';

afterEach(() => {
  document.getElementById(ID_AVISOS_APP)?.remove();
});

describe('Chips de aviso', () => {
  it('o chip tem papel de nota, texto curto e ícone escondido do leitor de tela', () => {
    render(<ChipAviso>Teste sem conta. Ele some ao sair.</ChipAviso>);
    const nota = screen.getByRole('note');
    expect(nota.textContent).toBe('Teste sem conta. Ele some ao sair.');
    expect(nota.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('fora do app, a demonstração aparece onde foi posta', () => {
    const { container } = render(<AvisoDemonstracao />);
    expect(screen.getByRole('note').textContent).toBe('Demonstração. Os dados são fictícios.');
    expect(container.contains(screen.getByRole('note'))).toBe(true);
  });

  it('dentro do app, a demonstração vai para a faixa de avisos do topo, junto do outro chip', () => {
    const faixa = document.createElement('div');
    faixa.id = ID_AVISOS_APP;
    document.body.appendChild(faixa);
    const { container } = render(<AvisoDemonstracao />);
    expect(container.querySelector('[role="note"]')).toBeNull();
    expect(faixa.querySelector('[role="note"]')?.textContent).toBe(
      'Demonstração. Os dados são fictícios.',
    );
  });
});
