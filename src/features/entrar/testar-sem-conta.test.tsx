// "Testar sem criar conta" (D20): login anônimo do Supabase, com o cliente simulado.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { Layout } from '../../app/Layout';
import { EntrarPagina } from './EntrarPagina';

type Ouvinte = (evento: string, sessao: unknown) => void;

const fake = vi.hoisted(() => {
  const estado = {
    ouvinte: null as null | ((evento: string, sessao: unknown) => void),
    signInAnonymously: null as unknown as () => Promise<{ error: unknown }>,
    signOut: null as unknown as () => Promise<{ error: unknown }>,
  };
  return estado;
});

vi.mock('../../lib/supabase', () => ({
  supabaseConfigurado: true,
  getSupabase: () => ({
    auth: {
      getSession: () => Promise.resolve({ data: { session: null } }),
      onAuthStateChange: (ouvinte: Ouvinte) => {
        fake.ouvinte = ouvinte;
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
      signInAnonymously: () => fake.signInAnonymously(),
      signOut: () => fake.signOut(),
    },
  }),
}));

const SESSAO_ANONIMA = { user: { id: 'u1', email: '', is_anonymous: true } };

function montar() {
  const router = createMemoryRouter(
    [
      {
        element: <Layout />,
        children: [
          { path: '/', element: <p>Tela de início</p> },
          { path: '/entrar', element: <EntrarPagina /> },
          { path: '/perfis', element: <p>Tela Meus perfis</p> },
        ],
      },
    ],
    { initialEntries: ['/entrar'] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(() => {
  fake.ouvinte = null;
  fake.signInAnonymously = () => {
    fake.ouvinte?.('SIGNED_IN', SESSAO_ANONIMA);
    return Promise.resolve({ error: null });
  };
  fake.signOut = () => {
    fake.ouvinte?.('SIGNED_OUT', null);
    return Promise.resolve({ error: null });
  };
});

describe('Testar sem criar conta', () => {
  it('entra como anônimo, vai para Meus perfis e mostra o aviso de teste', async () => {
    const u = userEvent.setup();
    const router = montar();
    await u.click(await screen.findByRole('button', { name: 'Testar sem criar conta' }));
    await screen.findByText('Tela Meus perfis');
    expect(router.state.location.pathname).toBe('/perfis');
    expect(screen.getByRole('note').textContent).toBe('Teste sem conta. Ele some ao sair.');
    // Sem e-mail: o topo continua com "Meus perfis" e "Sair" (o nome vem do texto, mesmo sem ícone).
    const conta = within(screen.getByRole('navigation', { name: 'Navegação principal' }));
    expect(conta.getByRole('link', { name: 'Meus perfis' })).toBeDefined();
    expect(conta.getByRole('button', { name: 'Sair' })).toBeDefined();
  });

  it('com o login anônimo desligado: mensagem sem texto técnico e fica em /entrar', async () => {
    const u = userEvent.setup();
    fake.signInAnonymously = () =>
      Promise.resolve({
        error: { code: 'anonymous_provider_disabled', message: 'Anonymous sign-ins are disabled' },
      });
    const router = montar();
    await u.click(await screen.findByRole('button', { name: 'Testar sem criar conta' }));
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'O teste sem conta ainda não está disponível. Use seu e-mail e senha.',
    );
    expect(alerta.textContent).not.toMatch(/anonymous|disabled/i);
    expect(router.state.location.pathname).toBe('/entrar');
    expect(screen.queryByRole('note')).toBeNull();
  });

  it('Sair só navega depois que o signOut termina', async () => {
    const u = userEvent.setup();
    let terminar: () => void = () => {};
    fake.signOut = () =>
      new Promise((resolve) => {
        terminar = () => {
          fake.ouvinte?.('SIGNED_OUT', null);
          resolve({ error: null });
        };
      });
    const router = montar();
    await u.click(await screen.findByRole('button', { name: 'Testar sem criar conta' }));
    await screen.findByText('Tela Meus perfis');
    await u.click(screen.getByRole('button', { name: 'Sair' }));
    // Teste sem conta: "Sair" apaga o teste, então pede confirmação antes.
    const dialogo = await screen.findByRole('alertdialog', {
      name: 'Sair apaga este teste. Sair mesmo?',
    });
    await u.click(within(dialogo).getByRole('button', { name: 'Sair' }));
    expect(router.state.location.pathname).toBe('/perfis'); // signOut ainda não terminou
    terminar();
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(screen.queryByRole('note')).toBeNull();
  });

  it('"Continuar aqui" na confirmação não sai e devolve o foco ao botão Sair', async () => {
    const u = userEvent.setup();
    const saiu = vi.fn();
    fake.signOut = () => {
      saiu();
      return Promise.resolve({ error: null });
    };
    const router = montar();
    await u.click(await screen.findByRole('button', { name: 'Testar sem criar conta' }));
    await screen.findByText('Tela Meus perfis');
    const sair = screen.getByRole('button', { name: 'Sair' });
    await u.click(sair);
    await u.click(await screen.findByRole('button', { name: 'Continuar aqui' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(sair).toHaveFocus();
    expect(saiu).not.toHaveBeenCalled();
    expect(router.state.location.pathname).toBe('/perfis');
  });
});
