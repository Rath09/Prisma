// Testes do botão "Em caso de crise" (S51, D33). Dados só fictícios: Theo e Bruno.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { RESPOSTAS_THEO } from '../../engine/fixtures';
import { ConvidadoPagina } from '../convidado/ConvidadoPagina';
import { criarFonteMemoriaConvidado } from '../convidado/fonte-memoria';
import type { FontePerfilDono } from '../perfil/dados';
import { ID_THEO, criarFonteFixtures } from '../perfil/fonte-fixtures';
import { agruparSecao } from '../perfil/grupos-secao';
import { textoParaOuvir } from '../perfil/formatar';
import { PerfilPagina } from '../perfil/PerfilPagina';
import { QUESTIONARIO } from '../questionario/dados';
import { BotaoCrise } from './BotaoCrise';
import { IDS_CRISE, secaoDeCrise } from './secao-crise';
import { comModuloCrise, RESPOSTAS_CRISE_THEO } from './respostas-exemplo';
import { TEXTOS_CRISE, textoApoioCrise } from './textos-crise';
import { TEXTOS_INTERFACE } from '../../app/textos-interface';
import { montarPerfil } from '../../engine/perfil';
import { resposta } from '../../engine/fixtures';

const PROIBIDAS = /portador|sofre de|grau|birra|comportamento-problema|sintoma|normal/i;

function montarConvidado(secoes: string[]) {
  const fonte = criarFonteMemoriaConvidado({
    questionario: QUESTIONARIO,
    respostas: comModuloCrise(RESPOSTAS_THEO),
    nome: 'Theo',
    papel: 'professor',
    secoes,
  });
  const router = createMemoryRouter(
    [{ path: '/v/:token', element: <ConvidadoPagina fonte={fonte} /> }],
    { initialEntries: ['/v/um-token-de-teste-com-mais-de-vinte'] },
  );
  return render(<RouterProvider router={router} />);
}

function montarDono(respostas = comModuloCrise(RESPOSTAS_THEO)) {
  const fonte = criarFonteFixtures({ respostas: { [ID_THEO]: respostas } });
  const router = createMemoryRouter(
    [{ path: '/perfil/:id', element: <PerfilPagina fonte={fonte} /> }],
    { initialEntries: [`/perfil/${ID_THEO}`] },
  );
  return render(<RouterProvider router={router} />);
}

const BOTAO = { name: TEXTOS_CRISE.botao };

describe('convidado', () => {
  it('com a seção crise liberada, mostra o botão e o diálogo com as respostas e o aviso', async () => {
    montarConvidado(['nucleo', 'crise']);
    const botao = await screen.findByRole('button', BOTAO);
    expect(botao).toHaveAttribute('aria-haspopup', 'dialog');
    expect(screen.queryByRole('dialog')).toBeNull();

    await userEvent.click(botao);
    // O título liga o diálogo ao nome (aria-labelledby).
    const dialogo = screen.getByRole('dialog', { name: TEXTOS_CRISE.titulo });
    expect(dialogo).toHaveAttribute('aria-modal', 'true');

    // As quatro perguntas, com o texto que a pessoa escolheu.
    for (const titulo of [
      'Numa crise, faça isso',
      'Toque numa crise',
      'Consigo falar numa crise?',
      'Depois da crise',
    ]) {
      expect(within(dialogo).getAllByRole('heading', { level: 3, name: titulo }).length).toBe(1);
    }
    expect(within(dialogo).getByText('Falar pouco e devagar')).toBeVisible();
    expect(within(dialogo).getByText('Dar espaço e ficar por perto')).toBeVisible();
    expect(within(dialogo).getByText('Só se eu deixar')).toBeVisible();
    expect(within(dialogo).getByText('Às vezes')).toBeVisible();

    // Origem (regra 3): o selo da pessoa uma vez; a mãe em grupo próprio, sem apagar a dele.
    expect(within(dialogo).getByText('Com apoio de mãe ou pai')).toBeVisible();
    expect(within(dialogo).queryByText(/Eu digo/)).toBeNull();
    const damae = within(dialogo).getByRole('group', { name: 'A família diz (mãe ou pai)' });
    expect(within(damae).getByText('abraço apertado, só depois que parar de gritar')).toBeVisible();

    // Aviso fixo da regra 7 e as ajudas.
    expect(within(dialogo).getByText(TEXTOS_INTERFACE.avisoCrise)).toBeVisible();
    expect(within(dialogo).getByRole('link', { name: 'CVV: ligue 188' })).toHaveAttribute(
      'href',
      'tel:188',
    );
    expect(within(dialogo).getByRole('link', { name: 'SAMU: ligue 192' })).toHaveAttribute(
      'href',
      'tel:192',
    );
    expect(within(dialogo).getByText(/CAPS/)).toBeVisible();
    expect(within(dialogo).getByText(textoApoioCrise('Theo'))).toBeVisible();
  });

  it('sem a seção crise liberada, não há botão (mesmo havendo respostas de crise)', async () => {
    montarConvidado(['nucleo', 'escola']);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    expect(screen.queryByRole('button', BOTAO)).toBeNull();
    expect(screen.queryByText(TEXTOS_CRISE.botao)).toBeNull();
  });

  it('Esc fecha o diálogo e o foco volta ao botão', async () => {
    montarConvidado(['nucleo', 'crise']);
    const botao = await screen.findByRole('button', BOTAO);
    await userEvent.click(botao);
    const dialogo = screen.getByRole('dialog');
    await waitFor(() => expect(dialogo).toHaveFocus());

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(botao).toHaveFocus();
  });

  it('o botão Fechar também fecha e devolve o foco', async () => {
    montarConvidado(['nucleo', 'crise']);
    const botao = await screen.findByRole('button', BOTAO);
    await userEvent.click(botao);
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Fechar' }),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(botao).toHaveFocus();
  });

  it('o foco fica preso: Tab dá a volta dentro do diálogo e Shift+Tab também', async () => {
    montarConvidado(['nucleo', 'crise']);
    await userEvent.click(await screen.findByRole('button', BOTAO));
    const dialogo = screen.getByRole('dialog');
    const fechar = within(dialogo).getByRole('button', { name: 'Fechar' });
    const samu = within(dialogo).getByRole('link', { name: 'SAMU: ligue 192' });

    samu.focus();
    await userEvent.tab();
    expect(fechar).toHaveFocus(); // do último volta ao primeiro

    await userEvent.tab({ shift: true });
    expect(samu).toHaveFocus(); // do primeiro volta ao último
    expect(dialogo.contains(document.activeElement)).toBe(true);
  });

  it('o toque no fundo fecha ao começar (pointerdown); o que começa dentro não fecha', async () => {
    montarConvidado(['nucleo', 'crise']);
    const botao = await screen.findByRole('button', BOTAO);
    await userEvent.click(botao);
    const caixa = screen.getByRole('dialog');
    const fundo = caixa.parentElement as HTMLElement;

    // Toque dentro da caixa: nada fecha.
    fireEvent.pointerDown(caixa);
    expect(screen.getByRole('dialog')).toBeVisible();

    // Começa dentro e termina no fundo (selecionar texto, arrastar a barra): não fecha.
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: caixa },
      { target: fundo },
      { keys: '[/MouseLeft]' },
    ]);
    expect(screen.getByRole('dialog')).toBeVisible();

    // Começa no fundo: fecha já no pointerdown, sem esperar o clique, e o foco volta ao botão.
    fireEvent.pointerDown(fundo);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(botao).toHaveFocus();
  });

  it('o clique que sobra do toque no fundo não cai na página de trás', async () => {
    montarConvidado(['nucleo', 'crise']);
    const botao = await screen.findByRole('button', BOTAO);
    await userEvent.click(botao);
    const fundo = screen.getByRole('dialog').parentElement as HTMLElement;
    const noBotao = vi.fn();
    botao.addEventListener('click', noBotao);

    fireEvent.pointerDown(fundo);
    botao.click(); // o clique do mesmo toque, já com o diálogo fora
    expect(noBotao).not.toHaveBeenCalled();
    // só esse clique é engolido: o seguinte abre o diálogo de novo
    botao.click();
    expect(noBotao).toHaveBeenCalledTimes(1);
  });

  it('com o diálogo aberto a página de trás fica inerte; ao fechar volta como estava', async () => {
    montarConvidado(['nucleo', 'crise']);
    const pagina = document.body.firstElementChild as HTMLElement;
    const botao = await screen.findByRole('button', BOTAO);
    expect(pagina).not.toHaveAttribute('inert');

    await userEvent.click(botao);
    const fundo = screen.getByRole('dialog').parentElement as HTMLElement;
    const irmaos = Array.from(document.body.children).filter((el) => el !== fundo);
    expect(irmaos.length).toBeGreaterThan(0);
    for (const el of irmaos) expect(el).toHaveAttribute('inert');
    expect(fundo).not.toHaveAttribute('inert');
    expect(pagina.contains(botao)).toBe(true);

    await userEvent.keyboard('{Escape}');
    for (const el of irmaos) expect(el).not.toHaveAttribute('inert');
    expect(botao).toHaveFocus();
  });
});

describe('dono', () => {
  it('com respostas de crise vê o botão e abre o diálogo com as respostas e as ajudas', async () => {
    montarDono();
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    await userEvent.click(screen.getByRole('button', BOTAO));
    const dialogo = screen.getByRole('dialog', { name: TEXTOS_CRISE.titulo });
    expect(within(dialogo).getByText('Falar pouco e devagar')).toBeVisible();
    expect(within(dialogo).getByText(TEXTOS_INTERFACE.avisoCrise)).toBeVisible();
    expect(within(dialogo).getByRole('link', { name: 'CVV: ligue 188' })).toBeVisible();
  });

  it('sem nenhuma resposta de crise, o botão abre o convite com o link do questionário', async () => {
    montarDono(RESPOSTAS_THEO);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    const botao = screen.getByRole('button', BOTAO);
    await userEvent.click(botao);

    const dialogo = screen.getByRole('dialog', { name: TEXTOS_CRISE.titulo });
    expect(within(dialogo).getByText(TEXTOS_CRISE.conviteTitulo)).toBeVisible();
    expect(within(dialogo).getByText(TEXTOS_CRISE.convite)).toBeVisible();
    expect(within(dialogo).getByRole('link', { name: TEXTOS_CRISE.conviteLink })).toHaveAttribute(
      'href',
      `/perfil/${ID_THEO}/questionario`,
    );
    // sem respostas: nenhuma pergunta de crise, mas o aviso fixo e as ajudas continuam
    expect(within(dialogo).queryAllByRole('heading', { level: 3, name: /crise/i })).toHaveLength(0);
    expect(within(dialogo).getByText(TEXTOS_INTERFACE.avisoCrise)).toBeVisible();
    expect(within(dialogo).getByRole('link', { name: 'CVV: ligue 188' })).toBeVisible();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(botao).toHaveFocus();
  });

  it('com respostas, o convite não aparece', async () => {
    montarDono();
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    await userEvent.click(screen.getByRole('button', BOTAO));
    expect(screen.queryByText(TEXTOS_CRISE.conviteTitulo)).toBeNull();
    expect(screen.queryByRole('link', { name: TEXTOS_CRISE.conviteLink })).toBeNull();
  });

  it('familia_sem_autorizacao: o popup do dono não fala em quem vê nem compartilha, e pede para responder', async () => {
    const base = criarFonteFixtures({ respostas: { [ID_THEO]: RESPOSTAS_THEO } });
    const fonte: FontePerfilDono = {
      ...base,
      carregar: async (id) => {
        const dados = await base.carregar(id);
        return dados && { ...dados, modo: 'familia_sem_autorizacao' };
      },
    };
    const router = createMemoryRouter(
      [{ path: '/perfil/:id', element: <PerfilPagina fonte={fonte} /> }],
      { initialEntries: [`/perfil/${ID_THEO}`] },
    );
    render(<RouterProvider router={router} />);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    await userEvent.click(screen.getByRole('button', BOTAO));

    const dialogo = screen.getByRole('dialog', { name: TEXTOS_CRISE.titulo });
    expect(within(dialogo).getByText(TEXTOS_CRISE.conviteTitulo)).toBeVisible();
    const texto = dialogo.textContent ?? '';
    expect(texto).not.toMatch(/quem puder ver|compartilh|libera|convidad|enviar para/i);
    expect(texto).not.toMatch(PROIBIDAS);
    // a dica pede para responder as perguntas, não para marcar o que já pode estar marcado
    expect(texto).toContain('responda as perguntas de Momentos de crise');
    expect(texto).not.toMatch(/marque/i);
    expect(within(dialogo).queryByRole('link', { name: /compartilh/i })).toBeNull();
    // o link do convite continua sendo o do questionário
    expect(within(dialogo).getByRole('link', { name: TEXTOS_CRISE.conviteLink })).toHaveAttribute(
      'href',
      `/perfil/${ID_THEO}/questionario`,
    );
  });
});

describe('dados de exemplo e o acréscimo da mãe em K02 (migração 0008)', () => {
  const ACRESCIMO = 'abraço apertado, só depois que parar de gritar';

  it('seguem a migração 0008 e o §7: espaço em K01 e o acréscimo da mãe em K02', () => {
    const k01 = RESPOSTAS_CRISE_THEO.find((r) => r.pergunta_id === 'K01_durante');
    expect(k01?.valores).toEqual(['falar_pouco', 'espaco', 'objeto']);
    const acrescimos = RESPOSTAS_CRISE_THEO.filter((r) => r.e_acrescimo);
    expect(acrescimos).toHaveLength(1);
    expect(acrescimos[0]).toMatchObject({
      pergunta_id: 'K02_toque',
      valores: [],
      texto_outro: ACRESCIMO,
      origem: 'familia',
      ajudante_relacao: 'mae_pai',
    });
    expect(RESPOSTAS_CRISE_THEO.every((r) => r.criado_em.startsWith('2026-11-20'))).toBe(true);
  });

  it('o motor devolve o rótulo com "Outro:", mas o perfil e o diálogo mostram só o texto', async () => {
    const secao = secaoDeCrise(montarPerfil(QUESTIONARIO, comModuloCrise(RESPOSTAS_THEO)).secoes);
    const k02 = secao?.itens.find((i) => i.pergunta_id === 'K02_toque');
    const damae = k02?.entradas.find((e) => e.origem === 'familia');
    expect(damae?.rotulos).toEqual([`Outro: "${ACRESCIMO}"`]); // motor: como sempre
    expect(agruparSecao(secao as NonNullable<typeof secao>).itens[1]?.grupos[1]?.bolinhas).toEqual([
      ACRESCIMO,
    ]);
    expect(textoParaOuvir(secao as NonNullable<typeof secao>)).not.toMatch(/Outro/);

    montarDono();
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    await userEvent.click(screen.getByRole('button', BOTAO));
    const dialogo = screen.getByRole('dialog');
    const grupo = within(dialogo).getByRole('group', { name: 'A família diz (mãe ou pai)' });
    expect(within(grupo).getByText(ACRESCIMO)).toBeVisible();
    expect(dialogo.textContent).not.toMatch(/Outro/);
  });
});

describe('secaoDeCrise', () => {
  const secoes = (r = comModuloCrise(RESPOSTAS_THEO)) => montarPerfil(QUESTIONARIO, r).secoes;

  it('devolve só K01 a K04, na ordem do questionário', () => {
    const secao = secaoDeCrise(secoes());
    expect(secao?.itens.map((i) => i.pergunta_id)).toEqual([...IDS_CRISE]);
  });

  it('sem a seção, ou sem resposta de verdade (só "Não sei"), não há o que mostrar', () => {
    expect(secaoDeCrise(secoes(RESPOSTAS_THEO))).toBeNull();
    const soNaoSei = comModuloCrise(RESPOSTAS_THEO).filter(
      (r) => !IDS_CRISE.includes(r.pergunta_id),
    );
    soNaoSei.push(
      resposta('K01_durante', [], {
        origem: 'eu',
        criadoEm: '2026-11-21T10:00:00-03:00',
        naoSei: true,
      }),
    );
    expect(secaoDeCrise(secoes(soNaoSei))).toBeNull();
  });

  it('o componente não desenha nada sem seção de crise', () => {
    const { container } = render(<BotaoCrise secoes={secoes(RESPOSTAS_THEO)} nome="Theo" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('textos', () => {
  it('os textos novos não têm palavra proibida (regra 6)', () => {
    const textos = [...Object.values(TEXTOS_CRISE), textoApoioCrise('Theo'), textoApoioCrise(null)];
    for (const t of textos) expect(t).not.toMatch(PROIBIDAS);
    // e as respostas de exemplo também: o diálogo mostra o que a família escreveu
    for (const r of RESPOSTAS_CRISE_THEO) expect(r.texto_outro ?? '').not.toMatch(PROIBIDAS);
  });

  it('o botão não é só maiúsculas', () => {
    expect(TEXTOS_CRISE.botao).not.toBe(TEXTOS_CRISE.botao.toUpperCase());
  });
});
