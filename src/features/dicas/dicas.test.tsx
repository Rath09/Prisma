// Testes das dicas que funcionaram do lado de quem gere o perfil (S21b, regra 10): a tela
// /perfil/:id/dicas, o link e as dicas aprovadas no perfil do dono e a fonte do Supabase.
// Dados só fictícios: Theo e Bruno. O lado do convidado fica em convidado.test.tsx.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { ErroSemPermissao } from '../compartilhar/dados';
import type { FontePerfilDono } from '../perfil/dados';
import { ID_BRUNO, ID_THEO, criarFonteFixtures } from '../perfil/fonte-fixtures';
import { PerfilPagina } from '../perfil/PerfilPagina';
import { aprovadasPorSecao, type DicaListada, type FonteDicas } from './dados';
import { DicasPagina } from './DicasPagina';
import { criarFonteDicasMemoria, type OpcoesFonteDicasMemoria } from './fonte-memoria';
import { criarFonteDicasSupabase } from './fonte-supabase';

const DICAS: DicaListada[] = [
  {
    id: 'd1',
    secaoId: 'trabalho',
    texto: 'Combinar o prazo por escrito',
    status: 'pendente',
    papel: 'trabalho',
    criadoEm: '2026-11-30T12:00:00.000Z',
  },
  {
    id: 'd2',
    secaoId: 'nucleo',
    texto: 'Dar um tempo para se acomodar',
    status: 'pendente',
    papel: 'familia',
    criadoEm: '2026-11-29T12:00:00.000Z',
  },
  {
    id: 'd3',
    secaoId: 'escola',
    texto: 'Usar figuras na rotina',
    status: 'aprovada',
    papel: 'professor',
    criadoEm: '2026-11-28T12:00:00.000Z',
  },
  {
    id: 'd4',
    secaoId: 'nucleo',
    texto: 'Texto que a pessoa recusou',
    status: 'rejeitada',
    papel: 'saude',
    criadoEm: '2026-11-27T12:00:00.000Z',
  },
];

function montarDicas(
  id = ID_BRUNO,
  opcoes: {
    memoria?: OpcoesFonteDicasMemoria;
    fonte?: FonteDicas;
    fontePerfil?: FontePerfilDono;
  } = {},
) {
  const fonte = opcoes.fonte ?? criarFonteDicasMemoria({ dicas: DICAS, ...opcoes.memoria });
  const router = createMemoryRouter(
    [
      {
        path: '/perfil/:id/dicas',
        element: (
          <DicasPagina fontePerfil={opcoes.fontePerfil ?? criarFonteFixtures()} fonte={fonte} />
        ),
      },
    ],
    { initialEntries: [`/perfil/${id}/dicas`] },
  );
  render(<RouterProvider router={router} />);
  return { fonte };
}

function montarPerfil(
  id: string,
  fonteDicas: FonteDicas,
  fonte: FontePerfilDono = criarFonteFixtures(),
) {
  const router = createMemoryRouter(
    [{ path: '/perfil/:id', element: <PerfilPagina fonte={fonte} fonteDicas={fonteDicas} /> }],
    { initialEntries: [`/perfil/${id}`] },
  );
  render(<RouterProvider router={router} />);
}

afterEach(() => {
  for (const a of ['data-fonte', 'data-figuras', 'data-leitura']) {
    document.documentElement.removeAttribute(a);
  }
});

/** A lista só aparece depois que as dicas chegam (o título aparece antes, com "Carregando"). */
const pronto = () => screen.findByRole('region', { name: 'Esperando por você' });
const pendentes = () => screen.getByRole('region', { name: 'Esperando por você' });
const aprovadas = () => screen.getByRole('region', { name: 'Já estão no perfil' });

describe('tela de dicas do dono', () => {
  it('lista as pendentes com a seção, o texto, o papel e a data; as recusadas não aparecem', async () => {
    montarDicas();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Dicas que chegaram para Bruno' }),
    ).toBeVisible();
    await pronto();
    const lista = within(pendentes());
    expect(lista.getAllByRole('listitem')).toHaveLength(2);
    // as mais novas primeiro
    const itens = lista.getAllByRole('listitem');
    expect(within(itens[0]!).getByText('Combinar o prazo por escrito')).toBeVisible();
    expect(within(itens[0]!).getByText('Parte do perfil: Trabalho')).toBeVisible();
    expect(
      within(itens[0]!).getByText('Sugerida por gestor ou colega de trabalho em 30/11/2026'),
    ).toBeVisible();
    expect(within(itens[1]!).getByText('Parte do perfil: Sobre mim')).toBeVisible();
    expect(within(aprovadas()).getByText('Usar figuras na rotina')).toBeVisible();
    expect(screen.queryByText('Texto que a pessoa recusou')).toBeNull();
  });

  it('sem pendentes nem aprovadas, diz isso sem alarde', async () => {
    montarDicas(ID_BRUNO, { memoria: { dicas: [] } });
    await pronto();
    expect(within(pendentes()).getByText('Nenhuma dica esperando agora.')).toBeVisible();
    expect(within(aprovadas()).getByText('Ainda não há dicas no perfil.')).toBeVisible();
  });

  it('"Aprovar" tira da lista, põe em "Já estão no perfil", avisa e leva o foco ao aviso', async () => {
    const usuario = userEvent.setup();
    const { fonte } = montarDicas();
    await pronto();
    const decidir = vi.spyOn(fonte, 'decidir');
    await usuario.click(
      within(pendentes()).getByRole('button', { name: /^Aprovar: Combinar o prazo por escrito/ }),
    );
    expect(decidir).toHaveBeenCalledWith('d1', true);
    const aviso = await screen.findByText(/Dica aprovada\./);
    expect(aviso).toHaveAttribute('role', 'status');
    await waitFor(() => expect(aviso).toHaveFocus());
    expect(within(pendentes()).queryByText('Combinar o prazo por escrito')).toBeNull();
    expect(within(aprovadas()).getByText('Combinar o prazo por escrito')).toBeVisible();
    expect(within(pendentes()).getAllByRole('listitem')).toHaveLength(1);
  });

  it('"Recusar" tira da lista e não põe em lugar nenhum', async () => {
    const usuario = userEvent.setup();
    const { fonte } = montarDicas();
    await pronto();
    const decidir = vi.spyOn(fonte, 'decidir');
    await usuario.click(
      within(pendentes()).getByRole('button', { name: /^Recusar: Dar um tempo para se acomodar/ }),
    );
    expect(decidir).toHaveBeenCalledWith('d2', false);
    expect(
      await screen.findByText('Dica recusada. Ela não vai aparecer no perfil.'),
    ).toHaveAttribute('role', 'status');
    expect(screen.queryByText('Dar um tempo para se acomodar')).toBeNull();
  });

  it('"Tirar do perfil" desfaz uma aprovada com decidir(id, false)', async () => {
    const usuario = userEvent.setup();
    const { fonte } = montarDicas();
    await pronto();
    const decidir = vi.spyOn(fonte, 'decidir');
    await usuario.click(
      within(aprovadas()).getByRole('button', { name: /^Tirar do perfil: Usar figuras na rotina/ }),
    );
    expect(decidir).toHaveBeenCalledWith('d3', false);
    expect(await screen.findByText('Dica tirada do perfil.')).toHaveAttribute('role', 'status');
    expect(screen.queryByText('Usar figuras na rotina')).toBeNull();
    expect(within(aprovadas()).getByText('Ainda não há dicas no perfil.')).toBeVisible();
  });

  it('42501 ao listar: mostra a mensagem amigável, sem lista e sem texto técnico', async () => {
    montarDicas(ID_BRUNO, { memoria: { semPermissao: true } });
    expect(
      await screen.findByText(
        'Só a pessoa ou um familiar autorizado vê e decide sobre as dicas deste perfil.',
      ),
    ).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Esperando por você' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Aprovar|Recusar/ })).toBeNull();
    expect(document.body.textContent).not.toMatch(/42501|rpc|permission/i);
  });

  it('perfil de família sem autorização da pessoa nem pergunta ao banco', async () => {
    const base = criarFonteFixtures();
    const fontePerfil: FontePerfilDono = {
      ...base,
      async carregar(id) {
        const d = await base.carregar(id);
        return d ? { ...d, modo: 'familia_sem_autorizacao' } : d;
      },
    };
    const fonte = criarFonteDicasMemoria({ dicas: DICAS });
    const listar = vi.spyOn(fonte, 'listar');
    montarDicas(ID_THEO, { fonte, fontePerfil });
    expect(
      await screen.findByText(
        'Só a pessoa ou um familiar autorizado vê e decide sobre as dicas deste perfil.',
      ),
    ).toBeVisible();
    expect(listar).not.toHaveBeenCalled();
  });

  it('42501 ao decidir: avisa com a mensagem amigável e a dica continua na lista', async () => {
    const usuario = userEvent.setup();
    montarDicas(ID_BRUNO, { memoria: { semPermissaoAoDecidir: true } });
    await pronto();
    await usuario.click(
      within(pendentes()).getByRole('button', { name: /^Aprovar: Combinar o prazo/ }),
    );
    const alerta = await screen.findByRole('alert');
    await waitFor(() =>
      expect(alerta).toHaveTextContent(
        'Só a pessoa ou um familiar autorizado vê e decide sobre as dicas deste perfil.',
      ),
    );
    expect(within(pendentes()).getByText('Combinar o prazo por escrito')).toBeVisible();
  });

  it('falha ao decidir: avisa e deixa tentar de novo', async () => {
    const usuario = userEvent.setup();
    montarDicas(ID_BRUNO, { memoria: { falharAoDecidir: true } });
    await pronto();
    await usuario.click(
      within(pendentes()).getByRole('button', { name: /^Recusar: Combinar o prazo/ }),
    );
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Não deu para salvar agora. Tente de novo.',
      ),
    );
    expect(within(pendentes()).getByText('Combinar o prazo por escrito')).toBeVisible();
    expect(
      within(pendentes()).getByRole('button', { name: /^Recusar: Combinar o prazo/ }),
    ).toBeEnabled();
  });

  it('falha ao listar: mostra o erro e "Tentar de novo" busca outra vez', async () => {
    const usuario = userEvent.setup();
    const fonte = criarFonteDicasMemoria({ dicas: DICAS });
    const listar = vi
      .spyOn(fonte, 'listar')
      .mockRejectedValueOnce(new Error('sem rede'))
      .mockResolvedValue(DICAS);
    montarDicas(ID_BRUNO, { fonte });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não deu para mostrar as dicas agora.',
    );
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('region', { name: 'Esperando por você' })).toBeVisible();
    expect(listar).toHaveBeenCalledTimes(2);
  });

  it('perfil que não existe: mesma tela de "não encontrado" das outras', async () => {
    montarDicas('nao-existe');
    expect(await screen.findByRole('heading', { level: 1 })).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Esperando por você' })).toBeNull();
  });

  it('o texto da tela não traz palavra proibida nem fala de contagem, meta ou lembrete', async () => {
    montarDicas();
    await pronto();
    expect(document.body.textContent).not.toMatch(
      /portador|sofre de|grau (leve|severo)|birra|sintoma|lembrete|meta |gráfico/i,
    );
  });
});

describe('dicas no perfil do dono', () => {
  it('com pendentes, mostra o link "Dicas que chegaram (2)" para a tela de dicas', async () => {
    montarPerfil(ID_BRUNO, criarFonteDicasMemoria({ dicas: DICAS }));
    const link = await screen.findByRole('link', { name: 'Dicas que chegaram (2)' });
    expect(link).toHaveAttribute('href', `/perfil/${ID_BRUNO}/dicas`);
  });

  it('só com aprovadas, mostra o link sem número, para poder tirar uma do perfil', async () => {
    const soAprovada = DICAS.filter((d) => d.status === 'aprovada');
    montarPerfil(ID_BRUNO, criarFonteDicasMemoria({ dicas: soAprovada }));
    const link = await screen.findByRole('link', { name: 'Dicas que chegaram' });
    expect(link).toHaveAttribute('href', `/perfil/${ID_BRUNO}/dicas`);
  });

  it('sem nenhuma dica (ou só recusadas), não mostra link nenhum', async () => {
    const soRecusada = DICAS.filter((d) => d.status === 'rejeitada');
    montarPerfil(ID_BRUNO, criarFonteDicasMemoria({ dicas: soRecusada }));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    expect(screen.queryByRole('link', { name: /Dicas que chegaram/ })).toBeNull();
  });

  it('sem notificação nem alerta: o link é só um link, sem região viva própria', async () => {
    montarPerfil(ID_BRUNO, criarFonteDicasMemoria({ dicas: DICAS }));
    const link = await screen.findByRole('link', { name: /Dicas que chegaram/ });
    expect(link.closest('[role="alert"], [aria-live]')).toBeNull();
  });

  it('o banco recusar (42501) ou falhar deixa o perfil sem link e sem erro', async () => {
    montarPerfil(ID_BRUNO, criarFonteDicasMemoria({ dicas: DICAS, semPermissao: true }));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    expect(screen.queryByRole('link', { name: /Dicas que chegaram/ })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('família sem autorização da pessoa não vê o link e nem pergunta ao banco', async () => {
    const base = criarFonteFixtures();
    const fontePerfil: FontePerfilDono = {
      ...base,
      async carregar(id) {
        const d = await base.carregar(id);
        return d ? { ...d, modo: 'familia_sem_autorizacao' } : d;
      },
    };
    const fonte = criarFonteDicasMemoria({ dicas: DICAS });
    const listar = vi.spyOn(fonte, 'listar');
    montarPerfil(ID_THEO, fonte, fontePerfil);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    expect(screen.queryByRole('link', { name: /Dicas que chegaram/ })).toBeNull();
    expect(listar).not.toHaveBeenCalled();
  });

  it('as aprovadas aparecem na seção certa, com o papel; pendentes e recusadas não', async () => {
    montarPerfil(ID_BRUNO, criarFonteDicasMemoria({ dicas: DICAS }));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    const escola = screen.getByRole('region', { name: 'Escola e estudo' });
    const bloco = await within(escola).findByRole('region', { name: 'Dica que funcionou' });
    expect(within(bloco).getByText('Usar figuras na rotina')).toBeVisible();
    expect(within(bloco).getByText('Dica de professor ou escola')).toBeVisible();
    expect(screen.queryByText('Combinar o prazo por escrito')).toBeNull();
    expect(screen.queryByText('Texto que a pessoa recusou')).toBeNull();
  });
});

describe('aprovadasPorSecao', () => {
  it('agrupa só as aprovadas, na ordem em que chegaram, e a condição volta com o id da tela', () => {
    const lista: DicaListada[] = [
      { ...DICAS[2]!, id: 'a', secaoId: 'diagnostico', criadoEm: '2026-11-02T00:00:00Z' },
      {
        ...DICAS[2]!,
        id: 'b',
        secaoId: 'escola',
        texto: 'segunda',
        criadoEm: '2026-11-03T00:00:00Z',
      },
      {
        ...DICAS[2]!,
        id: 'c',
        secaoId: 'escola',
        texto: 'primeira',
        criadoEm: '2026-11-01T00:00:00Z',
      },
      DICAS[0]!,
    ];
    const r = aprovadasPorSecao(lista);
    expect(Object.keys(r).sort()).toEqual(['condicao', 'escola']);
    expect(r.escola!.map((d) => d.texto)).toEqual(['primeira', 'segunda']);
  });
});

describe('fonte do Supabase (dicas)', () => {
  const linha = {
    id: 'd1',
    secao_id: 'escola',
    texto: 'Usar figuras',
    status: 'pendente',
    papel: 'professor',
    criado_em: '2026-11-30T12:00:00Z',
  };

  it('listar chama só a RPC listar_dicas e converte as linhas', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: [linha], error: null });
    const from = vi.fn();
    const fonte = criarFonteDicasSupabase({ rpc, from } as never);
    await expect(fonte.listar('p1')).resolves.toEqual([
      {
        id: 'd1',
        secaoId: 'escola',
        texto: 'Usar figuras',
        status: 'pendente',
        papel: 'professor',
        criadoEm: '2026-11-30T12:00:00Z',
      },
    ]);
    expect(rpc).toHaveBeenCalledWith('listar_dicas', { perfil_id: 'p1', p_status: null });
    expect(from).not.toHaveBeenCalled();
  });

  it('listar sem linhas devolve lista vazia', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: null });
    await expect(criarFonteDicasSupabase({ rpc } as never).listar('p1')).resolves.toEqual([]);
  });

  it('decidir chama decidir_dica e devolve o estado novo', async () => {
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({ data: 'aprovada', error: null })
      .mockResolvedValueOnce({ data: 'rejeitada', error: null });
    const fonte = criarFonteDicasSupabase({ rpc } as never);
    await expect(fonte.decidir('d1', true)).resolves.toBe('aprovada');
    expect(rpc).toHaveBeenCalledWith('decidir_dica', { dica_id: 'd1', aprovar: true });
    await expect(fonte.decidir('d1', false)).resolves.toBe('rejeitada');
  });

  it('42501 vira ErroSemPermissao; outro erro vira Error comum', async () => {
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({
        data: null,
        error: { code: '42501', message: 'Dica não encontrada.' },
      })
      .mockResolvedValueOnce({
        data: null,
        error: { code: '42501', message: 'Perfil não encontrado.' },
      })
      .mockResolvedValueOnce({ data: null, error: { code: '500', message: 'caiu' } });
    const fonte = criarFonteDicasSupabase({ rpc } as never);
    await expect(fonte.decidir('d1', true)).rejects.toBeInstanceOf(ErroSemPermissao);
    await expect(fonte.listar('p1')).rejects.toBeInstanceOf(ErroSemPermissao);
    const erro = await fonte.listar('p1').catch((e: unknown) => e);
    expect(erro).not.toBeInstanceOf(ErroSemPermissao);
    expect((erro as Error).message).toBe('caiu');
  });
});
