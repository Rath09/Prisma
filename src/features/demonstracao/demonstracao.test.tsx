// "Ver demonstração" (S18b, D22): login anônimo só se não houver sessão, RPC `criar_demo`, perfil.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { Layout } from '../../app/Layout';
import { DemonstracaoPagina } from './DemonstracaoPagina';

type Ouvinte = (evento: string, sessao: unknown) => void;
type RespostaRpc = { data: string | null; error: null | { code: string; hint?: string } };

const fake = vi.hoisted(() => ({
  sessao: null as unknown,
  ouvinte: null as null | ((evento: string, sessao: unknown) => void),
  signInAnonymously: null as unknown as () => Promise<{ error: unknown }>,
  rpc: null as unknown as (nome: string, args: { persona: string }) => Promise<unknown>,
}));

vi.mock('../../lib/supabase', () => ({
  supabaseConfigurado: true,
  getSupabase: () => ({
    auth: {
      getSession: () => Promise.resolve({ data: { session: fake.sessao } }),
      onAuthStateChange: (ouvinte: Ouvinte) => {
        fake.ouvinte = ouvinte;
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
      signInAnonymously: () => fake.signInAnonymously(),
      signOut: () => Promise.resolve({ error: null }),
    },
    rpc: (nome: string, args: { persona: string }) => fake.rpc(nome, args),
  }),
}));

const ID_PERFIL = '11111111-2222-3333-4444-555555555555';
const SESSAO_ANONIMA = { user: { id: 'u1', email: '', is_anonymous: true } };

function montar() {
  const router = createMemoryRouter(
    [
      {
        element: <Layout />,
        children: [
          { path: '/demonstracao', element: <DemonstracaoPagina /> },
          { path: '/perfil/:id', element: <p>Tela do perfil</p> },
          { path: '/perfis', element: <p>Tela Meus perfis</p> },
        ],
      },
    ],
    { initialEntries: ['/demonstracao'] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

let chamadasLogin: number;
let chamadasRpc: { nome: string; persona: string }[];
let respostaRpc: RespostaRpc;

beforeEach(() => {
  chamadasLogin = 0;
  chamadasRpc = [];
  respostaRpc = { data: ID_PERFIL, error: null };
  fake.sessao = null;
  fake.ouvinte = null;
  fake.signInAnonymously = () => {
    chamadasLogin += 1;
    fake.ouvinte?.('SIGNED_IN', SESSAO_ANONIMA);
    return Promise.resolve({ error: null });
  };
  fake.rpc = (nome, args) => {
    chamadasRpc.push({ nome, persona: args.persona });
    return Promise.resolve(respostaRpc);
  };
});

describe('Ver demonstração', () => {
  it('mostra as duas pessoas e o aviso de dados fictícios, com o foco no título', async () => {
    montar();
    const titulo = await screen.findByRole('heading', { level: 1, name: 'Ver uma demonstração' });
    // O foco vai ao h1 num efeito que roda depois do commit em que o título aparece: o `findBy`
    // pode resolver um instante antes. Esperar o foco não afrouxa nada: ele precisa chegar ao h1.
    await waitFor(() => expect(document.activeElement).toBe(titulo));
    expect(screen.getByText('Dados fictícios, só para demonstração.')).toBeDefined();
    expect(screen.getByText('Bruno, 24 anos')).toBeDefined();
    expect(screen.getByText('Theo, 8 anos (com a mãe)')).toBeDefined();
  });

  it('sem sessão: entra como anônimo, chama criar_demo e abre o perfil', async () => {
    const u = userEvent.setup();
    const router = montar();
    await u.click(await screen.findByRole('button', { name: 'Ver o perfil do Bruno' }));
    await screen.findByText('Tela do perfil');
    expect(chamadasLogin).toBe(1);
    expect(chamadasRpc).toEqual([{ nome: 'criar_demo', persona: 'bruno' }]);
    expect(router.state.location.pathname).toBe(`/perfil/${ID_PERFIL}`);
  });

  it('com sessão: não chama o login de novo e pede o Theo', async () => {
    fake.sessao = SESSAO_ANONIMA;
    const u = userEvent.setup();
    const router = montar();
    await u.click(await screen.findByRole('button', { name: 'Ver o perfil do Theo' }));
    await screen.findByText('Tela do perfil');
    expect(chamadasLogin).toBe(0);
    expect(chamadasRpc).toEqual([{ nome: 'criar_demo', persona: 'theo' }]);
    expect(router.state.location.pathname).toBe(`/perfil/${ID_PERFIL}`);
  });

  it('limite de demonstrações: mensagem clara, sem texto técnico, e o caminho para Meus perfis', async () => {
    respostaRpc = { data: null, error: { code: 'P0001', hint: 'limite_demo' } };
    const u = userEvent.setup();
    const router = montar();
    await u.click(await screen.findByRole('button', { name: 'Ver o perfil do Bruno' }));
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('Você já abriu 3 demonstrações. Use uma de Meus perfis.');
    expect(alerta.textContent).not.toMatch(/P0001|limite_demo/);
    expect(router.state.location.pathname).toBe('/demonstracao');
    expect(screen.getByRole('link', { name: 'Ir para Meus perfis' })).toBeDefined();
  });

  it('outro erro do banco: "Não deu para abrir a demonstração agora"', async () => {
    respostaRpc = { data: null, error: { code: '42501' } };
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByRole('button', { name: 'Ver o perfil do Theo' }));
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('Não deu para abrir a demonstração agora. Tente de novo.');
  });

  it('login anônimo desligado: a mensagem de sempre e nenhuma chamada a criar_demo', async () => {
    fake.signInAnonymously = () =>
      Promise.resolve({
        error: { code: 'anonymous_provider_disabled', message: 'Anonymous sign-ins are disabled' },
      });
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByRole('button', { name: 'Ver o perfil do Bruno' }));
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'O teste sem conta ainda não está disponível. Use seu e-mail e senha.',
    );
    expect(chamadasRpc).toEqual([]);
  });
});
