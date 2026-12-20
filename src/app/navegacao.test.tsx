// Navegação do topo ao lado do logo (S59): deslogado só "Entrar"; logado com os itens do último
// perfil; convidado sem navegação; "Menu" do celular (abre, Esc fecha e devolve o foco).
// O "só no celular" é CSS (captura); aqui a lista e o botão existem sempre (jsdom não lê o CSS).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { Layout } from './Layout';
import { CHAVE_ULTIMO_PERFIL } from './ultimo-perfil';
import { TEXTOS_NAVEGACAO } from './textos-navegacao';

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

const CONTA_COM_EMAIL = { user: { id: 'u1', email: 'a@exemplo.com', is_anonymous: false } };

function montar(rota: string) {
  const router = createMemoryRouter(
    [
      {
        element: <Layout />,
        children: [
          { path: '/', element: <h1>Início</h1> },
          { path: '/entrar', element: <h1>Entrar na conta</h1> },
          { path: '/perfis', element: <h1>Tela Meus perfis</h1> },
          { path: '/perfil/:id', element: <h1>Tela do perfil</h1> },
          { path: '/perfil/:id/comunicar', element: <h1>Tela Comunicar</h1> },
          { path: '/v/:token', element: <h1>Tela do convidado</h1> },
        ],
      },
    ],
    { initialEntries: [rota] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

const conta = () => screen.getByRole('navigation', { name: TEXTOS_NAVEGACAO.nome });

/** Guarda o último perfil como a tela guarda: o código junto com o id de quem o abriu. */
function guardarUltimo(id: string, usuario = 'u1') {
  window.localStorage.setItem(CHAVE_ULTIMO_PERFIL, JSON.stringify({ id, usuario }));
}

beforeEach(() => {
  window.localStorage.clear();
  fake.sessao = null;
  fake.ouvinte = null;
  fake.falhaAoSair = false;
});

afterEach(() => vi.restoreAllMocks());

describe('deslogado', () => {
  it('mostra só "Entrar", sem menu', async () => {
    montar('/');
    const nav = within(await screen.findByRole('navigation', { name: TEXTOS_NAVEGACAO.nome }));
    expect(nav.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
    expect(nav.getAllByRole('link')).toHaveLength(1);
    expect(nav.queryByRole('button')).toBeNull();
  });

  it('na tela de entrar, o link "Entrar" é a página atual', async () => {
    montar('/entrar');
    const nav = within(await screen.findByRole('navigation', { name: TEXTOS_NAVEGACAO.nome }));
    expect(nav.getByRole('link', { name: 'Entrar' })).toHaveAttribute('aria-current', 'page');
  });
});

describe('logado', () => {
  beforeEach(() => {
    fake.sessao = CONTA_COM_EMAIL;
  });

  it('com último perfil mostra os 4 itens, com os endereços do mesmo perfil', async () => {
    guardarUltimo('abc-123');
    montar('/');
    await screen.findByRole('navigation', { name: TEXTOS_NAVEGACAO.nome });
    const nav = within(conta());
    expect(nav.getByRole('link', { name: 'Meus perfis' })).toHaveAttribute('href', '/perfis');
    expect(nav.getByRole('link', { name: 'Meu perfil' })).toHaveAttribute(
      'href',
      '/perfil/abc-123',
    );
    expect(nav.getByRole('link', { name: 'Comunicar agora' })).toHaveAttribute(
      'href',
      '/perfil/abc-123/comunicar',
    );
    expect(nav.getByRole('button', { name: 'Sair' })).toBeVisible();
  });

  it('sem perfil guardado, "Meu perfil" e "Comunicar agora" não aparecem', async () => {
    montar('/');
    await screen.findByRole('navigation', { name: TEXTOS_NAVEGACAO.nome });
    const nav = within(conta());
    expect(nav.getByRole('link', { name: 'Meus perfis' })).toBeVisible();
    expect(nav.getByRole('button', { name: 'Sair' })).toBeVisible();
    expect(nav.queryByRole('link', { name: 'Meu perfil' })).toBeNull();
    expect(nav.queryByRole('link', { name: 'Comunicar agora' })).toBeNull();
  });

  it('ao abrir um perfil, guarda o código e os atalhos passam a levar a ele', async () => {
    const u = userEvent.setup();
    montar('/perfil/theo-1');
    await screen.findByRole('navigation', { name: TEXTOS_NAVEGACAO.nome });
    expect(JSON.parse(window.localStorage.getItem(CHAVE_ULTIMO_PERFIL) ?? 'null').id).toBe(
      'theo-1',
    );
    await u.click(within(conta()).getByRole('link', { name: 'Meus perfis' }));
    await screen.findByRole('heading', { name: 'Tela Meus perfis' });
    expect(within(conta()).getByRole('link', { name: 'Meu perfil' })).toHaveAttribute(
      'href',
      '/perfil/theo-1',
    );
  });

  it('a página atual leva aria-current="page" (e só ela)', async () => {
    guardarUltimo('abc-123');
    const u = userEvent.setup();
    montar('/perfis');
    await screen.findByRole('navigation', { name: TEXTOS_NAVEGACAO.nome });
    const nav = within(conta());
    expect(nav.getByRole('link', { name: 'Meus perfis' })).toHaveAttribute('aria-current', 'page');
    expect(nav.getByRole('link', { name: 'Meu perfil' })).not.toHaveAttribute('aria-current');

    await u.click(nav.getByRole('link', { name: 'Comunicar agora' }));
    await screen.findByRole('heading', { name: 'Tela Comunicar' });
    expect(nav.getByRole('link', { name: 'Comunicar agora' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(nav.getByRole('link', { name: 'Meus perfis' })).not.toHaveAttribute('aria-current');
    expect(nav.getByRole('link', { name: 'Meu perfil' })).not.toHaveAttribute('aria-current');
  });

  it('"Sair" sai da conta, volta ao início e esquece o último perfil', async () => {
    guardarUltimo('abc-123');
    const u = userEvent.setup();
    montar('/perfis');
    await screen.findByRole('navigation', { name: TEXTOS_NAVEGACAO.nome });
    await u.click(within(conta()).getByRole('button', { name: 'Sair' }));
    await screen.findByRole('heading', { name: 'Início' });
    expect(window.localStorage.getItem(CHAVE_ULTIMO_PERFIL)).toBeNull();
    expect(within(conta()).getByRole('link', { name: 'Entrar' })).toBeVisible();
  });

  it('guarda o código junto com o id de quem abriu o perfil', async () => {
    montar('/perfil/theo-1');
    await screen.findByRole('navigation', { name: TEXTOS_NAVEGACAO.nome });
    expect(JSON.parse(window.localStorage.getItem(CHAVE_ULTIMO_PERFIL) ?? 'null')).toEqual({
      id: 'theo-1',
      usuario: 'u1',
    });
  });

  it('o último perfil guardado por outra pessoa neste aparelho é ignorado', async () => {
    guardarUltimo('perfil-da-outra', 'outra-pessoa');
    montar('/');
    await screen.findByRole('navigation', { name: TEXTOS_NAVEGACAO.nome });
    const nav = within(conta());
    expect(nav.getByRole('link', { name: 'Meus perfis' })).toBeVisible();
    expect(nav.queryByRole('link', { name: 'Meu perfil' })).toBeNull();
    expect(nav.queryByRole('link', { name: 'Comunicar agora' })).toBeNull();
  });

  it('o último perfil guardado pela mesma pessoa aparece', async () => {
    guardarUltimo('meu-perfil-1', 'u1');
    montar('/');
    await screen.findByRole('navigation', { name: TEXTOS_NAVEGACAO.nome });
    expect(within(conta()).getByRole('link', { name: 'Meu perfil' })).toHaveAttribute(
      'href',
      '/perfil/meu-perfil-1',
    );
  });

  it('o formato antigo (só o código) é ignorado sem erro', async () => {
    window.localStorage.setItem(CHAVE_ULTIMO_PERFIL, 'abc-123');
    montar('/');
    await screen.findByRole('navigation', { name: TEXTOS_NAVEGACAO.nome });
    expect(within(conta()).getByRole('link', { name: 'Meus perfis' })).toBeVisible();
    expect(within(conta()).queryByRole('link', { name: 'Meu perfil' })).toBeNull();
  });

  it('se a saída falhar, avisa com uma frase curta e continua dentro', async () => {
    fake.falhaAoSair = true;
    const u = userEvent.setup();
    const router = montar('/perfis');
    await screen.findByRole('navigation', { name: TEXTOS_NAVEGACAO.nome });
    await u.click(within(conta()).getByRole('button', { name: 'Sair' }));
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Não deu para sair agora. Tente de novo em instantes.');
    expect(router.state.location.pathname).toBe('/perfis');
    expect(within(conta()).getByRole('button', { name: 'Sair' })).toBeVisible();
  });

  it('se a saída falhar, o atalho do último perfil continua', async () => {
    guardarUltimo('abc-123');
    fake.falhaAoSair = true;
    const u = userEvent.setup();
    montar('/perfis');
    await screen.findByRole('navigation', { name: TEXTOS_NAVEGACAO.nome });
    await u.click(within(conta()).getByRole('button', { name: 'Sair' }));
    await screen.findByRole('alert');
    expect(JSON.parse(window.localStorage.getItem(CHAVE_ULTIMO_PERFIL) ?? 'null')).toEqual({
      id: 'abc-123',
      usuario: 'u1',
    });
    expect(within(conta()).getByRole('link', { name: 'Meu perfil' })).toHaveAttribute(
      'href',
      '/perfil/abc-123',
    );
  });

  it('o aviso de saída que falhou some ao mudar de tela', async () => {
    fake.falhaAoSair = true;
    const u = userEvent.setup();
    const router = montar('/perfis');
    await screen.findByRole('navigation', { name: TEXTOS_NAVEGACAO.nome });
    await u.click(within(conta()).getByRole('button', { name: 'Sair' }));
    await screen.findByRole('alert');
    await act(() => router.navigate('/'));
    await screen.findByRole('heading', { name: 'Início' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('com o armazenamento bloqueado, o topo funciona sem os dois atalhos', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    montar('/perfil/theo-1');
    await screen.findByRole('navigation', { name: TEXTOS_NAVEGACAO.nome });
    // Na tela do perfil o código vem da própria rota; o que falha é só guardar.
    expect(within(conta()).getByRole('link', { name: 'Meus perfis' })).toBeVisible();
  });
});

describe('convidado', () => {
  it('não mostra a navegação (só o logo), logado ou não', async () => {
    fake.sessao = CONTA_COM_EMAIL;
    guardarUltimo('abc-123');
    montar('/v/token-1');
    await screen.findByRole('heading', { name: 'Tela do convidado' });
    expect(screen.queryByRole('navigation', { name: TEXTOS_NAVEGACAO.nome })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Prisma' })).toBeVisible();
  });

  it('deslogado também não vê "Entrar"', async () => {
    montar('/v/token-1');
    await screen.findByRole('heading', { name: 'Tela do convidado' });
    expect(screen.queryByRole('link', { name: 'Entrar' })).toBeNull();
  });
});

describe('botão "Menu" (celular)', () => {
  beforeEach(() => {
    fake.sessao = CONTA_COM_EMAIL;
    guardarUltimo('abc-123');
  });

  it('abre e fecha a lista com aria-expanded e aria-controls', async () => {
    const u = userEvent.setup();
    montar('/');
    const menu = await screen.findByRole('button', { name: 'Menu' });
    const lista = conta().querySelector('ul') as HTMLElement;
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(menu).toHaveAttribute('aria-controls', lista.id);
    expect(lista).not.toHaveAttribute('data-aberto');

    await u.click(menu);
    expect(menu).toHaveAttribute('aria-expanded', 'true');
    expect(lista).toHaveAttribute('data-aberto');

    await u.click(menu);
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(lista).not.toHaveAttribute('data-aberto');
  });

  it('Esc fecha a lista e devolve o foco ao botão, mesmo com o foco dentro da lista', async () => {
    const u = userEvent.setup();
    montar('/');
    const menu = await screen.findByRole('button', { name: 'Menu' });
    await u.click(menu);
    within(conta()).getByRole('link', { name: 'Meu perfil' }).focus();
    await u.keyboard('{Escape}');
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(menu).toHaveFocus();
  });

  it('escolher um item leva à tela e fecha a lista', async () => {
    const u = userEvent.setup();
    montar('/');
    const menu = await screen.findByRole('button', { name: 'Menu' });
    await u.click(menu);
    await u.click(within(conta()).getByRole('link', { name: 'Comunicar agora' }));
    await screen.findByRole('heading', { name: 'Tela Comunicar' });
    expect(menu).toHaveAttribute('aria-expanded', 'false');
  });

  it('tocar no link da página atual também fecha a lista', async () => {
    const u = userEvent.setup();
    montar('/perfis');
    const menu = await screen.findByRole('button', { name: 'Menu' });
    await u.click(menu);
    expect(menu).toHaveAttribute('aria-expanded', 'true');
    await u.click(within(conta()).getByRole('link', { name: 'Meus perfis' }));
    expect(menu).toHaveAttribute('aria-expanded', 'false');
  });

  it('um toque fora da navegação fecha a lista', async () => {
    const u = userEvent.setup();
    montar('/');
    const menu = await screen.findByRole('button', { name: 'Menu' });
    await u.click(menu);
    await u.click(screen.getByRole('heading', { name: 'Início' }));
    expect(menu).toHaveAttribute('aria-expanded', 'false');
  });
});
