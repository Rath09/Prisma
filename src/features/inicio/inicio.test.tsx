// Testes da página inicial (S37b): cartão-herói com os mesmos textos e a mesma ordem de botões.
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { APP_NAME } from '../../app/constantes';
import { Inicio } from './Inicio';

const sessao = vi.hoisted(() => ({ logado: false }));

vi.mock('../../lib/supabase', () => ({ supabaseConfigurado: true, getSupabase: () => ({}) }));
vi.mock('../../app/sessao', () => ({ useSessao: () => ({ logado: sessao.logado }) }));

function montar() {
  render(
    <MemoryRouter>
      <Inicio />
    </MemoryRouter>,
  );
}

describe('página inicial', () => {
  it('o herói junta o esquilo com o balão, título, frase de apoio e os botões, na ordem de sempre', () => {
    sessao.logado = false;
    montar();
    const heroi = screen.getByRole('region', { name: APP_NAME });
    // O esquilo é enfeite (alt vazio): quem fala é o texto do balão.
    expect(heroi.querySelector('.balao-linha img.mascote')).toHaveAttribute('alt', '');
    expect(within(heroi).queryByRole('img')).toBeNull();
    expect(heroi.querySelector('.balao')?.textContent).toBe(
      'Monte um perfil para contar quem você é e do que precisa.',
    );
    expect(within(heroi).getByRole('heading', { level: 1, name: APP_NAME })).toBeVisible();
    expect(
      within(heroi).getByText(
        'Pode ser o seu ou o de alguém da família. Você escolhe quem vê cada parte do perfil.',
      ),
    ).toBeVisible();
    expect(
      within(heroi)
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual(['Começar', 'Entrar', 'Ver demonstração']);
    expect(within(heroi).getByRole('link', { name: 'Ver demonstração' })).toHaveAttribute(
      'href',
      '/demonstracao',
    );
  });

  it('com sessão aberta, o segundo botão é "Meus perfis"', () => {
    sessao.logado = true;
    montar();
    const heroi = screen.getByRole('region', { name: APP_NAME });
    expect(
      within(heroi)
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual(['Começar', 'Meus perfis', 'Ver demonstração']);
  });

  it('as três vantagens continuam depois do cartão e a linha de construção não aparece', () => {
    montar();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.queryByText(/Em construção/)).not.toBeInTheDocument();
  });
});
