// Barra de navegação de baixo no celular (S38a, D26). Só a lógica e o que a tela entrega: o "só em
// tela estreita" é CSS (`@media (max-width: 640px)`) e se confere em captura, não no jsdom.
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { BarraInferior } from './BarraInferior';
import { itensDaBarra } from './barra-inferior';
import { SessaoContexto, type Sessao } from './sessao';

const ID = '11111111-2222-3333-4444-555555555555';

function sessao(logado: boolean): Sessao {
  return {
    carregando: false,
    email: null,
    logado,
    anonimo: logado,
    entrar: async () => {},
    entrarSemConta: async () => {},
    criarConta: async () => {},
    sair: async () => {},
  };
}

function montar(caminho: string, logado = true) {
  const router = createMemoryRouter([{ path: '*', element: <BarraInferior /> }], {
    initialEntries: [caminho],
  });
  return render(
    <SessaoContexto.Provider value={sessao(logado)}>
      <RouterProvider router={router} />
    </SessaoContexto.Provider>,
  );
}

describe('itensDaBarra', () => {
  it('sem sessão aberta não há barra, em nenhuma rota', () => {
    for (const rota of ['/', '/perfis', `/perfil/${ID}`, '/demonstracao']) {
      expect(itensDaBarra(rota, false)).toBeNull();
    }
  });

  it('com sessão: Início e Meus perfis; dentro de um perfil, também Perfil e Compartilhar', () => {
    expect(itensDaBarra('/perfis', true)?.map((i) => i.texto)).toEqual(['Início', 'Meus perfis']);
    expect(itensDaBarra(`/perfil/${ID}`, true)?.map((i) => [i.texto, i.para])).toEqual([
      ['Início', '/'],
      ['Meus perfis', '/perfis'],
      ['Perfil', `/perfil/${ID}`],
      ['Compartilhar', `/perfil/${ID}/compartilhar`],
    ]);
    expect(itensDaBarra(`/perfil/${ID}/compartilhar`, true)).toHaveLength(4);
    expect(itensDaBarra(`/perfil/${ID}/avatar`, true)).toHaveLength(4);
  });

  it('nunca tem "Sair"', () => {
    const textos = itensDaBarra(`/perfil/${ID}`, true)?.map((i) => i.texto) ?? [];
    expect(textos).not.toContain('Sair');
  });

  it('não aparece no convidado, no questionário, na abertura nem em /entrar', () => {
    for (const rota of [
      '/v/um-token-de-teste-com-mais-de-vinte',
      `/perfil/${ID}/questionario`,
      '/perfil/novo',
      '/entrar',
    ]) {
      expect(itensDaBarra(rota, true)).toBeNull();
    }
  });
});

describe('BarraInferior', () => {
  it('é uma navegação com nome próprio, com ícone escondido e texto sempre', () => {
    montar(`/perfil/${ID}`);
    const nav = screen.getByRole('navigation', { name: 'Menu principal' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((l) => l.textContent)).toEqual([
      'Início',
      'Meus perfis',
      'Perfil',
      'Compartilhar',
    ]);
    for (const l of links) expect(l.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(within(nav).queryByRole('button')).toBeNull();
    expect(within(nav).queryByText('Sair')).toBeNull();
  });

  it('marca a página atual com aria-current="page", só ela', () => {
    montar(`/perfil/${ID}/compartilhar`);
    const nav = screen.getByRole('navigation', { name: 'Menu principal' });
    const atuais = within(nav)
      .getAllByRole('link')
      .filter((l) => l.getAttribute('aria-current') === 'page');
    expect(atuais.map((l) => l.textContent)).toEqual(['Compartilhar']);
  });

  it('em "Meus perfis", só esse item é o atual', () => {
    montar('/perfis');
    const nav = screen.getByRole('navigation', { name: 'Menu principal' });
    expect(within(nav).getByRole('link', { name: 'Meus perfis' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Início' })).not.toHaveAttribute('aria-current');
  });

  it('sem sessão, ou no convidado, não desenha nada', () => {
    const { unmount } = montar('/perfis', false);
    expect(screen.queryByRole('navigation')).toBeNull();
    unmount();
    montar('/v/um-token-de-teste-com-mais-de-vinte', true);
    expect(screen.queryByRole('navigation')).toBeNull();
  });
});
