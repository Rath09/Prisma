import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { rotas } from '../../app/routes';
import { TEXTOS_CREDITOS } from './textos-creditos';

const PROIBIDAS = [
  'portador',
  'sofre de',
  'grau leve',
  'grau severo',
  'birra',
  'comportamento-problema',
  'sintomas',
  'normal',
];

function abrir(caminho: string) {
  const roteador = createMemoryRouter(rotas, { initialEntries: [caminho] });
  return render(<RouterProvider router={roteador} />);
}

describe('/creditos', () => {
  it('abre sem login, com a licença, o governo, o autor e a privacidade', () => {
    abrir('/creditos');
    expect(screen.getByRole('heading', { level: 1, name: 'Créditos e privacidade' })).toBeDefined();
    const texto = document.body.textContent ?? '';
    expect(texto).toContain('CC BY-NC-SA');
    expect(texto).toContain('Governo de Aragão');
    expect(texto).toContain('Sergio Palao');
    expect(screen.getByRole('heading', { level: 2, name: 'Privacidade' })).toBeDefined();
  });

  it('mantém os rodapés de ajuda e o link para a própria página', () => {
    abrir('/creditos');
    expect(screen.getByText('Precisa de ajuda agora?')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Créditos e privacidade' })).toHaveAttribute(
      'href',
      '/creditos',
    );
  });

  it('links externos abrem em outra aba com rel seguro', () => {
    abrir('/creditos');
    const arasaac = screen.getByRole('link', { name: /Conheça o ARASAAC/ });
    expect(arasaac).toHaveAttribute('target', '_blank');
    expect(arasaac.getAttribute('rel')).toContain('noopener');
  });

  it('o texto não usa nenhuma palavra da lista proibida', () => {
    const tudo = JSON.stringify(TEXTOS_CREDITOS).toLowerCase();
    for (const p of PROIBIDAS) expect(tudo).not.toContain(p);
  });
});
