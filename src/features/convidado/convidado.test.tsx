// Testes da tela do convidado (S13). Dados só fictícios: Theo e Bruno.
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { APP_NAME } from '../../app/constantes';
import { RESPOSTAS_BRUNO, RESPOSTAS_THEO } from '../../engine/fixtures';
import { ID_NOME, montarPerfil } from '../../engine/perfil';
import { QUESTIONARIO } from '../questionario/dados';
import { ConvidadoPagina } from './ConvidadoPagina';
import type { FonteConvidado } from './dados';
import {
  criarFonteMemoriaConvidado,
  retornoDaRpc,
  type OpcoesFonteMemoriaConvidado,
} from './fonte-memoria';
import { criarFonteConvidadoSupabase } from './fonte-supabase';
import { montarPerfilDoConvidado } from './montar';

const REVISAO = '2026-11-20T12:00:00.000Z';

function opcoes(extra: Partial<OpcoesFonteMemoriaConvidado> = {}): OpcoesFonteMemoriaConvidado {
  return {
    questionario: QUESTIONARIO,
    respostas: RESPOSTAS_THEO,
    nome: 'Theo',
    papel: 'professor',
    secoes: ['nucleo', 'escola'],
    revisoes: { nucleo: REVISAO },
    ...extra,
  };
}

function montar(fonte: FonteConvidado, estrito = false) {
  const router = createMemoryRouter(
    [{ path: '/v/:token', element: <ConvidadoPagina fonte={fonte} /> }],
    { initialEntries: ['/v/um-token-de-teste-com-mais-de-vinte'] },
  );
  const arvore = <RouterProvider router={router} />;
  render(estrito ? <StrictMode>{arvore}</StrictMode> : arvore);
}

/** As seções inteiras ficam recolhidas (S49): abre o "Ver perfil completo" antes de olhar dentro delas. */
async function abrirPerfilCompleto() {
  const botao = await screen.findByRole('button', { name: 'Ver perfil completo' });
  await userEvent.click(botao);
  return botao;
}

/** Como `montar`, mas devolve o `unmount` e parte do título padrão do index.html. */
function montarComTitulo(fonte: FonteConvidado) {
  document.title = APP_NAME;
  const router = createMemoryRouter(
    [{ path: '/v/:token', element: <ConvidadoPagina fonte={fonte} /> }],
    { initialEntries: ['/v/um-token-de-teste-com-mais-de-vinte'] },
  );
  return render(<RouterProvider router={router} />);
}

describe('montarPerfilDoConvidado', () => {
  it('link inativo não monta nada', () => {
    expect(montarPerfilDoConvidado(QUESTIONARIO, { ativo: false })).toBeNull();
  });

  it('mostra as mesmas seções e itens do perfil completo, só das seções liberadas', () => {
    const o = opcoes({ secoes: ['nucleo', 'escola', 'saude'] });
    const convidado = montarPerfilDoConvidado(QUESTIONARIO, retornoDaRpc(o));
    const completo = montarPerfil(QUESTIONARIO, RESPOSTAS_THEO);
    expect(convidado).not.toBeNull();
    const ids = convidado!.secoes.map((s) => s.id);
    expect(ids).toEqual(
      completo.secoes.map((s) => s.id).filter((id) => ['nucleo', 'escola', 'saude'].includes(id)),
    );
    for (const s of convidado!.secoes) {
      const igual = completo.secoes
        .find((c) => c.id === s.id)!
        .itens.filter((i) => i.pergunta_id !== ID_NOME);
      expect(s.itens).toEqual(igual);
    }
  });

  it('não traz seção que o acesso não libera (lazer, trabalho, crise...)', () => {
    const convidado = montarPerfilDoConvidado(QUESTIONARIO, retornoDaRpc(opcoes()));
    const ids = convidado!.secoes.map((s) => s.id);
    expect(ids).not.toContain('lazer');
    expect(ids).not.toContain('saude');
    expect(ids).not.toContain('condicao');
  });

  it('tira o item do nome (o nome já é o título) mas usa o nome na voz da família', () => {
    const convidado = montarPerfilDoConvidado(QUESTIONARIO, retornoDaRpc(opcoes()));
    const itens = convidado!.secoes.flatMap((s) => s.itens);
    expect(itens.some((i) => i.pergunta_id === ID_NOME)).toBe(false);
    expect(convidado!.nome).toBe('Theo');
  });

  it('a condição só aparece com o acesso liberando `diagnostico` e A10 = mostrar (regra 4)', () => {
    const com = montarPerfilDoConvidado(
      QUESTIONARIO,
      retornoDaRpc(opcoes({ secoes: ['nucleo', 'diagnostico'] })),
    );
    expect(com!.secoes.map((s) => s.id)).toContain('condicao');

    // Bruno marcou "só adaptar": a RPC não devolve `diagnostico`, mesmo que o acesso o tenha.
    const sem = montarPerfilDoConvidado(
      QUESTIONARIO,
      retornoDaRpc(
        opcoes({ respostas: RESPOSTAS_BRUNO, nome: 'Bruno', secoes: ['nucleo', 'diagnostico'] }),
      ),
    );
    expect(sem!.secoes.map((s) => s.id)).not.toContain('condicao');
  });

  it('guarda a data de revisão por seção e a mais recente para o topo', () => {
    const convidado = montarPerfilDoConvidado(
      QUESTIONARIO,
      retornoDaRpc(opcoes({ revisoes: { nucleo: '2026-11-01T10:00:00Z', escola: REVISAO } })),
    );
    expect(convidado!.revisoes.nucleo).toBe('2026-11-01T10:00:00Z');
    expect(convidado!.ultimaRevisao).toBe(REVISAO);
  });

  it('nome vazio vira null', () => {
    const convidado = montarPerfilDoConvidado(QUESTIONARIO, retornoDaRpc(opcoes({ nome: '  ' })));
    expect(convidado!.nome).toBeNull();
  });
});

describe('ConvidadoPagina', () => {
  it('abre sem login e mostra nome, papel, revisão, selos e só as seções liberadas', async () => {
    montar(criarFonteMemoriaConvidado(opcoes()));
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' })).toBeVisible();
    expect(screen.getByText('Professor ou escola')).toBeInTheDocument();
    expect(screen.getByText('Liberado para')).toBeInTheDocument();
    expect(screen.getByText(/Revisado em 20\/11\/2026/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Como ler este perfil' })).toBeVisible();
    await abrirPerfilCompleto();

    const secoes = document.querySelectorAll('section.secao-perfil');
    expect([...secoes].map((s) => s.getAttribute('data-secao'))).toEqual(['nucleo', 'escola']);
    // Selo de origem da regra 3 em cada resposta.
    expect(screen.getAllByText(/^Com apoio de|^A família diz/).length).toBeGreaterThan(0);
    // "Eu digo" saiu: a pessoa sozinha não tem selo visível.
    expect(screen.queryByText(/Eu digo/)).toBeNull();
    // Nada de seção não liberada, nem de condição.
    expect(screen.queryByRole('heading', { name: 'Esporte e lazer' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'O que escolhi contar sobre mim' })).toBeNull();
    // Um "Sugerir uma dica" por seção liberada (S21b) e nenhuma ação de dono.
    expect(screen.getAllByRole('button', { name: /^Sugerir uma dica que funcionou/ })).toHaveLength(
      2,
    );
    expect(screen.queryByRole('link', { name: /compartilhar/i })).toBeNull();
  });

  it('"Liberado para [papel]" no cabeçalho e o guia vira balão do esquilo relaxando com a legenda dos selos (S44b)', async () => {
    montar(criarFonteMemoriaConvidado(opcoes()));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    const cabecalho = document.querySelector('.apresentacao-cabeca') as HTMLElement;
    expect(within(cabecalho).getByText('Liberado para')).toBeVisible();
    expect(within(cabecalho).getByText('Professor ou escola')).toBeVisible();
    expect(within(cabecalho).getByText(/Este perfil ajuda você a conhecer Theo/)).toBeVisible();

    const guia = screen.getByRole('region', { name: 'Como ler este perfil' });
    const balao = guia.querySelector('.balao') as HTMLElement;
    expect(
      within(balao).getByRole('heading', { level: 2, name: 'Como ler este perfil' }),
    ).toBeVisible();
    expect(within(balao).getByText(/Você vê só as partes que foram liberadas/)).toBeVisible();
    // o esquilo é enfeite (alt vazio) e está na pose relaxando
    const esquilo = guia.querySelector('img.mascote') as HTMLElement;
    expect(esquilo).toHaveAttribute('alt', '');
    expect(esquilo).toHaveAttribute('src', '/marca/mascote-relaxando.webp');
    // legenda: uma linha por tipo de selo
    const legenda = within(guia).getAllByRole('listitem');
    expect(legenda.map((li) => li.getAttribute('data-origem'))).toEqual([
      'pessoa',
      'pessoa',
      'familia',
    ]);
    expect(legenda[0]).toHaveTextContent('Sem selo: foi a própria pessoa.');
    expect(legenda[1]).toHaveTextContent('"Com apoio de…": a pessoa respondeu com ajuda.');
    expect(legenda[2]).toHaveTextContent(
      '"A família diz": alguém da família respondeu, e a resposta da pessoa aparece ao lado.',
    );
    expect(guia).not.toHaveTextContent('Eu digo');
  });

  it('cartão de apresentação: avatar da RPC, "Sou assim:", "Liberado para" e bolhas do que ajuda (S37a)', async () => {
    const avatar = { tipo: 'figura', figura: 'trem', cor: 'laranja' };
    montar(criarFonteMemoriaConvidado(opcoes({ avatar })));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    const cartao = document.querySelector<HTMLElement>('.apresentacao') as HTMLElement;
    const circulo = cartao.querySelector<HTMLElement>('.avatar');
    expect(circulo).toHaveAttribute('data-tipo', 'figura');
    expect(circulo?.querySelector('img')).toHaveAttribute('src', '/pictogramas/trem.png');
    expect(within(cartao).getByText('Sou assim:')).toBeVisible();
    expect(within(cartao).getByText(/Eu gosto de trens/)).toBeVisible();
    expect(within(cartao).getByText('Liberado para')).toBeVisible();
    expect(within(cartao).getByText('Professor ou escola')).toBeVisible();
    const ajuda = screen.getByRole('region', { name: 'O que me ajuda' });
    expect(within(ajuda).getByText('Fone abafador')).toBeVisible();
  });

  it('seções em bolinhas: selo da pessoa uma vez, "A família diz" em grupo próprio, sem apagar a dele (D26)', async () => {
    montar(criarFonteMemoriaConvidado(opcoes()));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    await abrirPerfilCompleto();
    const n02 = document.querySelector<HTMLElement>('[data-pergunta="N02_admiram"]') as HTMLElement;
    const grupos = within(n02).getAllByRole('group');
    expect(grupos).toHaveLength(2);
    const [dele, damae] = grupos as [HTMLElement, HTMLElement];
    expect(dele).toHaveAccessibleName('Resposta de Theo. Com apoio de mãe ou pai');
    expect(damae).toHaveAccessibleName('A família diz (mãe ou pai)');
    expect(dele.querySelectorAll('li.bolha').length).toBeGreaterThan(0);
    expect(within(damae).getByText('A família diz (mãe ou pai)')).toBeVisible();
    expect(dele.textContent).not.toContain('estações de trem');
    // a origem da pessoa aparece uma vez por seção
    const secao = n02.closest('section') as HTMLElement;
    expect(within(secao).getAllByText('Com apoio de mãe ou pai')).toHaveLength(1);
  });

  it('sem avatar na RPC (ou com lixo), usa as iniciais sobre azul', async () => {
    montar(criarFonteMemoriaConvidado(opcoes({ avatar: { tipo: 'foto', url: 'http://x' } })));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    const circulo = document.querySelector<HTMLElement>('.apresentacao .avatar');
    expect(circulo).toHaveAttribute('data-tipo', 'iniciais');
    expect(circulo).toHaveAttribute('data-cor', 'azul');
    expect(circulo).toHaveTextContent('TH');
  });

  it('não mostra diagnóstico no cabeçalho nem nas bolhas, mesmo com a seção da condição liberada (regra 4)', async () => {
    montar(criarFonteMemoriaConvidado(opcoes({ secoes: ['nucleo', 'diagnostico'] })));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    const cartao = document.querySelector<HTMLElement>('.apresentacao') as HTMLElement;
    expect(cartao.textContent).not.toMatch(/autis|tdah|dislexia|diagn[oó]stico|condi[cç][aã]o/i);
    const ajuda = screen.getByRole('region', { name: 'O que me ajuda' });
    expect(ajuda.textContent).not.toMatch(/autis|tdah|dislexia|diagn[oó]stico|condi[cç][aã]o/i);
  });

  it('sem a seção "Sobre mim" liberada, não há "Sou assim:" nem bolhas', async () => {
    montar(criarFonteMemoriaConvidado(opcoes({ secoes: ['escola'] })));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    expect(screen.queryByText('Sou assim:')).toBeNull();
    expect(screen.queryByRole('region', { name: 'O que me ajuda' })).toBeNull();
  });

  it('sem nenhuma data de revisão, a linha "Última revisão" nem aparece (sem "Ainda não revisado")', async () => {
    montar(criarFonteMemoriaConvidado(opcoes({ revisoes: {} })));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    expect(screen.getByText('Liberado para')).toBeVisible();
    expect(screen.queryByText('Última revisão')).toBeNull();
    expect(screen.queryByText(/Ainda não revisado/)).toBeNull();
  });

  it('com data de revisão, a linha "Última revisão" aparece', async () => {
    montar(criarFonteMemoriaConvidado(opcoes()));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    expect(screen.getByText('Última revisão')).toBeVisible();
  });

  it('o título da aba muda por estado: carregando, perfil ativo, link inativo e erro', async () => {
    // ativo
    const ativo = montarComTitulo(criarFonteMemoriaConvidado(opcoes()));
    expect(document.title).toBe(`Abrindo o perfil — ${APP_NAME}`);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    await waitFor(() => expect(document.title).toBe(`Perfil de Theo — ${APP_NAME}`));
    ativo.unmount();
    expect(document.title).toBe(APP_NAME);

    // inativo
    const inativo = montarComTitulo(criarFonteMemoriaConvidado(opcoes({ inativo: true })));
    await screen.findByRole('heading', { level: 1, name: 'Este link não está mais ativo' });
    await waitFor(() => expect(document.title).toBe(`Link não está mais ativo — ${APP_NAME}`));
    inativo.unmount();

    // erro
    const erro = montarComTitulo({
      verPerfil: vi.fn().mockRejectedValue(new Error('sem rede')),
      sugerirDica: vi.fn(),
    });
    await screen.findByRole('alert');
    await waitFor(() => expect(document.title).toBe(`Não deu para abrir o perfil — ${APP_NAME}`));
    erro.unmount();
  });

  it('com `diagnostico` liberado mostra a seção da condição com a nota do convidado', async () => {
    montar(criarFonteMemoriaConvidado(opcoes({ secoes: ['nucleo', 'diagnostico'] })));
    await abrirPerfilCompleto();
    expect(
      await screen.findByRole('heading', { level: 2, name: 'O que escolhi contar sobre mim' }),
    ).toBeVisible();
    expect(screen.getByText('Esta parte aparece porque a pessoa escolheu contar.')).toBeVisible();
  });

  it('link inativo: "Este link não está mais ativo", sem seção e sem motivo', async () => {
    montar(criarFonteMemoriaConvidado(opcoes({ inativo: true })));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Este link não está mais ativo' }),
    ).toBeVisible();
    expect(document.querySelectorAll('section.secao-perfil')).toHaveLength(0);
    expect(screen.queryByText(/Theo/)).toBeNull();
  });

  it('acesso sem respostas: avisa que ainda não há o que mostrar', async () => {
    montar(criarFonteMemoriaConvidado(opcoes({ respostas: [] })));
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Ainda não há nada para mostrar' }),
    ).toBeVisible();
  });

  it('erro de rede: avisa e "Tentar de novo" chama a RPC outra vez', async () => {
    const verPerfil = vi
      .fn<FonteConvidado['verPerfil']>()
      .mockRejectedValueOnce(new Error('sem rede'))
      .mockResolvedValueOnce(retornoDaRpc(opcoes()));
    montar({ verPerfil, sugerirDica: vi.fn() });
    expect(await screen.findByRole('alert')).toHaveTextContent('Confira sua conexão');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' })).toBeVisible();
    expect(verPerfil).toHaveBeenCalledTimes(2);
    expect(verPerfil).toHaveBeenLastCalledWith('um-token-de-teste-com-mais-de-vinte');
  });

  it('no modo estrito do React a RPC (que conta uma visualização) é chamada uma vez só', async () => {
    const verPerfil = vi
      .fn<FonteConvidado['verPerfil']>()
      .mockResolvedValue(retornoDaRpc(opcoes()));
    montar({ verPerfil, sugerirDica: vi.fn() }, true);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    expect(verPerfil).toHaveBeenCalledTimes(1);
  });

  it('pede ao navegador que não indexe nem repasse o endereço do link', async () => {
    montar(criarFonteMemoriaConvidado(opcoes()));
    await screen.findByRole('heading', { level: 1 });
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain(
      'noindex',
    );
    expect(document.head.querySelector('meta[name="referrer"]')).not.toBeNull();
  });

  it('cada seção tem título próprio e a lista de respostas é navegável (estrutura de leitura)', async () => {
    montar(criarFonteMemoriaConvidado(opcoes()));
    await screen.findByRole('heading', { level: 1 });
    const regioes = screen.getAllByRole('region');
    expect(regioes.length).toBeGreaterThanOrEqual(2);
    for (const r of regioes) {
      expect(within(r).getAllByRole('heading').length).toBeGreaterThan(0);
    }
    await waitFor(() => expect(document.querySelectorAll('h1')).toHaveLength(1));
  });
});

describe('cartão curto no topo (S49, D32)', () => {
  it('Theo: três blocos, nesta ordem, com o selo de origem e o "A família diz" ao lado da resposta dele', async () => {
    montar(criarFonteMemoriaConvidado(opcoes()));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    const cartao = document.querySelector<HTMLElement>(
      '[data-cartao="apresentacao"]',
    ) as HTMLElement;
    const titulos = within(cartao)
      .getAllByRole('heading', { level: 2 })
      .map((h) => h.textContent);
    expect(titulos).toEqual(['Como me comunico', 'O que me ajuda', 'Evite']);

    const comunico = within(cartao).getByRole('region', { name: 'Como me comunico' });
    const grupos = [...comunico.querySelectorAll<HTMLElement>('.ajuda-grupo')];
    expect(grupos.map((g) => g.querySelector('.selo-perfil')?.textContent)).toEqual([
      'Com apoio de mãe ou pai',
      'A família diz (mãe ou pai)',
    ]);
    expect(grupos.map((g) => g.getAttribute('aria-label'))).toEqual([
      'Resposta de Theo. Com apoio de mãe ou pai',
      'A família diz (mãe ou pai)',
    ]);
    expect(within(grupos[0]!).getByText('Falando')).toBeVisible();
    expect(
      within(grupos[1]!).getByText('quando fica muito agitado, para de falar e aponta'),
    ).toBeVisible();
    // a fala da mãe não se mistura com a dele
    expect(grupos[0]!.textContent).not.toContain('para de falar e aponta');

    const ajuda = within(cartao).getByRole('region', { name: 'O que me ajuda' });
    expect(within(ajuda).getByText('Fone abafador')).toBeVisible();
    const evite = within(cartao).getByRole('region', { name: 'Evite' });
    expect(within(evite).getByText('Com apoio de mãe ou pai')).toBeVisible();
    expect(within(evite).getAllByRole('listitem').length).toBeGreaterThan(0);
  });

  it('o cartão vem logo abaixo do cabeçalho, antes do guia e do perfil completo', async () => {
    montar(criarFonteMemoriaConvidado(opcoes()));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    const cabecalho = document.querySelector('.apresentacao') as HTMLElement;
    const cartao = document.querySelector('[data-cartao="apresentacao"]') as HTMLElement;
    const guia = screen.getByRole('region', { name: 'Como ler este perfil' });
    expect(cabecalho.nextElementSibling).toBe(cartao);
    expect(cartao.nextElementSibling).toBe(guia);
  });

  it('sem a seção núcleo liberada, não há cartão', async () => {
    montar(criarFonteMemoriaConvidado(opcoes({ secoes: ['escola', 'saude'] })));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    expect(document.querySelector('[data-cartao="apresentacao"]')).toBeNull();
    for (const nome of ['Como me comunico', 'O que me ajuda', 'Evite']) {
      expect(screen.queryByRole('region', { name: nome })).toBeNull();
    }
  });

  it('"Ver perfil completo": fechado por padrão, abre e fecha pelo botão com aria-expanded', async () => {
    montar(criarFonteMemoriaConvidado(opcoes()));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    const botao = screen.getByRole('button', { name: 'Ver perfil completo' });
    expect(botao).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('region', { name: 'Escola e estudo' })).toBeNull();
    expect(
      document.getElementById(botao.getAttribute('aria-controls') as string),
    ).not.toBeVisible();

    await userEvent.click(botao);
    expect(botao).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('region', { name: 'Escola e estudo' })).toBeVisible();
    expect(screen.getByRole('region', { name: 'Sobre mim' })).toBeVisible();

    await userEvent.click(botao);
    expect(botao).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('region', { name: 'Escola e estudo' })).toBeNull();
  });

  it('teclado: o primeiro Tab cai em "Ver perfil completo"; Enter abre; o próximo Tab entra no perfil completo', async () => {
    montar(criarFonteMemoriaConvidado(opcoes()));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    const usuario = userEvent.setup();
    await usuario.tab();
    const botao = screen.getByRole('button', { name: 'Ver perfil completo' });
    expect(botao).toHaveFocus();
    await usuario.keyboard('{Enter}');
    expect(botao).toHaveAttribute('aria-expanded', 'true');
    await usuario.tab();
    const painel = document.getElementById(botao.getAttribute('aria-controls') as string);
    expect(painel).toContainElement(document.activeElement as HTMLElement);
    // fechado, o teclado não entra no que está escondido
    await usuario.keyboard('{Shift>}{Tab}{/Shift}');
    expect(botao).toHaveFocus();
    await usuario.keyboard(' ');
    expect(botao).toHaveAttribute('aria-expanded', 'false');
    await usuario.tab();
    expect(painel).not.toContainElement(document.activeElement as HTMLElement);
  });
});

describe('dica que funcionou (S21b, regra 10)', () => {
  const PEDIR = /^Sugerir uma dica que funcionou/;

  /** O botão "Sugerir" de uma seção, achado pelo título dela. */
  function botaoDe(titulo: string) {
    const secao = screen.getByRole('region', { name: titulo });
    return within(secao).getByRole('button', { name: PEDIR });
  }

  async function abrirNaEscola() {
    const usuario = userEvent.setup();
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    await abrirPerfilCompleto();
    await usuario.click(botaoDe('Escola e estudo'));
    return usuario;
  }

  it('abre o campo com o foco, explica que é uma estratégia e mostra o contador', async () => {
    montar(criarFonteMemoriaConvidado(opcoes()));
    await abrirNaEscola();
    const campo = screen.getByRole('textbox', { name: 'Uma dica que funcionou' });
    expect(campo).toHaveFocus();
    expect(campo).toHaveAccessibleDescription(/Uma frase sobre algo que ajudou/);
    expect(campo).toHaveAccessibleDescription(/0 de 140 caracteres/);
    expect(campo).toHaveAttribute('maxlength', '140');
    await userEvent.type(campo, 'Avisar antes de mudar');
    expect(campo).toHaveAccessibleDescription(/21 de 140 caracteres/);
  });

  it('envia a dica aparada para a seção certa, avisa e devolve o foco ao botão', async () => {
    const aoSugerir = vi.fn();
    montar(criarFonteMemoriaConvidado(opcoes({ aoSugerir })));
    const usuario = await abrirNaEscola();
    await usuario.type(
      screen.getByRole('textbox', { name: 'Uma dica que funcionou' }),
      '  Avisar antes de mudar a atividade  ',
    );
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(aoSugerir).toHaveBeenCalledWith('escola', 'Avisar antes de mudar a atividade');
    await waitFor(() =>
      expect(
        screen.getByText('Dica enviada. A pessoa vê antes de aparecer no perfil.'),
      ).toBeVisible(),
    );
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(botaoDe('Escola e estudo')).toHaveFocus();
    // enviar não mostra a dica: ela só entra depois que a pessoa aprova
    expect(screen.queryByRole('heading', { name: /Dicas? que funcionou|funcionaram/ })).toBeNull();
  });

  it('"Cancelar" fecha, apaga o texto e devolve o foco ao botão', async () => {
    const aoSugerir = vi.fn();
    montar(criarFonteMemoriaConvidado(opcoes({ aoSugerir })));
    const usuario = await abrirNaEscola();
    await usuario.type(screen.getByRole('textbox'), 'Rascunho');
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(botaoDe('Escola e estudo')).toHaveFocus();
    expect(aoSugerir).not.toHaveBeenCalled();
    await usuario.click(botaoDe('Escola e estudo'));
    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  it('texto vazio não vai ao banco: pede para escrever, com o campo ligado ao erro', async () => {
    const aoSugerir = vi.fn();
    montar(criarFonteMemoriaConvidado(opcoes({ aoSugerir })));
    const usuario = await abrirNaEscola();
    await usuario.type(screen.getByRole('textbox'), '   ');
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Escreva a dica antes de enviar.');
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    expect(aoSugerir).not.toHaveBeenCalled();
  });

  it('uma quebra de linha vira espaço (é uma frase só)', async () => {
    montar(criarFonteMemoriaConvidado(opcoes()));
    const usuario = await abrirNaEscola();
    await usuario.type(screen.getByRole('textbox'), 'um{Enter}dois');
    expect(screen.getByRole('textbox')).toHaveValue('um dois');
  });

  it('avisa quando chega ao limite de 140 caracteres', async () => {
    montar(criarFonteMemoriaConvidado(opcoes()));
    const usuario = await abrirNaEscola();
    await usuario.click(screen.getByRole('textbox'));
    await usuario.paste('a'.repeat(200));
    expect(screen.getByRole('textbox')).toHaveValue('a'.repeat(140));
    expect(screen.getByText('Chegou ao limite de 140 caracteres.')).toBeInTheDocument();
  });

  it.each([
    ['DC001', 'Este link não está mais ativo. Peça um link novo a quem enviou este.'],
    ['DC002', 'Esta parte não está liberada neste link, então não dá para sugerir uma dica aqui.'],
    ['DC003', 'A dica precisa ter de 1 a 140 caracteres.'],
    ['DC004', 'Você já enviou 10 dicas hoje por este link. Tente de novo amanhã.'],
  ] as const)(
    'erro %s do banco vira mensagem amigável e mantém o texto digitado',
    async (codigo, msg) => {
      montar(criarFonteMemoriaConvidado(opcoes({ erroAoSugerir: codigo })));
      const usuario = await abrirNaEscola();
      await usuario.type(screen.getByRole('textbox'), 'Avisar antes');
      await usuario.click(screen.getByRole('button', { name: 'Enviar' }));
      const alerta = await screen.findByRole('alert');
      expect(alerta).toHaveTextContent(msg);
      expect(alerta.textContent).not.toMatch(/DC00|sugerir_dica|rpc/i);
      expect(screen.getByRole('textbox')).toHaveValue('Avisar antes');
    },
  );

  it('falha de rede: mensagem geral, sem texto técnico, e dá para tentar de novo', async () => {
    montar(criarFonteMemoriaConvidado(opcoes({ erroAoSugerir: 'falha' })));
    const usuario = await abrirNaEscola();
    await usuario.type(screen.getByRole('textbox'), 'Avisar antes');
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não deu para enviar agora. Confira sua conexão e tente de novo.',
    );
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeInTheDocument();
  });

  it('mostra as dicas aprovadas na seção certa, com o papel de quem sugeriu', async () => {
    const dicas = [
      {
        secao_id: 'escola',
        texto: 'Mostrar a rotina do dia em figuras',
        papel: 'professor',
        criado_em: REVISAO,
      },
      { secao_id: 'nucleo', texto: 'Falar baixo e devagar', papel: 'familia', criado_em: REVISAO },
    ];
    montar(criarFonteMemoriaConvidado(opcoes({ dicas })));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    await abrirPerfilCompleto();
    const escola = screen.getByRole('region', { name: 'Escola e estudo' });
    const bloco = within(escola).getByRole('region', { name: 'Dica que funcionou' });
    expect(within(bloco).getByText('Mostrar a rotina do dia em figuras')).toBeVisible();
    expect(within(bloco).getByText('Dica de professor ou escola')).toBeVisible();
    expect(within(escola).queryByText('Falar baixo e devagar')).toBeNull();
    const nucleo = screen.getByRole('region', { name: 'Sobre mim' });
    expect(within(nucleo).getByText('Dica de familiar')).toBeVisible();
  });

  it('seção sem dica aprovada não mostra o bloco', async () => {
    montar(criarFonteMemoriaConvidado(opcoes()));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    expect(screen.queryByRole('heading', { name: /Dicas? que funcionou|funcionaram/ })).toBeNull();
  });

  it('a seção da condição não tem botão de sugerir (dica é estratégia, não diagnóstico)', async () => {
    montar(criarFonteMemoriaConvidado(opcoes({ secoes: ['nucleo', 'diagnostico'] })));
    await abrirPerfilCompleto();
    const condicao = await screen.findByRole('region', { name: 'O que escolhi contar sobre mim' });
    expect(within(condicao).queryByRole('button', { name: PEDIR })).toBeNull();
    expect(
      within(screen.getByRole('region', { name: 'Sobre mim' })).getByRole('button', {
        name: PEDIR,
      }),
    ).toBeVisible();
  });

  it('o texto novo não traz palavra proibida nem fala de contagem, meta ou lembrete', async () => {
    montar(criarFonteMemoriaConvidado(opcoes()));
    const usuario = await abrirNaEscola();
    const form = screen.getByRole('textbox').closest('form') as HTMLElement;
    expect(form.textContent).not.toMatch(
      /portador|sofre de|grau|birra|sintoma|normal|meta|lembrete|crises?/i,
    );
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }));
  });
});

describe('fonte do Supabase', () => {
  it('chama só a RPC ver_perfil com o token, sem nenhuma leitura direta de tabela', async () => {
    const retorno = retornoDaRpc(opcoes());
    const rpc = vi.fn().mockResolvedValue({ data: retorno, error: null });
    const from = vi.fn();
    const fonte = criarFonteConvidadoSupabase({ rpc, from } as never);
    await expect(fonte.verPerfil('abc')).resolves.toEqual(retorno);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith('ver_perfil', { token: 'abc' });
    expect(from).not.toHaveBeenCalled();
  });

  it('`{ ativo: false }` e resposta vazia viram link inativo, não erro', async () => {
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({ data: { ativo: false }, error: null })
      .mockResolvedValueOnce({ data: null, error: null });
    const fonte = criarFonteConvidadoSupabase({ rpc } as never);
    await expect(fonte.verPerfil('a')).resolves.toEqual({ ativo: false });
    await expect(fonte.verPerfil('b')).resolves.toEqual({ ativo: false });
  });

  it('erro do banco rejeita (a tela mostra "Tentar de novo")', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: { message: 'falhou' } });
    const fonte = criarFonteConvidadoSupabase({ rpc } as never);
    await expect(fonte.verPerfil('a')).rejects.toThrow('falhou');
  });

  it('sugerir_dica: chama só a RPC com token, seção e texto e devolve o que resta no dia', async () => {
    const rpc = vi
      .fn()
      .mockResolvedValue({ data: { enviada: true, restantes_hoje: 7 }, error: null });
    const from = vi.fn();
    const fonte = criarFonteConvidadoSupabase({ rpc, from } as never);
    await expect(fonte.sugerirDica('tok', 'escola', 'Avisar antes')).resolves.toEqual({
      restantesHoje: 7,
    });
    expect(rpc).toHaveBeenCalledWith('sugerir_dica', {
      token: 'tok',
      secao_id: 'escola',
      texto: 'Avisar antes',
    });
    expect(from).not.toHaveBeenCalled();
  });

  it('sugerir_dica: DC001 a DC004 viram ErroSugerirDica; outro erro vira Error comum', async () => {
    for (const codigo of ['DC001', 'DC002', 'DC003', 'DC004']) {
      const rpc = vi.fn().mockResolvedValue({ data: null, error: { code: codigo, message: 'x' } });
      const fonte = criarFonteConvidadoSupabase({ rpc } as never);
      await expect(fonte.sugerirDica('t', 's', 'x')).rejects.toMatchObject({
        name: 'ErroSugerirDica',
        codigo,
      });
    }
    const rpc = vi.fn().mockResolvedValue({ data: null, error: { code: '500', message: 'caiu' } });
    const fonte = criarFonteConvidadoSupabase({ rpc } as never);
    const erro = await fonte.sugerirDica('t', 's', 'x').catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(Error);
    expect((erro as Error).name).toBe('Error');
  });
});
