// Testes da tela do perfil (S11) e do componente SecaoPerfil. Dados só fictícios: Theo e Bruno.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { APP_NAME } from '../../app/constantes';
import { RESPOSTAS_THEO } from '../../engine/fixtures';
import type { SecaoPerfil as SecaoMontada } from '../../engine/perfil';
import type { DadosPerfilDono, FontePerfilDono } from './dados';
import { ID_BRUNO, ID_THEO, criarFonteFixtures } from './fonte-fixtures';
import { PerfilPagina } from './PerfilPagina';
import { SecaoPerfil } from './SecaoPerfil';

function montar(id: string, fonte: FontePerfilDono = criarFonteFixtures()) {
  const router = createMemoryRouter(
    [{ path: '/perfil/:id', element: <PerfilPagina fonte={fonte} /> }],
    { initialEntries: [`/perfil/${id}`] },
  );
  return render(<RouterProvider router={router} />);
}

const raiz = () => document.documentElement;

/** O item (pergunta) do perfil na tela, achado pelo id da pergunta. */
function item(perguntaId: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(`[data-pergunta="${perguntaId}"]`);
  if (!el) throw new Error(`Item ${perguntaId} não está na tela`);
  return el;
}

afterEach(() => {
  for (const a of ['data-fonte', 'data-figuras', 'data-leitura']) raiz().removeAttribute(a);
});

describe('perfil do Theo (8 anos, com a mãe)', () => {
  it('mostra "A família diz (mãe ou pai)" ao lado da resposta dele, a dele primeiro e sem apagar', async () => {
    montar(ID_THEO);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });

    const n02 = item('N02_admiram');
    expect(
      within(n02).getByRole('heading', { level: 3, name: 'O que admiram em mim' }),
    ).toBeVisible();
    const respostas = within(n02).getAllByRole('group');
    expect(respostas).toHaveLength(2);
    const [dele, damae] = respostas as [HTMLElement, HTMLElement];
    // a dele primeiro, a da mãe em grupo próprio logo abaixo (mesmo item), cada uma com a origem
    expect(dele).toHaveAccessibleName('Resposta de Theo. Com apoio de mãe ou pai');
    expect(damae).toHaveAccessibleName('A família diz (mãe ou pai)');
    // o selo da pessoa já está uma vez no topo da seção; o da mãe aparece no grupo dela
    expect(within(dele).queryByText('Com apoio de mãe ou pai')).toBeNull();
    expect(within(damae).getByText('A família diz (mãe ou pai)')).toBeVisible();
    expect(within(damae).getByText(/sabe o nome de todas as estações de trem/)).toBeVisible();
    // a resposta dele continua inteira, em bolinhas, sem nada da mãe misturado
    expect(dele.textContent).not.toContain('estações de trem');
    expect(dele.querySelectorAll('li.bolha').length).toBeGreaterThan(0);
  });

  it('o selo da pessoa aparece uma vez por seção, não em cada resposta (D26)', async () => {
    montar(ID_THEO);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    for (const secao of document.querySelectorAll<HTMLElement>('.secao-perfil')) {
      const selosDaPessoa = [...secao.querySelectorAll('.selo-perfil')].filter(
        (s) => s.textContent === 'Com apoio de mãe ou pai',
      );
      // no máximo um por seção (as seções só da família não têm nenhum)
      expect(selosDaPessoa.length).toBeLessThanOrEqual(1);
    }
    const sobreMim = screen.getByRole('region', { name: 'Sobre mim' });
    expect(within(sobreMim).getAllByText('Com apoio de mãe ou pai')).toHaveLength(1);
  });

  it('com a escolha "só para adaptar" (A10), não mostra diagnóstico nenhum', async () => {
    const respostas = RESPOSTAS_THEO.map((r) =>
      r.pergunta_id === 'A10_mostrar_condicao' ? { ...r, valores: ['so_adaptar'] } : r,
    );
    montar(ID_THEO, criarFonteFixtures({ respostas: { [ID_THEO]: respostas } }));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });

    expect(screen.queryByRole('heading', { name: 'O que escolhi contar sobre mim' })).toBeNull();
    expect(document.body.textContent).not.toMatch(/autis|diagn[oó]stico|condi[cç][aã]o/i);
  });

  it('com a escolha "mostrar" (A10), a condição aparece só na própria seção, com o aviso', async () => {
    montar(ID_THEO);
    const secao = await screen.findByRole('region', { name: 'O que escolhi contar sobre mim' });
    expect(within(secao).getByText(/foi escolhido contar/)).toBeVisible();
    // fora dessa seção, nenhuma palavra de condição
    const outras = [...document.querySelectorAll('.secao-perfil')].filter((s) => s !== secao);
    expect(outras.length).toBeGreaterThan(0);
    for (const s of outras) expect(s.textContent).not.toMatch(/autis/i);
  });

  it('liga o modo figuras da pessoa enquanto a tela está aberta e desliga ao sair', async () => {
    const { unmount } = montar(ID_THEO);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    // o atributo chega num efeito, depois do título: espera, sem afrouxar o valor esperado
    await waitFor(() => expect(raiz().getAttribute('data-leitura')).toBe('figuras'));
    unmount();
    expect(raiz().getAttribute('data-leitura')).toBeNull();
  });
});

describe('perfil do Bruno (24 anos, sozinho, TDAH e dislexia)', () => {
  it('não mostra diagnóstico (ele escolheu só adaptar) e as respostas dele não levam selo', async () => {
    montar(ID_BRUNO);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });

    expect(document.body.textContent).not.toMatch(/tdah|dislexia|diagn[oó]stico/i);
    // a pessoa sozinha não tem selo visível, e "Eu digo" não existe mais
    expect(document.body.textContent).not.toContain('Eu digo');
    for (const secao of document.querySelectorAll('.secao-perfil')) {
      expect(secao.querySelectorAll('.selo-perfil')).toHaveLength(0);
      // o grupo da pessoa guarda o nome para leitor de tela
      for (const g of secao.querySelectorAll('[role="group"]')) {
        expect(g).toHaveAccessibleName('Resposta de Bruno');
      }
    }
  });

  it('mostra as seções com título do questionário e o modo ouvir da pessoa', async () => {
    montar(ID_BRUNO);
    for (const titulo of ['Sobre mim', 'Escola e estudo', 'Trabalho']) {
      expect(await screen.findByRole('region', { name: titulo })).toBeVisible();
    }
    expect(raiz().getAttribute('data-leitura')).toBe('ouvir');
  });

  it('nenhuma palavra da lista proibida do CLAUDE.md na tela', async () => {
    montar(ID_BRUNO);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    expect(document.body.textContent).not.toMatch(
      /portador|sofre de|grau (leve|severo)|birra|comportamento-problema|sintoma|normal/i,
    );
  });
});

describe('cartão de apresentação (S37a)', () => {
  it('Theo: avatar de figura (trem), nome em h1, contexto e "Sou assim:" com o selo', async () => {
    montar(ID_THEO);
    const h1 = await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    // na tela só o nome; "Perfil de " é só para o leitor de tela
    expect(h1.querySelector('.so-leitor')).toHaveTextContent('Perfil de');
    const avatar = document.querySelector<HTMLElement>('.apresentacao .avatar');
    expect(avatar).not.toBeNull();
    expect(avatar).toHaveAttribute('data-tipo', 'figura');
    expect(avatar).toHaveAttribute('data-cor', 'azul');
    expect(avatar?.querySelector('img')).toHaveAttribute('src', '/pictogramas/trem.png');
    // o nome está ao lado: o avatar não repete para o leitor de tela
    expect(avatar).toHaveAttribute('aria-hidden', 'true');

    const cartao = document.querySelector<HTMLElement>('.apresentacao') as HTMLElement;
    expect(within(cartao).getByText(/^Até 11 anos · Montado com ajuda/)).toBeVisible();
    expect(within(cartao).getByText('Sou assim:')).toBeVisible();
    expect(within(cartao).getByText(/Eu gosto de trens/)).toBeVisible();
    expect(within(cartao).getAllByText('Com apoio de mãe ou pai').length).toBe(1);
  });

  it('Bruno: avatar de iniciais (BR) sobre a cor do banco', async () => {
    montar(ID_BRUNO);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    const avatar = document.querySelector<HTMLElement>('.apresentacao .avatar');
    expect(avatar).toHaveTextContent('BR');
    expect(avatar).toHaveAttribute('data-tipo', 'iniciais');
    expect(avatar).toHaveAttribute('data-cor', 'roxo');
  });

  it('sem avatar na fonte: iniciais sobre azul (o padrão)', async () => {
    const base = criarFonteFixtures();
    const fonte: FontePerfilDono = {
      ...base,
      carregar: async (id) => {
        const dados = await base.carregar(id);
        return dados && { ...dados, avatar: undefined };
      },
    };
    montar(ID_BRUNO, fonte);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    const avatar = document.querySelector<HTMLElement>('.apresentacao .avatar');
    expect(avatar).toHaveAttribute('data-cor', 'azul');
    expect(avatar).toHaveTextContent('BR');
  });

  it('"O que me ajuda" em bolhas: uma região com pictograma, rótulo e selo; cada bolha é um item de lista', async () => {
    montar(ID_THEO);
    const regiao = await screen.findByRole('region', { name: 'O que me ajuda' });
    expect(within(regiao).getByText('Com apoio de mãe ou pai')).toBeVisible();
    const bolhas = within(regiao).getAllByRole('listitem');
    expect(bolhas.length).toBeGreaterThanOrEqual(2);
    expect(within(regiao).getByText('Fone abafador')).toBeVisible();
    for (const b of bolhas) {
      expect(b.querySelector('img')).toHaveAttribute(
        'src',
        expect.stringMatching(/^\/pictogramas\//),
      );
      expect(b.querySelector('img')).toHaveAttribute('alt', '');
    }
  });

  it('cartão curto no topo (S49): três blocos com selo, "A família diz" ao lado, e os botões logo abaixo', async () => {
    montar(ID_THEO);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    const cartao = document.querySelector<HTMLElement>(
      '[data-cartao="apresentacao"]',
    ) as HTMLElement;
    expect(
      within(cartao)
        .getAllByRole('heading', { level: 2 })
        .map((h) => h.textContent),
    ).toEqual(['Como me comunico', 'O que me ajuda', 'Evite']);

    const comunico = within(cartao).getByRole('region', { name: 'Como me comunico' });
    expect(within(comunico).getByText('Com apoio de mãe ou pai')).toBeVisible();
    expect(within(comunico).getByText('A família diz (mãe ou pai)')).toBeVisible();
    expect(within(comunico).getByText('Falando')).toBeVisible();
    expect(
      within(comunico).getByText('quando fica muito agitado, para de falar e aponta'),
    ).toBeVisible();
    // pictograma na opção, nenhum no texto livre
    const livre = comunico.querySelector('.bolha[data-livre="true"]') as HTMLElement;
    expect(livre.querySelector('img')).toBeNull();

    // os botões do dono vêm logo abaixo do cartão; as seções completas seguem abertas embaixo
    const botoes = screen.getByRole('group', { name: 'O que você quer fazer agora' });
    expect(cartao.nextElementSibling).toBe(botoes);
    expect(within(botoes).getByRole('link', { name: 'Continuar respondendo' })).toBeVisible();
    expect(screen.getByRole('region', { name: 'Sobre mim' })).toBeVisible();
  });

  it('as seções continuam completas abaixo do cartão, com o "A família diz" ao lado', async () => {
    montar(ID_THEO);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    expect(screen.getByRole('region', { name: 'Sobre mim' })).toBeVisible();
    expect(screen.getAllByText('A família diz (mãe ou pai)').length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain('Eu digo');
  });

  it('o cartão não traz diagnóstico nem a condição, mesmo no perfil com "mostrar" (regra 4)', async () => {
    montar(ID_THEO);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    const cartao = document.querySelector<HTMLElement>('.apresentacao') as HTMLElement;
    expect(cartao.textContent).not.toMatch(/autis|tdah|dislexia|diagn[oó]stico|condi[cç][aã]o/i);
  });

  it('"Ver como" leva para o compartilhar, onde ficam as prévias por papel', async () => {
    montar(ID_BRUNO);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    expect(screen.getByRole('link', { name: /^Ver como/ })).toHaveAttribute(
      'href',
      `/perfil/${ID_BRUNO}/compartilhar`,
    );
  });

  it('sem autorização da pessoa: sem Compartilhar e sem Ver como', async () => {
    const base = criarFonteFixtures();
    const fonte: FontePerfilDono = {
      ...base,
      carregar: async (id) => {
        const dados = await base.carregar(id);
        return dados && { ...dados, modo: 'familia_sem_autorizacao' };
      },
    };
    montar(ID_THEO, fonte);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    expect(screen.queryByRole('link', { name: /^Ver como/ })).toBeNull();
  });
});

describe('estados da tela', () => {
  it('carregando: avisa enquanto busca', () => {
    montar(ID_BRUNO);
    expect(screen.getByRole('status')).toHaveTextContent('Carregando...');
  });

  it('perfil que não existe: explica e oferece começar um novo', async () => {
    montar('nao-existe');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Não encontramos este perfil.' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Começar um perfil novo' })).toHaveAttribute(
      'href',
      '/perfil/novo',
    );
  });

  it('erro ao carregar: mensagem com "Tentar de novo", que busca outra vez', async () => {
    let chamadas = 0;
    const base = criarFonteFixtures();
    const fonte: FontePerfilDono = {
      ...base,
      carregar: (id) => {
        chamadas += 1;
        return chamadas === 1 ? Promise.reject(new Error('rede')) : base.carregar(id);
      },
    };
    montar(ID_BRUNO, fonte);
    const u = userEvent.setup();
    expect(await screen.findByRole('alert')).toHaveTextContent('Suas respostas não se perderam');
    await u.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' })).toBeVisible();
  });

  it('vazio: explica e deixa o caminho para continuar respondendo', async () => {
    montar(ID_BRUNO, criarFonteFixtures({ respostas: { [ID_BRUNO]: [] } }));
    expect(await screen.findByRole('heading', { name: 'O perfil ainda está vazio' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Continuar respondendo' })).toHaveAttribute(
      'href',
      `/perfil/${ID_BRUNO}/questionario`,
    );
    expect(screen.queryByRole('button', { name: 'Está tudo certo' })).toBeNull();
  });
});

describe('ações', () => {
  it('Compartilhar e Continuar respondendo levam às rotas certas', async () => {
    montar(ID_BRUNO);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    expect(screen.getByRole('link', { name: 'Compartilhar' })).toHaveAttribute(
      'href',
      `/perfil/${ID_BRUNO}/compartilhar`,
    );
    expect(screen.getByRole('link', { name: 'Continuar respondendo' })).toHaveAttribute(
      'href',
      `/perfil/${ID_BRUNO}/questionario`,
    );
  });

  it('perfil sem autorização da pessoa: sem o botão Compartilhar, com a explicação', async () => {
    const base = criarFonteFixtures();
    const fonte: FontePerfilDono = {
      ...base,
      carregar: async (id): Promise<DadosPerfilDono | null> => {
        const dados = await base.carregar(id);
        return dados && { ...dados, modo: 'familia_sem_autorizacao' };
      },
    };
    montar(ID_THEO, fonte);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    expect(screen.queryByRole('link', { name: 'Compartilhar' })).toBeNull();
    expect(screen.getByText(/ainda não foi autorizado pela pessoa/)).toBeVisible();
  });

  it('"Está tudo certo" marca o perfil, mostra a data em cada seção e leva o foco ao aviso', async () => {
    const fonte = criarFonteFixtures({ aprovadoEm: '2026-11-30T15:00:00Z' });
    montar(ID_BRUNO, fonte);
    const u = userEvent.setup();
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    expect(screen.getByText('Ainda não revisado')).toBeVisible();

    await u.click(screen.getByRole('button', { name: 'Está tudo certo' }));

    const aviso = await screen.findByRole('status');
    expect(aviso).toHaveTextContent('Pronto! Este perfil foi marcado como revisado em 30/11/2026.');
    await waitFor(() => expect(aviso).toHaveFocus());
    expect(screen.queryByRole('button', { name: 'Está tudo certo' })).toBeNull();
    const secao = screen.getByRole('region', { name: 'Trabalho' });
    expect(within(secao).getByText('Revisado em 30/11/2026')).toBeVisible();
  });

  it('se não deu para marcar, avisa e o botão continua para tentar de novo', async () => {
    montar(ID_BRUNO, criarFonteFixtures({ falharAoAprovar: true }));
    const u = userEvent.setup();
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    await u.click(screen.getByRole('button', { name: 'Está tudo certo' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não deu para marcar agora');
    expect(screen.getByRole('button', { name: 'Está tudo certo' })).toBeVisible();
  });
});

describe('faixa de ações fixa (S44b)', () => {
  it('traz "Revisou tudo?", "Está tudo certo" e "Compartilhar", depois das seções', async () => {
    montar(ID_BRUNO);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    const faixa = screen.getByRole('group', { name: 'Revisão e compartilhamento' });
    expect(faixa).toHaveClass('perfil-barra-acoes');
    expect(within(faixa).getByText('Revisou tudo?')).toBeVisible();
    expect(within(faixa).getByRole('button', { name: 'Está tudo certo' })).toBeVisible();
    expect(within(faixa).getByRole('link', { name: 'Compartilhar' })).toHaveAttribute(
      'href',
      `/perfil/${ID_BRUNO}/compartilhar`,
    );
    // a faixa é o último bloco da página: nenhuma seção vem depois dela (nunca fica coberta)
    const pagina = faixa.parentElement as HTMLElement;
    expect(pagina.lastElementChild).toBe(faixa);
    const ultimaSecao = [...document.querySelectorAll('.secao-perfil')].at(-1) as HTMLElement;
    expect(
      ultimaSecao.compareDocumentPosition(faixa) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('o mascote da faixa é enfeite: sem texto alternativo', async () => {
    montar(ID_BRUNO);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    const faixa = screen.getByRole('group', { name: 'Revisão e compartilhamento' });
    expect(faixa.querySelector('img.mascote')).toHaveAttribute('alt', '');
  });

  it('o chip do cabeçalho diz "Ainda não revisado" e depois a data da revisão', async () => {
    montar(ID_BRUNO, criarFonteFixtures({ aprovadoEm: '2026-11-30T15:00:00Z' }));
    const u = userEvent.setup();
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    const chip = document.querySelector('.perfil-chip-revisao') as HTMLElement;
    expect(chip).toHaveTextContent('Ainda não revisado');
    await u.click(screen.getByRole('button', { name: 'Está tudo certo' }));
    await screen.findByRole('status');
    expect(chip).toHaveTextContent('Revisado em 30/11/2026');
    // revisado: a faixa deixa só o "Compartilhar"
    const faixa = screen.getByRole('group', { name: 'Revisão e compartilhamento' });
    expect(within(faixa).queryByRole('button', { name: 'Está tudo certo' })).toBeNull();
    expect(within(faixa).getByRole('link', { name: 'Compartilhar' })).toBeVisible();
  });

  it('sem autorização da pessoa: a faixa não tem Compartilhar, só "Está tudo certo", e o cabeçalho explica', async () => {
    const base = criarFonteFixtures();
    const fonte: FontePerfilDono = {
      ...base,
      carregar: async (id) => {
        const dados = await base.carregar(id);
        return dados && { ...dados, modo: 'familia_sem_autorizacao' };
      },
    };
    montar(ID_THEO, fonte);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    const faixa = screen.getByRole('group', { name: 'Revisão e compartilhamento' });
    expect(within(faixa).queryByRole('link', { name: /Compartilhar/ })).toBeNull();
    expect(within(faixa).getByRole('button', { name: 'Está tudo certo' })).toBeVisible();
    expect(screen.queryByRole('link', { name: /^Ver como/ })).toBeNull();
    const cabecalho = document.querySelector('.apresentacao-cabeca') as HTMLElement;
    expect(within(cabecalho).getByText(/ainda não foi autorizado pela pessoa/)).toBeVisible();
  });

  it('perfil vazio: a faixa só leva ao Compartilhar, sem "Está tudo certo"', async () => {
    montar(ID_BRUNO, criarFonteFixtures({ respostas: { [ID_BRUNO]: [] } }));
    await screen.findByRole('heading', { name: 'O perfil ainda está vazio' });
    const faixa = screen.getByRole('group', { name: 'Revisão e compartilhamento' });
    expect(within(faixa).queryByRole('button')).toBeNull();
    expect(within(faixa).getByRole('link', { name: 'Compartilhar' })).toBeVisible();
  });
});

describe('seção com resposta nova depois de aprovada reabre o "Está tudo certo"', () => {
  // As respostas do Bruno são de 18/11/2026. A seção Trabalho foi aprovada antes (10/11); o resto, depois.
  function fonteRevisada(revisoes: Record<string, string>): FontePerfilDono {
    const base = criarFonteFixtures({ aprovadoEm: '2026-12-01T12:00:00Z' });
    return {
      ...base,
      carregar: async (id) => {
        const dados = await base.carregar(id);
        return dados && { ...dados, aprovadoEm: '2026-11-30T15:00:00Z', revisoes };
      },
    };
  }

  it('mostra o botão de novo, avisa a seção e, ao marcar, volta ao "Pronto!"', async () => {
    montar(ID_BRUNO, fonteRevisada({ trabalho: '2026-11-10T12:00:00Z' }));
    const u = userEvent.setup();
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    expect(screen.getByText(/Entraram respostas novas depois da última revisão/)).toBeVisible();
    expect(screen.getByText('Respostas novas em: Trabalho.')).toBeVisible();
    expect(screen.queryByRole('status')).toBeNull();

    await u.click(screen.getByRole('button', { name: 'Está tudo certo' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Pronto!');
    expect(screen.queryByRole('button', { name: 'Está tudo certo' })).toBeNull();
    expect(screen.queryByText(/Entraram respostas novas/)).toBeNull();
    // a seção deixa de mostrar a data antiga e passa a mostrar a nova
    const secao = screen.getByRole('region', { name: 'Trabalho' });
    expect(within(secao).getByText('Revisado em 01/12/2026')).toBeVisible();
  });

  it('sem resposta mais nova que a revisão, continua em "Pronto!" e sem botão', async () => {
    montar(ID_BRUNO, fonteRevisada({ trabalho: '2026-11-25T12:00:00Z' }));
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    expect(screen.getByRole('status')).toHaveTextContent('Pronto!');
    expect(screen.queryByRole('button', { name: 'Está tudo certo' })).toBeNull();
    expect(screen.queryByText(/Entraram respostas novas/)).toBeNull();
  });
});

describe('teclado', () => {
  it('a ordem de foco é: Ver como (topo), Em caso de crise, Trocar avatar, Continuar respondendo, Comunicar agora, Está tudo certo, Compartilhar', async () => {
    montar(ID_BRUNO);
    const u = userEvent.setup();
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });

    await u.tab();
    expect(screen.getByRole('link', { name: /^Ver como/ })).toHaveFocus();
    await u.tab(); // S15b: o dono sempre tem o botão (com respostas, ou com o convite)
    expect(screen.getByRole('button', { name: 'Em caso de crise' })).toHaveFocus();
    await u.tab();
    expect(screen.getByRole('link', { name: 'Trocar avatar' })).toHaveFocus();
    await u.tab();
    expect(screen.getByRole('link', { name: 'Continuar respondendo' })).toHaveFocus();
    await u.tab(); // S54b
    expect(screen.getByRole('link', { name: 'Comunicar agora' })).toHaveFocus();
    // sem voz pt-BR neste ambiente, o botão Ouvir de cada seção não existe: a próxima parada é a faixa de baixo
    await u.tab();
    expect(screen.getByRole('button', { name: 'Está tudo certo' })).toHaveFocus();
    await u.tab();
    expect(screen.getByRole('link', { name: 'Compartilhar' })).toHaveFocus();
  });

  it('Enter no botão "Está tudo certo" marca o perfil', async () => {
    montar(ID_BRUNO);
    const u = userEvent.setup();
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Bruno' });
    screen.getByRole('button', { name: 'Está tudo certo' }).focus();
    await u.keyboard('{Enter}');
    expect(await screen.findByRole('status')).toHaveTextContent('Pronto!');
  });
});

describe('SecaoPerfil sozinha (como a S12 e a S13 usam: só props, sem buscar nada)', () => {
  const secao: SecaoMontada = {
    id: 'escola',
    titulo: 'Escola e estudo',
    itens: [
      {
        pergunta_id: 'E01_sentar',
        titulo: 'Onde eu gosto de sentar',
        sensivel: false,
        visibilidade_padrao: ['professor'],
        entradas: [
          {
            origem: 'eu',
            relacao: null,
            relacao_rotulo: null,
            selo: '',
            nome_grupo: 'Resposta de Bruno',
            valores: ['porta'],
            rotulos: ['Perto da porta'],
            texto_outro: null,
            nao_sei: false,
            e_acrescimo: false,
            criado_em: '2026-11-20T10:00:00-03:00',
          },
          {
            origem: 'familia',
            relacao: 'avo',
            relacao_rotulo: 'avó ou avô',
            selo: 'A família diz (avó ou avô)',
            nome_grupo: 'A família diz (avó ou avô)',
            valores: [],
            rotulos: ['Longe da janela'],
            texto_outro: 'Longe da janela',
            nao_sei: false,
            e_acrescimo: true,
            criado_em: '2026-11-20T11:00:00-03:00',
          },
        ],
      },
    ],
  };

  it('desenha título, item, selos e respostas lado a lado, sem rota nem repositório', () => {
    render(<SecaoPerfil secao={secao} revisadoEm="2026-11-20T15:00:00Z" />);
    const regiao = screen.getByRole('region', { name: 'Escola e estudo' });
    expect(within(regiao).getByText('Revisado em 20/11/2026')).toBeVisible();
    expect(
      within(regiao).getByRole('heading', { level: 3, name: 'Onde eu gosto de sentar' }),
    ).toBeVisible();
    // a pessoa sozinha não tem selo; a família num grupo próprio, com o selo dela
    expect(within(regiao).queryByText('Eu digo')).toBeNull();
    expect(regiao.querySelectorAll('.selo-perfil')).toHaveLength(1);
    expect(within(regiao).getByText('Perto da porta')).toBeVisible();
    expect(within(regiao).getByText('A família diz (avó ou avô)')).toBeVisible();
    expect(within(regiao).getByText('Longe da janela')).toBeVisible();
    const grupos = within(regiao).getAllByRole('group');
    expect(grupos).toHaveLength(2);
    expect(grupos[0]).toHaveAccessibleName('Resposta de Bruno');
    expect(grupos[1]).toHaveAccessibleName('A família diz (avó ou avô)');
    expect(within(grupos[0] as HTMLElement).getByText('Perto da porta')).toBeVisible();
    expect(within(grupos[0] as HTMLElement).queryByText('Longe da janela')).toBeNull();
    expect(within(grupos[1] as HTMLElement).getByText('Longe da janela')).toBeVisible();
  });

  it('cada resposta é uma bolinha de lista; texto livre longo vira parágrafo', () => {
    const longo = 'Prefiro avisar com antecedência quando o horário da aula muda, por favor.';
    const comTexto: SecaoMontada = {
      ...secao,
      itens: [
        {
          ...(secao.itens[0] as SecaoMontada['itens'][number]),
          entradas: [
            {
              ...(secao.itens[0]?.entradas[0] as SecaoMontada['itens'][number]['entradas'][number]),
              valores: ['porta'],
              rotulos: ['Perto da porta', `Outro: "${longo}"`],
              texto_outro: longo,
            },
          ],
        },
      ],
    };
    render(<SecaoPerfil secao={comTexto} />);
    const regiao = screen.getByRole('region', { name: 'Escola e estudo' });
    const bolinhas = within(regiao)
      .getAllByRole('listitem')
      .filter((li) => li.classList.contains('bolha'));
    expect(bolinhas.map((b) => b.textContent)).toEqual(['Perto da porta']);
    // parágrafo só com o texto da pessoa, sem "Outro:" nem aspas
    expect(within(regiao).getByText(longo).tagName).toBe('P');
    expect(regiao.textContent).not.toContain('Outro');
  });

  it('texto livre curto vira bolinha só com o texto, sem "Outro:" nem aspas', () => {
    const base = secao.itens[0] as SecaoMontada['itens'][number];
    const comTexto: SecaoMontada = {
      ...secao,
      itens: [
        {
          ...base,
          entradas: [
            {
              ...(base.entradas[0] as SecaoMontada['itens'][number]['entradas'][number]),
              rotulos: ['Perto da porta', 'Outro: "trens"'],
              texto_outro: 'trens',
            },
          ],
        },
      ],
    };
    render(<SecaoPerfil secao={comTexto} />);
    const bolinhas = screen
      .getAllByRole('listitem')
      .filter((li) => li.classList.contains('bolha'))
      .map((b) => b.textContent);
    expect(bolinhas).toEqual(['Perto da porta', 'trens']);
  });

  it('sem data de revisão, a linha não aparece', () => {
    render(<SecaoPerfil secao={secao} />);
    expect(screen.queryByText(/Revisado em/)).toBeNull();
  });

  it('seção de crise mostra o aviso fixo no topo; outra seção não (regra 7)', () => {
    const { rerender } = render(<SecaoPerfil secao={{ ...secao, id: 'crise', titulo: 'Crise' }} />);
    const aviso = screen.getByRole('note');
    expect(aviso).toHaveTextContent('Não use contenção física, ameaças ou castigo.');
    expect(aviso).toHaveTextContent('Este perfil não é documento médico.');
    // vem antes dos itens
    const lista = document.querySelector('.itens-perfil');
    expect(
      aviso.compareDocumentPosition(lista as Node) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    rerender(<SecaoPerfil secao={secao} />);
    expect(screen.queryByRole('note')).toBeNull();
  });

  it('o botão "Ouvir esta seção" diz de qual seção é e começa pelo texto visível (F10)', () => {
    vi.stubGlobal('speechSynthesis', {
      getVoices: () => [{ lang: 'pt-BR', name: 'v', localService: true, default: true }],
      speak: vi.fn(),
      cancel: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal('SpeechSynthesisUtterance', class {});
    render(<SecaoPerfil secao={secao} />);
    const botao = screen.getByRole('button', { name: 'Ouvir esta seção: Escola e estudo' });
    expect(botao).toHaveTextContent('Ouvir esta seção');
    vi.unstubAllGlobals();
  });
});

describe('título da aba do perfil (F5)', () => {
  it('"Perfil de [nome] — Prisma" enquanto a tela está aberta e o padrão ao sair', async () => {
    document.title = APP_NAME;
    const { unmount } = montar(ID_THEO);
    await screen.findByRole('heading', { level: 1, name: 'Perfil de Theo' });
    await waitFor(() => expect(document.title).toBe(`Perfil de Theo — ${APP_NAME}`));
    unmount();
    expect(document.title).toBe(APP_NAME);
  });
});
