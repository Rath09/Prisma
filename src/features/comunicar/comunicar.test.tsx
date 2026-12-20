// Testes da tela "Comunicar agora" (S54b, D34). Dados só fictícios: Theo e Bruno.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { ID_BRUNO, ID_THEO, criarFonteFixtures } from '../perfil/fonte-fixtures';
import { PerfilPagina } from '../perfil/PerfilPagina';
import type { FontePerfilDono } from '../perfil/dados';
import { chaveCartoes, lerCartoesProprios } from './cartoes-proprios';
import { ComunicarPagina } from './ComunicarPagina';
import { pictogramaDaFrase } from './pictogramas-comunicar';
import { FRASES_PRONTAS, TEXTOS_COMUNICAR } from './textos-comunicar';

function montar(id: string, fonte: FontePerfilDono = criarFonteFixtures()) {
  const router = createMemoryRouter(
    [
      { path: '/perfil/:id/comunicar', element: <ComunicarPagina fonte={fonte} /> },
      { path: '/perfil/:id', element: <PerfilPagina fonte={fonte} /> },
    ],
    { initialEntries: [`/perfil/${id}/comunicar`] },
  );
  return render(<RouterProvider router={router} />);
}

/** Espera a grade aparecer (o perfil carrega antes). */
async function grade() {
  await screen.findByRole('heading', { level: 1, name: TEXTOS_COMUNICAR.titulo });
  return screen.getByRole('list');
}

function fingirSintese(lang: string) {
  const vozes = [{ lang, name: 'v', localService: true, default: true, voiceURI: 'v' }];
  const sintese = {
    getVoices: () => vozes,
    speak: vi.fn(),
    cancel: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal('speechSynthesis', sintese);
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      lang = '';
      voice: unknown = null;
      constructor(public text: string) {}
    },
  );
  return sintese;
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  for (const a of ['data-fonte', 'data-figuras', 'data-leitura']) {
    document.documentElement.removeAttribute(a);
  }
});

describe('Comunicar agora: grade', () => {
  it('mostra as 6 frases prontas como cartões apertáveis', async () => {
    montar(ID_BRUNO);
    const lista = await grade();
    for (const f of FRASES_PRONTAS) {
      expect(within(lista).getByRole('button', { name: f.texto })).toHaveAttribute(
        'aria-haspopup',
        'dialog',
      );
    }
    expect(within(lista).getAllByRole('listitem')).toHaveLength(6);
    // Bruno lê com texto: sem pictograma.
    expect(lista.querySelector('img')).toBeNull();
    expect(screen.getByText(TEXTOS_COMUNICAR.rodape)).toBeVisible();
  });

  it('no modo figuras (Theo), cada frase pronta ganha o pictograma dela', async () => {
    montar(ID_THEO);
    const lista = await grade();
    for (const f of FRASES_PRONTAS) {
      const img = within(lista).getByRole('button', { name: f.texto }).querySelector('img');
      expect(img).toHaveAttribute('src', pictogramaDaFrase(f.id));
      expect(img).toHaveAttribute('alt', ''); // enfeite: a frase escrita diz tudo
    }
  });

  it('recusa quem não é dono: a fonte não devolve o perfil e a tela não mostra cartão', async () => {
    montar('perfil-de-outra-pessoa');
    expect(await screen.findByText('Não encontramos este perfil.')).toBeVisible();
    expect(screen.queryByRole('button', { name: FRASES_PRONTAS[0]!.texto })).toBeNull();
    expect(screen.queryByRole('button', { name: TEXTOS_COMUNICAR.novoCartao })).toBeNull();
  });

  it('erro ao carregar: avisa e deixa tentar de novo', async () => {
    montar(ID_BRUNO, criarFonteFixtures({ falharAoCarregar: true }));
    expect(await screen.findByRole('alert')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeVisible();
  });
});

describe('Comunicar agora: cartão novo', () => {
  it('salva no localStorage do perfil e relê ao voltar à tela', async () => {
    const user = userEvent.setup();
    const { unmount } = montar(ID_BRUNO);
    await grade();

    await user.click(screen.getByRole('button', { name: TEXTOS_COMUNICAR.novoCartao }));
    const campo = screen.getByRole('textbox', { name: TEXTOS_COMUNICAR.campoFrase });
    expect(campo).toHaveFocus();
    expect(campo).toHaveAccessibleDescription(TEXTOS_COMUNICAR.campoFraseDica);
    await user.type(campo, '  Posso usar   meu fone?  ');
    await user.click(screen.getByRole('button', { name: TEXTOS_COMUNICAR.adicionar }));

    const novo = screen.getByRole('button', { name: 'Posso usar meu fone?' });
    expect(novo).toHaveFocus();
    expect(lerCartoesProprios(ID_BRUNO).map((c) => c.texto)).toEqual(['Posso usar meu fone?']);
    // Cada perfil tem os seus cartões.
    expect(lerCartoesProprios(ID_THEO)).toEqual([]);

    unmount();
    montar(ID_BRUNO);
    const lista = await grade();
    expect(within(lista).getByRole('button', { name: 'Posso usar meu fone?' })).toBeVisible();
    expect(within(lista).getAllByRole('listitem')).toHaveLength(7);
  });

  it('frase vazia não vira cartão: avisa no campo', async () => {
    const user = userEvent.setup();
    montar(ID_BRUNO);
    await grade();
    await user.click(screen.getByRole('button', { name: TEXTOS_COMUNICAR.novoCartao }));
    await user.type(screen.getByRole('textbox'), '   ');
    await user.click(screen.getByRole('button', { name: TEXTOS_COMUNICAR.adicionar }));

    expect(screen.getByRole('alert')).toHaveTextContent(TEXTOS_COMUNICAR.avisoVazio);
    const campo = screen.getByRole('textbox');
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toHaveFocus();
    expect(window.localStorage.getItem(chaveCartoes(ID_BRUNO))).toBeNull();
  });

  it('cancelar fecha o formulário e devolve o foco ao "Criar cartão"', async () => {
    const user = userEvent.setup();
    montar(ID_BRUNO);
    await grade();
    await user.click(screen.getByRole('button', { name: TEXTOS_COMUNICAR.novoCartao }));
    await user.click(screen.getByRole('button', { name: TEXTOS_COMUNICAR.cancelar }));
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByRole('button', { name: TEXTOS_COMUNICAR.novoCartao })).toHaveFocus();
  });

  it('apagar pede confirmação e tira o cartão do aparelho', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      chaveCartoes(ID_BRUNO),
      JSON.stringify([{ id: 'a1', texto: 'Preciso de água.' }]),
    );
    montar(ID_BRUNO);
    await grade();

    await user.click(
      screen.getByRole('button', { name: `${TEXTOS_COMUNICAR.apagarCartao}: Preciso de água.` }),
    );
    const confirmar = screen.getByRole('group', { name: TEXTOS_COMUNICAR.confirmarApagar });
    expect(within(confirmar).getByText(TEXTOS_COMUNICAR.confirmarApagar)).toHaveFocus();

    // Cancelar mantém o cartão.
    await user.click(within(confirmar).getByRole('button', { name: TEXTOS_COMUNICAR.cancelar }));
    expect(screen.getByRole('button', { name: 'Preciso de água.' })).toBeVisible();

    await user.click(
      screen.getByRole('button', { name: `${TEXTOS_COMUNICAR.apagarCartao}: Preciso de água.` }),
    );
    await user.click(
      within(screen.getByRole('group', { name: TEXTOS_COMUNICAR.confirmarApagar })).getByRole(
        'button',
        { name: TEXTOS_COMUNICAR.apagarCartao },
      ),
    );
    expect(screen.queryByRole('button', { name: 'Preciso de água.' })).toBeNull();
    expect(lerCartoesProprios(ID_BRUNO)).toEqual([]);
    expect(screen.getByRole('button', { name: TEXTOS_COMUNICAR.novoCartao })).toHaveFocus();
  });

  it('localStorage lançando erro não quebra: frases prontas aparecem e o cartão vale na tela', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('cota cheia');
    });
    const user = userEvent.setup();
    montar(ID_BRUNO);
    const lista = await grade();
    expect(within(lista).getAllByRole('listitem')).toHaveLength(6);

    await user.click(screen.getByRole('button', { name: TEXTOS_COMUNICAR.novoCartao }));
    await user.type(screen.getByRole('textbox'), 'Preciso de água.');
    await user.click(screen.getByRole('button', { name: TEXTOS_COMUNICAR.adicionar }));
    expect(screen.getByRole('button', { name: 'Preciso de água.' })).toBeVisible();
  });

  it('valor estranho guardado no aparelho é ignorado', () => {
    window.localStorage.setItem(chaveCartoes(ID_BRUNO), '{"não é lista"');
    expect(lerCartoesProprios(ID_BRUNO)).toEqual([]);
    window.localStorage.setItem(
      chaveCartoes(ID_BRUNO),
      JSON.stringify([{ id: 'x', texto: 'ok' }, { id: 1 }, null, { id: 'y', texto: '  ' }]),
    );
    expect(lerCartoesProprios(ID_BRUNO)).toEqual([{ id: 'x', texto: 'ok' }]);
  });
});

describe('Comunicar agora: tela cheia', () => {
  it('abre a frase, lê em voz alta, fecha com Esc e devolve o foco ao cartão', async () => {
    const sintese = fingirSintese('pt-BR');
    const user = userEvent.setup();
    montar(ID_BRUNO);
    await grade();
    const frase = FRASES_PRONTAS[2]!.texto;
    const cartao = screen.getByRole('button', { name: frase });

    await user.click(cartao);
    const dialogo = screen.getByRole('dialog', { name: frase });
    expect(dialogo).toHaveAttribute('aria-modal', 'true');
    expect(dialogo).toHaveFocus();
    expect(sintese.speak).toHaveBeenCalledTimes(1);
    expect((sintese.speak.mock.calls[0]![0] as { text: string }).text).toBe(frase);

    // Falar de novo lê outra vez.
    await user.click(within(dialogo).getByRole('button', { name: TEXTOS_COMUNICAR.falarDeNovo }));
    expect(sintese.speak).toHaveBeenCalledTimes(2);

    // O Tab dá a volta dentro do diálogo.
    const fecharBotao = within(dialogo).getByRole('button', { name: TEXTOS_COMUNICAR.fechar });
    fecharBotao.focus();
    await user.tab();
    expect(
      within(dialogo).getByRole('button', { name: TEXTOS_COMUNICAR.falarDeNovo }),
    ).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(cartao).toHaveFocus();
    expect(sintese.cancel).toHaveBeenCalled();
  });

  it('sem voz pt-BR: só mostra, sem botão de voz; "Fechar" fecha e devolve o foco', async () => {
    const sintese = fingirSintese('en-US');
    const user = userEvent.setup();
    montar(ID_BRUNO);
    await grade();
    const frase = FRASES_PRONTAS[0]!.texto;
    const cartao = screen.getByRole('button', { name: frase });

    await user.click(cartao);
    const dialogo = screen.getByRole('dialog', { name: frase });
    expect(
      within(dialogo).queryByRole('button', { name: TEXTOS_COMUNICAR.falarDeNovo }),
    ).toBeNull();
    expect(sintese.speak).not.toHaveBeenCalled();

    await user.click(within(dialogo).getByRole('button', { name: TEXTOS_COMUNICAR.fechar }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(cartao).toHaveFocus();
  });

  it('sem Web Speech nenhuma: a tela cheia abre do mesmo jeito', async () => {
    vi.stubGlobal('speechSynthesis', undefined);
    const user = userEvent.setup();
    montar(ID_BRUNO);
    await grade();
    await user.click(screen.getByRole('button', { name: FRASES_PRONTAS[1]!.texto }));
    expect(screen.getByRole('dialog', { name: FRASES_PRONTAS[1]!.texto })).toBeVisible();
  });

  it('no modo figuras a tela cheia mostra o pictograma da frase', async () => {
    const user = userEvent.setup();
    montar(ID_THEO);
    await grade();
    await user.click(screen.getByRole('button', { name: FRASES_PRONTAS[0]!.texto }));
    const dialogo = screen.getByRole('dialog');
    expect(dialogo.querySelector('img')).toHaveAttribute(
      'src',
      pictogramaDaFrase(FRASES_PRONTAS[0]!.id),
    );
  });
});

describe('link no perfil do dono', () => {
  it('o perfil leva a "Comunicar agora" com a frase de apoio', async () => {
    const router = createMemoryRouter(
      [{ path: '/perfil/:id', element: <PerfilPagina fonte={criarFonteFixtures()} /> }],
      { initialEntries: [`/perfil/${ID_BRUNO}`] },
    );
    render(<RouterProvider router={router} />);
    const link = await screen.findByRole('link', { name: TEXTOS_COMUNICAR.linkNoPerfil });
    expect(link).toHaveAttribute('href', `/perfil/${ID_BRUNO}/comunicar`);
    expect(link).toHaveAccessibleDescription(TEXTOS_COMUNICAR.descricaoLinkNoPerfil);
  });
});
