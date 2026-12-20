// Aparelho compartilhado: ao sair do teste sem conta (D20) somem os cartões de "Comunicar agora"
// dele; ao sair de uma conta, os cartões ficam no aparelho (D34).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import {
  CHAVE_CARTOES_ANONIMOS,
  chaveCartoes,
  lerCartoesProprios,
  salvarCartoesProprios,
} from '../features/comunicar/cartoes-proprios';
import { Layout } from './Layout';
import { TEXTOS_CONFIRMAR_SAIDA } from './textos-saida';

const fake = vi.hoisted(() => ({
  sessao: null as null | { user: { id: string; email: string; is_anonymous: boolean } },
  ouvinte: null as null | ((evento: string, sessao: unknown) => void),
  falhaAoSair: false,
}));

vi.mock('../lib/supabase', () => ({
  supabaseConfigurado: true,
  getSupabase: () => ({
    auth: {
      getSession: () => Promise.resolve({ data: { session: fake.sessao } }),
      onAuthStateChange: (ouvinte: (evento: string, sessao: unknown) => void) => {
        fake.ouvinte = ouvinte;
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
      signOut: () => {
        if (fake.falhaAoSair) return Promise.reject(new Error('sem rede'));
        fake.ouvinte?.('SIGNED_OUT', null);
        return Promise.resolve({ error: null });
      },
    },
  }),
}));

const ANONIMO = { user: { id: 'anon-1', email: '', is_anonymous: true } };
const CONTA = { user: { id: 'u1', email: 'a@exemplo.com', is_anonymous: false } };

const CARTAO = [{ id: 'c1', texto: 'Preciso de uma pausa' }];

function montar() {
  const router = createMemoryRouter(
    [
      {
        element: <Layout />,
        children: [
          { path: '/', element: <h1>Início</h1> },
          { path: '/perfis', element: <h1>Tela Meus perfis</h1> },
        ],
      },
    ],
    { initialEntries: ['/perfis'] },
  );
  render(<RouterProvider router={router} />);
}

async function sair(anonimo: boolean) {
  const u = userEvent.setup();
  montar();
  await u.click(await screen.findByRole('button', { name: 'Sair' }));
  if (anonimo) {
    const dialogo = await screen.findByRole('alertdialog');
    await u.click(within(dialogo).getByRole('button', { name: TEXTOS_CONFIRMAR_SAIDA.sair }));
  }
  await screen.findByRole('heading', { name: 'Início' });
}

beforeEach(() => {
  window.localStorage.clear();
  fake.ouvinte = null;
  fake.falhaAoSair = false;
});

afterEach(() => vi.restoreAllMocks());

describe('cartões de "Comunicar agora" ao sair', () => {
  it('sair do teste sem conta apaga os cartões dele, e só deles', async () => {
    fake.sessao = ANONIMO;
    salvarCartoesProprios('perfil-anonimo', CARTAO, true);
    // Cartões de uma conta no mesmo aparelho e cartões do formato antigo (sem dono conhecido).
    salvarCartoesProprios('perfil-de-conta', CARTAO, false);
    window.localStorage.setItem(chaveCartoes('perfil-antigo'), JSON.stringify(CARTAO));

    await sair(true);

    expect(window.localStorage.getItem(chaveCartoes('perfil-anonimo'))).toBeNull();
    expect(lerCartoesProprios('perfil-de-conta')).toEqual(CARTAO);
    expect(lerCartoesProprios('perfil-antigo')).toEqual(CARTAO);
  });

  it('sair de uma conta mantém os cartões no aparelho', async () => {
    fake.sessao = CONTA;
    salvarCartoesProprios('perfil-de-conta', CARTAO, false);
    // Mesmo que um teste sem conta tenha deixado cartões marcados antes, sair da conta não apaga.
    salvarCartoesProprios('perfil-anonimo', CARTAO, true);

    await sair(false);

    expect(lerCartoesProprios('perfil-de-conta')).toEqual(CARTAO);
    expect(lerCartoesProprios('perfil-anonimo')).toEqual(CARTAO);
  });

  it('se a saída do teste sem conta falhar (signOut lança), os cartões dele ficam', async () => {
    fake.sessao = ANONIMO;
    fake.falhaAoSair = true;
    salvarCartoesProprios('perfil-anonimo', CARTAO, true);
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByRole('button', { name: 'Sair' }));
    const dialogo = await screen.findByRole('alertdialog');
    await u.click(within(dialogo).getByRole('button', { name: TEXTOS_CONFIRMAR_SAIDA.sair }));
    await screen.findByText(TEXTOS_CONFIRMAR_SAIDA.erroAoSair);

    expect(lerCartoesProprios('perfil-anonimo')).toEqual(CARTAO);
    expect(window.localStorage.getItem(CHAVE_CARTOES_ANONIMOS)).toBe('["perfil-anonimo"]');
  });

  it('se a lista dos anônimos não grava, o cartão não é gravado e devolve false', () => {
    const original = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      chave: string,
      valor: string,
    ) {
      if (chave === CHAVE_CARTOES_ANONIMOS) throw new Error('cheio');
      original.call(this, chave, valor);
    });

    expect(salvarCartoesProprios('perfil-anonimo', CARTAO, true)).toBe(false);
    expect(window.localStorage.getItem(chaveCartoes('perfil-anonimo'))).toBeNull();
  });

  it('sair do teste sem conta com o armazenamento bloqueado não quebra', async () => {
    fake.sessao = ANONIMO;
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    await sair(true);
  });
});
