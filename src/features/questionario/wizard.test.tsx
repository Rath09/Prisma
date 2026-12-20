// Teste de integração do wizard (S08): o app de verdade (rotas, Layout, repositório localStorage,
// JSON real), num roteador de memória. Dados fictícios: Bruno (24 anos) e Theo (8 anos).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { APP_NAME } from '../../app/constantes';
import { rotas } from '../../app/routes';
import { repositorioPerfil } from '../../lib/repositorio';

type Usuario = ReturnType<typeof userEvent.setup>;

function montar(url: string) {
  const router = createMemoryRouter(rotas, { initialEntries: [url] });
  const tela = render(<RouterProvider router={router} />);
  return { router, ...tela };
}

const raiz = () => document.documentElement;

async function naPergunta(titulo: string | RegExp) {
  return screen.findByRole('heading', { level: 1, name: titulo });
}

async function continuar(u: Usuario) {
  await u.click(screen.getByRole('button', { name: 'Continuar' }));
}

async function escolher(u: Usuario, rotulo: string) {
  const opcao =
    screen.queryByRole('radio', { name: rotulo }) ?? screen.getByRole('checkbox', { name: rotulo });
  await u.click(opcao);
}

/** A01 e A11 a A13 (D19: a comunicação vem antes de tudo) de um adulto que responde sozinho (Bruno). */
async function comunicacaoAdulto(u: Usuario, como: string | null = 'Lendo') {
  await naPergunta('Quem está respondendo?');
  await escolher(u, 'Só eu');
  await continuar(u);
  await naPergunta('Você prefere ler, ouvir ou ver figuras?');
  if (como) {
    await escolher(u, como);
    await continuar(u);
  } else {
    await u.click(screen.getByRole('button', { name: 'Pular' })); // sem escolha: fica o padrão
  }
  await naPergunta('Você prefere textos curtos ou completos?');
  await escolher(u, 'Completos, com mais detalhes');
  await continuar(u);
  await naPergunta('Quer pausas para descansar?');
  await escolher(u, 'Tudo bem seguir sem pausas');
  await continuar(u);
}

/** A01, A11–A13 e A03 a A08 de um adulto que responde sozinho (Bruno), até chegar em A09. */
async function aberturaAdultoAteA09(u: Usuario, como: string | null = 'Lendo') {
  await comunicacaoAdulto(u, como);
  await naPergunta('Meu nome ou apelido');
  await u.type(screen.getByRole('textbox', { name: 'Meu nome ou apelido' }), 'Bruno');
  await continuar(u);
  await naPergunta('Minha idade');
  await escolher(u, '18 anos ou mais');
  await continuar(u);
  await naPergunta(/aprender e fazer/);
  await escolher(u, 'Trabalho');
  await continuar(u);
  await naPergunta(/cuidado/);
  await escolher(u, 'Nenhum destes');
  await continuar(u);
  await naPergunta(/Quer contar alguma destas condições/);
}

beforeEach(() => {
  window.localStorage.clear();
});

describe('ordem da abertura (D19)', () => {
  it('perfil novo: quem responde, como prefere, texto e ritmo; só depois nome e idade', async () => {
    const u = userEvent.setup();
    montar('/perfil/novo');
    await comunicacaoAdulto(u);
    await naPergunta('Meu nome ou apelido'); // A03, com A02 pulada porque A01 = "Só eu"
    await u.type(screen.getByRole('textbox'), 'Bruno');
    await continuar(u);
    await naPergunta('Minha idade'); // A04
  });

  it('o título da aba na abertura é "Antes de começar — Prisma"', async () => {
    montar('/perfil/novo');
    await naPergunta('Quem está respondendo?');
    expect(document.title).toBe(`Antes de começar — ${APP_NAME}`);
  });

  it('com ajuda: a relação (A02) vem logo depois de A13 e antes do nome', async () => {
    const u = userEvent.setup();
    montar('/perfil/novo');
    await naPergunta('Quem está respondendo?');
    await escolher(u, 'Eu, com ajuda');
    await continuar(u);
    await naPergunta('Você prefere ler, ouvir ou ver figuras?');
    await u.click(screen.getByRole('button', { name: 'Pular' }));
    await naPergunta('Você prefere textos curtos ou completos?');
    await u.click(screen.getByRole('button', { name: 'Pular' }));
    await naPergunta('Quer pausas para descansar?');
    await u.click(screen.getByRole('button', { name: 'Pular' }));
    await naPergunta('Quem está me ajudando?'); // A02
    await escolher(u, 'Mãe ou pai');
    await continuar(u);
    await naPergunta('Meu nome ou apelido');
  });

  it('antes de A03 e A04 o texto da família não quebra: "[nome]" vira "a pessoa"', async () => {
    const u = userEvent.setup();
    montar('/perfil/novo');
    await naPergunta('Quem está respondendo?');
    await escolher(u, 'Família, no lugar da pessoa');
    await continuar(u);
    await naPergunta('Você prefere ler, ouvir ou ver figuras?');
    expect(document.body.textContent).not.toContain('[nome]');
  });
});

describe('A11 (como prefere) liga ou desliga as figuras na hora (D19)', () => {
  it('antes de responder A11 vale o padrão da abertura, com algumas figuras (D18)', async () => {
    const u = userEvent.setup();
    montar('/perfil/novo');
    await naPergunta('Quem está respondendo?');
    // O atributo chega por efeito, depois do título aparecer: espera, sem afrouxar o valor.
    await waitFor(() => expect(raiz()).toHaveAttribute('data-figuras', 'algumas'));
    await escolher(u, 'Só eu');
    await continuar(u);
    await naPergunta('Você prefere ler, ouvir ou ver figuras?');
    await waitFor(() => expect(raiz()).toHaveAttribute('data-figuras', 'algumas'));
    expect(screen.getByRole('radio', { name: 'Lendo' })).not.toBeChecked(); // sem marca de saída
  });

  it('"Lendo": as figuras somem já na escolha e ficam sumidas nas perguntas seguintes', async () => {
    const u = userEvent.setup();
    montar('/perfil/novo');
    await naPergunta('Quem está respondendo?');
    await escolher(u, 'Só eu');
    await continuar(u);
    await naPergunta('Você prefere ler, ouvir ou ver figuras?');
    await escolher(u, 'Lendo');
    expect(raiz()).toHaveAttribute('data-figuras', 'nenhuma'); // troca imediata, antes de Continuar
    await continuar(u);
    await naPergunta('Você prefere textos curtos ou completos?');
    expect(raiz()).toHaveAttribute('data-figuras', 'nenhuma');
    expect(raiz()).toHaveAttribute('data-leitura', 'ler');
  });

  it('"Ouvindo em voz alta": figuras somem e o ouvir sozinho liga', async () => {
    const u = userEvent.setup();
    montar('/perfil/novo');
    await comunicacaoAdulto(u, 'Ouvindo em voz alta');
    expect(raiz()).toHaveAttribute('data-figuras', 'nenhuma');
    expect(raiz()).toHaveAttribute('data-leitura', 'ouvir');
  });

  it('"Com figuras": modo figuras completo', async () => {
    const u = userEvent.setup();
    montar('/perfil/novo');
    await comunicacaoAdulto(u, 'Com figuras');
    expect(raiz()).toHaveAttribute('data-figuras', 'todas');
    expect(raiz()).toHaveAttribute('data-leitura', 'figuras');
  });

  it('"Não sei" e "Pular" em A11 mantêm o padrão com algumas figuras', async () => {
    const u = userEvent.setup();
    montar('/perfil/novo');
    await naPergunta('Quem está respondendo?');
    await escolher(u, 'Só eu');
    await continuar(u);
    await naPergunta('Você prefere ler, ouvir ou ver figuras?');
    await u.click(screen.getByRole('button', { name: /Não sei/ }));
    await naPergunta('Você prefere textos curtos ou completos?');
    expect(raiz()).toHaveAttribute('data-figuras', 'algumas');
    await u.click(screen.getByRole('button', { name: /Voltar/ }));
    await u.click(screen.getByRole('button', { name: /Pular/ }));
    await naPergunta('Você prefere textos curtos ou completos?');
    expect(raiz()).toHaveAttribute('data-figuras', 'algumas');
    expect(raiz()).toHaveAttribute('data-leitura', 'ler');
  });
});

describe('abertura nos três modos', () => {
  it('adulto que lê: sem condição, fica o padrão; segue para o núcleo', async () => {
    const u = userEvent.setup();
    const { router } = montar('/perfil/novo');
    await aberturaAdultoAteA09(u);
    await u.click(screen.getByRole('button', { name: 'Pular' }));

    await naPergunta('Coisas que eu gosto');
    expect(raiz()).toHaveAttribute('data-leitura', 'ler');
    expect(raiz()).not.toHaveAttribute('data-fonte');
    expect(router.state.location.pathname).toMatch(/^\/perfil\/.+\/questionario$/);
    expect(screen.getByText(/^Pergunta 1 de \d+$/)).toBeInTheDocument();
  });

  /** Theo (8 anos, com a mãe): A01, A11 (`como`, ou Pular), A12 e A13 puladas, A02, A03, A04, A05, A07, A08. */
  async function theoAteA09(u: Usuario, como: string | null) {
    await naPergunta('Quem está respondendo?');
    await escolher(u, 'Eu, com ajuda');
    await continuar(u);
    await naPergunta('Você prefere ler, ouvir ou ver figuras?');
    if (como) {
      await escolher(u, como);
      await continuar(u);
    } else {
      await u.click(screen.getByRole('button', { name: 'Pular' }));
    }
    await naPergunta('Você prefere textos curtos ou completos?');
    await u.click(screen.getByRole('button', { name: 'Pular' }));
    await naPergunta('Quer pausas para descansar?');
    await u.click(screen.getByRole('button', { name: 'Pular' }));
    await naPergunta('Quem está me ajudando?');
    await escolher(u, 'Mãe ou pai');
    await continuar(u);
    await naPergunta('Meu nome ou apelido');
    await u.type(screen.getByRole('textbox'), 'Theo');
    await continuar(u);
    await naPergunta('Minha idade');
    await escolher(u, 'Até 11 anos');
    await continuar(u);

    // Consentimento (LGPD art. 14): fala com o responsável, com o aviso para a criança.
    await naPergunta(/responsável legal por Theo/);
    expect(screen.getByText('Chame um adulto responsável para esta parte.')).toBeInTheDocument();
    await escolher(u, 'Sim, autorizo');
    await continuar(u);

    await naPergunta(/aprender e fazer/);
    expect(screen.queryByRole('checkbox', { name: 'Trabalho' })).not.toBeInTheDocument();
    await escolher(u, 'Escola ou estudo');
    await continuar(u);
    await naPergunta(/cuidado/);
    await escolher(u, 'Casa e cuidadores');
    await continuar(u);

    await naPergunta(/Quer contar se é autista/);
  }

  it('criança que pulou A11: o preset criança entra ao fim de A09 (figuras, fonte grande)', async () => {
    const u = userEvent.setup();
    montar('/perfil/novo');
    await theoAteA09(u, null);
    expect(raiz()).not.toHaveAttribute('data-fonte'); // preset ainda não entrou
    expect(raiz()).toHaveAttribute('data-figuras', 'algumas');
    await u.click(screen.getByRole('button', { name: 'Pular' }));

    await screen.findByText(/^Pergunta 1 de \d+$/); // já no questionário
    expect(raiz()).toHaveAttribute('data-leitura', 'figuras');
    expect(raiz()).toHaveAttribute('data-fonte', 'grande');
    expect(raiz()).toHaveAttribute('data-figuras', 'todas');
  });

  it('criança que escolheu "Lendo" em A11: a escolha vence o preset criança que vem depois', async () => {
    const u = userEvent.setup();
    montar('/perfil/novo');
    await theoAteA09(u, 'Lendo');
    expect(raiz()).toHaveAttribute('data-figuras', 'nenhuma');
    await u.click(screen.getByRole('button', { name: 'Pular' }));

    await screen.findByText(/^Pergunta 1 de \d+$/);
    expect(raiz()).toHaveAttribute('data-leitura', 'ler'); // escolha da pessoa
    expect(raiz()).toHaveAttribute('data-figuras', 'nenhuma'); // escolha da pessoa
    expect(raiz()).toHaveAttribute('data-fonte', 'grande'); // o resto do preset fica
  });

  it('dislexia, A11 pulada: o preset entra ao fim de A09 (ouvir, figuras, fonte grande)', async () => {
    const u = userEvent.setup();
    montar('/perfil/novo');
    await aberturaAdultoAteA09(u, null);
    await escolher(u, 'Tenho dislexia');
    expect(raiz()).toHaveAttribute('data-leitura', 'ler'); // ainda em A09
    expect(raiz()).toHaveAttribute('data-figuras', 'algumas');
    await continuar(u);

    await naPergunta(/Mostrar sua condição no seu perfil\? Se não/); // A10, texto completo escolhido em A12
    expect(screen.getByRole('radio', { name: 'Não, só para adaptar' })).toBeChecked();
    expect(raiz()).toHaveAttribute('data-leitura', 'ouvir');
    expect(raiz()).toHaveAttribute('data-fonte', 'grande');
    expect(raiz()).toHaveAttribute('data-figuras', 'todas');
  });

  it('dislexia, "Lendo" em A11: a escolha vence o preset de A09 (ler, sem figuras), o resto fica', async () => {
    const u = userEvent.setup();
    montar('/perfil/novo');
    await aberturaAdultoAteA09(u, 'Lendo');
    await escolher(u, 'Tenho dislexia');
    await continuar(u);

    await naPergunta(/Mostrar sua condição no seu perfil\? Se não/);
    expect(raiz()).toHaveAttribute('data-leitura', 'ler');
    expect(raiz()).toHaveAttribute('data-figuras', 'nenhuma');
    expect(raiz()).toHaveAttribute('data-fonte', 'grande');
  });
});

describe('Não sei e Pular marcados ao voltar', () => {
  const tituloA11 = 'Você prefere ler, ouvir ou ver figuras?';

  it('ao voltar à pergunta, o botão escolhido continua com aria-pressed="true"', async () => {
    const u = userEvent.setup();
    montar('/perfil/novo');
    await naPergunta('Quem está respondendo?');
    await escolher(u, 'Só eu');
    await continuar(u);
    await naPergunta(tituloA11);

    await u.click(screen.getByRole('button', { name: /Não sei/ }));
    await naPergunta('Você prefere textos curtos ou completos?'); // seguiu adiante
    await u.click(screen.getByRole('button', { name: /Voltar/ }));
    await naPergunta(tituloA11);
    expect(screen.getByRole('button', { name: /Não sei/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Pular/ })).toHaveAttribute('aria-pressed', 'false');

    await u.click(screen.getByRole('button', { name: /Pular/ }));
    await naPergunta('Você prefere textos curtos ou completos?');
    await u.click(screen.getByRole('button', { name: /Voltar/ }));
    await naPergunta(tituloA11);
    expect(screen.getByRole('button', { name: /Pular/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Não sei/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });
});

describe('salvamento e navegação', () => {
  it('recarregar a página volta na mesma pergunta; Voltar não perde nada', async () => {
    const u = userEvent.setup();
    const primeira = montar('/perfil/novo');
    await naPergunta('Quem está respondendo?');
    await escolher(u, 'Só eu');
    await continuar(u);
    await naPergunta('Você prefere ler, ouvir ou ver figuras?');
    await escolher(u, 'Ouvindo em voz alta');
    await continuar(u);
    await naPergunta('Você prefere textos curtos ou completos?');
    const { pathname, search } = primeira.router.state.location;
    expect(search).toMatch(/^\?rascunho=/);
    primeira.unmount();

    // "Recarregou": app novo, mesma URL, mesmo localStorage.
    montar(pathname + search);
    await naPergunta('Você prefere textos curtos ou completos?');
    await u.click(screen.getByRole('button', { name: /Voltar/ }));
    await naPergunta('Você prefere ler, ouvir ou ver figuras?');
    expect(screen.getByRole('radio', { name: 'Ouvindo em voz alta' })).toBeChecked();
    await u.click(screen.getByRole('button', { name: /Voltar/ }));
    await naPergunta('Quem está respondendo?');
    expect(screen.getByRole('radio', { name: 'Só eu' })).toBeChecked();
  });

  it('o X "Parar e continuar depois" leva a Meus perfis com o aviso, e a posição fica guardada', async () => {
    const u = userEvent.setup();
    const primeira = montar('/perfil/novo');
    await naPergunta('Quem está respondendo?');
    await escolher(u, 'Só eu');
    await continuar(u);
    await naPergunta('Você prefere ler, ouvir ou ver figuras?');
    const url = primeira.router.state.location.pathname + primeira.router.state.location.search;

    await u.click(screen.getByRole('button', { name: 'Parar e continuar depois' }));
    await screen.findByRole('heading', { level: 1, name: 'Meus perfis' });
    expect(screen.getByRole('status')).toHaveTextContent(
      'Tudo salvo. Depois, continue de onde parou.',
    );
    primeira.unmount();

    // Voltou: retoma na pergunta em que parou, com a resposta anterior no lugar.
    montar(url);
    await naPergunta('Você prefere ler, ouvir ou ver figuras?');
    await u.click(screen.getByRole('button', { name: /Voltar/ }));
    await naPergunta('Quem está respondendo?');
    expect(screen.getByRole('radio', { name: 'Só eu' })).toBeChecked();
  });

  it('o X do cabeçalho se chama "Parar e continuar depois", fica ao lado da barra e não rouba o lugar do Continuar', async () => {
    const { container } = montar('/perfil/novo');
    await naPergunta('Quem está respondendo?');
    const parar = screen.getByRole('button', { name: 'Parar e continuar depois' });
    const cabeca = container.querySelector('.pergunta-cabeca') as HTMLElement;
    expect(cabeca).toContainElement(parar); // no cabeçalho fixo, junto da barra de progresso
    // S46: texto curto "Pausar" visível ao lado do X; o nome acessível inteiro continua o aria-label,
    // e o texto visível fica escondido do leitor de tela (não lê duas vezes).
    expect(parar.textContent).toBe('Pausar');
    expect(within(parar).getByText('Pausar')).toHaveAttribute('aria-hidden', 'true');
    expect(parar.className).toContain('pergunta-fechar'); // alvo de 44 px no CSS (questionario.css)
    expect(within(cabeca).getByText(/^Antes de começar/)).toBeInTheDocument();
    const grupo = screen.getByRole('group', { name: 'Ações da pergunta' });
    expect(grupo).not.toContainElement(parar); // fora da fileira Voltar/Não sei/Pular/Continuar
    expect(within(grupo).getByRole('button', { name: 'Continuar' })).toBeInTheDocument();
  });

  it('o título da pergunta fica no balão do esquilo, com o Ouvir; o rodapé fixo guarda as ações', async () => {
    const { container } = montar('/perfil/novo');
    const titulo = await naPergunta('Quem está respondendo?');
    const balao = container.querySelector('.balao') as HTMLElement;
    expect(balao).toContainElement(titulo);
    expect(container.querySelector('.balao-linha img.mascote')).toHaveAttribute('alt', '');
    const rodape = container.querySelector('.pergunta-rodape') as HTMLElement;
    expect(within(rodape).getByRole('group', { name: 'Ações da pergunta' })).toBeInTheDocument();
    expect(within(rodape).getByRole('button', { name: 'Continuar' })).toBeInTheDocument();
    // S46: a frase sai do rodapé fixo e fica no corpo, logo abaixo das opções.
    expect(within(rodape).queryByRole('status')).toBeNull();
    const corpo = container.querySelector('.pergunta-corpo') as HTMLElement;
    expect(within(corpo).getByText('Tudo é salvo sozinho.')).toHaveAttribute('role', 'status');
  });

  it('a ordem do teclado: X, título (foco ao abrir), opções, Voltar/Não sei/Pular, Continuar', async () => {
    const u = userEvent.setup();
    montar('/perfil/novo');
    await naPergunta('Quem está respondendo?');
    await escolher(u, 'Só eu');
    await continuar(u);
    await naPergunta('Você prefere ler, ouvir ou ver figuras?');
    const focaveis = [...document.querySelectorAll<HTMLElement>('main button, main input')].map(
      (e) => e.getAttribute('aria-label') ?? e.textContent?.replace('←', '').trim() ?? e.id,
    );
    expect(focaveis[0]).toBe('Parar e continuar depois');
    expect(focaveis.slice(-4)).toEqual(['Voltar', 'Não sei', 'Pular', 'Continuar']);
  });

  it('a grade de 2 colunas só vem no modo figuras, e só em pergunta que tem pictogramas', async () => {
    const u = userEvent.setup();
    const { container } = montar('/perfil/novo');
    await comunicacaoAdulto(u, 'Com figuras');
    await naPergunta('Meu nome ou apelido'); // sem opções: nada de grade
    expect(container.querySelector('.opcoes-grade')).toBeNull();
    await u.type(screen.getByRole('textbox'), 'Bruno');
    await continuar(u);
    await naPergunta('Minha idade');
    await escolher(u, '18 anos ou mais');
    await continuar(u);
    await naPergunta(/aprender e fazer/); // A07: cada opção tem pictograma
    expect(container.querySelector('.opcoes.opcoes-grade')).not.toBeNull();
  });

  it('fora do modo figuras (Lendo), a mesma pergunta continua em lista', async () => {
    const u = userEvent.setup();
    const { container } = montar('/perfil/novo');
    await comunicacaoAdulto(u, 'Lendo');
    await naPergunta('Meu nome ou apelido');
    await u.type(screen.getByRole('textbox'), 'Bruno');
    await continuar(u);
    await naPergunta('Minha idade');
    await escolher(u, '18 anos ou mais');
    await continuar(u);
    await naPergunta(/aprender e fazer/);
    expect(container.querySelector('.opcoes-grade')).toBeNull();
    expect(container.querySelector('.opcoes')).not.toBeNull();
  });

  it('Continuar sem resposta avisa e mostra as saídas; Não sei avança', async () => {
    const u = userEvent.setup();
    montar('/perfil/novo');
    await naPergunta('Quem está respondendo?');
    await continuar(u);
    expect(screen.getByRole('alert')).toHaveTextContent('Não sei');
    await u.click(screen.getByRole('button', { name: 'Não sei' }));
    await naPergunta('Você prefere ler, ouvir ou ver figuras?');
  });

  it('rascunho da ordem antiga (A11–A13 depois de A09) retoma em A11 sem perder respostas', async () => {
    const id = await repositorioPerfil.criar();
    await repositorioPerfil.salvarResposta(id, 'A01_quem_responde', { valores: ['eu'] });
    await repositorioPerfil.salvarResposta(id, 'A03_nome', { valores: [], texto_outro: 'Bruno' });
    await repositorioPerfil.salvarResposta(id, 'A04_faixa', { valores: ['adulto'] });
    await repositorioPerfil.salvarResposta(id, 'A07_contextos_fazer', { valores: ['trabalho'] });
    await repositorioPerfil.salvarResposta(id, 'A08_contextos_cuidado', { valores: ['nenhum'] });
    await repositorioPerfil.salvarResposta(id, 'A09_condicao', { valores: ['dislexia'] });
    await repositorioPerfil.salvarPosicao(id, 'A10_mostrar_condicao'); // onde a ordem antiga o deixou
    const u = userEvent.setup();
    montar(`/perfil/novo?rascunho=${id}`);

    // A11 nunca foi respondida e agora vem antes: é onde ele retoma. O preset de A09 já vale
    // (dislexia: texto curto, fonte grande, e a marca em "Ouvir" que o preset escolheu).
    await naPergunta('Ler, ouvir ou figuras?');
    expect(raiz()).toHaveAttribute('data-fonte', 'grande');
    expect(screen.getByRole('radio', { name: 'Ouvir' })).toBeChecked();
    await escolher(u, 'Ler');
    await continuar(u);
    await u.click(screen.getByRole('button', { name: 'Pular' })); // A12
    await u.click(screen.getByRole('button', { name: 'Pular' })); // A13

    // Nome e idade continuam respondidos, e A09 também.
    await naPergunta(/nome ou apelido/i);
    expect(screen.getByRole('textbox')).toHaveValue('Bruno');
    await continuar(u);
    await naPergunta(/idade/i);
    expect(screen.getByRole('radio', { name: /18 anos ou mais/ })).toBeChecked();
    const salvo = await repositorioPerfil.carregar(id);
    expect(salvo?.respostas.A09_condicao?.valores).toEqual(['dislexia']);
    expect(salvo?.respostas.A11_como_prefere?.valores).toEqual(['ler']);
  });

  it('rascunho antigo parado em A11 continua em A11', async () => {
    const id = await repositorioPerfil.criar();
    await repositorioPerfil.salvarResposta(id, 'A01_quem_responde', { valores: ['eu'] });
    await repositorioPerfil.salvarResposta(id, 'A04_faixa', { valores: ['adulto'] });
    await repositorioPerfil.salvarResposta(id, 'A09_condicao', { valores: [], pulou: true });
    await repositorioPerfil.salvarPosicao(id, 'A11_como_prefere');
    montar(`/perfil/novo?rascunho=${id}`);
    await naPergunta(/Você prefere ler, ouvir ou ver figuras|Ler, ouvir ou figuras/);
  });

  it('aprofundamento mostra "Mais 1 pergunta sobre isso"; módulo crise tem o aviso fixo', async () => {
    const id = await repositorioPerfil.criar();
    await repositorioPerfil.salvarResposta(id, 'A01_quem_responde', { valores: ['eu'] });
    await repositorioPerfil.salvarResposta(id, 'A04_faixa', { valores: ['adulto'] });
    await repositorioPerfil.salvarResposta(id, 'A08_contextos_cuidado', { valores: ['crise'] });
    await repositorioPerfil.salvarResposta(id, 'N03_comunico', { valores: ['figuras'] });
    await repositorioPerfil.salvarPosicao(id, 'N03a_caa');
    const u = userEvent.setup();
    const primeira = montar(`/perfil/${id}/questionario`);
    await naPergunta('Qual app ou prancha eu uso?');
    expect(screen.getByText('Mais 1 pergunta sobre isso')).toBeInTheDocument();
    expect(document.title).toBe(`Mais 1 pergunta sobre isso — ${APP_NAME}`);
    await u.click(screen.getByRole('button', { name: 'Pular' }));
    await screen.findByText(/^Pergunta \d+ de \d+$/);
    expect(document.title).toMatch(new RegExp(`^Pergunta \\d+ de \\d+ — ${APP_NAME}$`));
    primeira.unmount();

    // Essencial pronto e a pessoa parou no meio do bloco "Momentos de crise": volta nele.
    for (const pid of ['N03a_caa', 'N01_gosto', 'N05_incomoda', 'N08_acalma', 'N10_pedir_ajuda']) {
      await repositorioPerfil.salvarResposta(id, pid, { valores: ['x'] });
    }
    for (const pid of ['N11_importante', 'N12_recado', 'N13_mais', 'K01_durante']) {
      await repositorioPerfil.salvarResposta(id, pid, { valores: ['x'] });
    }
    await repositorioPerfil.salvarPosicao(id, 'K02_toque');
    montar(`/perfil/${id}/questionario`);
    await naPergunta('Toque numa crise, para mim é');
    expect(screen.getByText('Momentos de crise: 2 de 4')).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(
      'Não use contenção física, ameaças ou castigo.',
    );
  });

  it('perfil que não existe mostra o erro com saída', async () => {
    montar('/perfil/nao-existe/questionario');
    await naPergunta('Não encontramos este perfil.');
    expect(screen.getByRole('link', { name: 'Começar um perfil novo' })).toHaveAttribute(
      'href',
      '/perfil/novo',
    );
  });
});

describe('sugestão de ler sozinho (camada 3, S20)', () => {
  const SUGESTAO = 'Quer que eu leia as perguntas sozinho?';

  function fingirVozPtBr() {
    const sintese = {
      getVoices: () => [{ lang: 'pt-BR', name: 'v', localService: true, default: true }],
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

  /** Adulto que lê (Bruno), com a abertura pronta, na primeira pergunta do núcleo. */
  async function noNucleo() {
    const id = await repositorioPerfil.criar();
    await repositorioPerfil.salvarResposta(id, 'A01_quem_responde', { valores: ['eu'] });
    await repositorioPerfil.salvarResposta(id, 'A04_faixa', { valores: ['adulto'] });
    await repositorioPerfil.salvarResposta(id, 'A08_contextos_cuidado', { valores: ['nenhum'] });
    montar(`/perfil/${id}/questionario`);
    await screen.findByText(/^Pergunta 1 de \d+$/);
    return id;
  }

  async function ouvirEPular(u: Usuario) {
    await u.click(screen.getByRole('button', { name: 'Ouvir a pergunta' }));
    await u.click(screen.getByRole('button', { name: 'Pular' }));
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('aparece depois de "Ouvir" em 3 telas, com dois botões claros; "Agora não" some e não volta', async () => {
    fingirVozPtBr();
    const u = userEvent.setup();
    const id = await noNucleo();

    await ouvirEPular(u);
    await ouvirEPular(u);
    expect(screen.queryByText(SUGESTAO)).toBeNull();
    await u.click(screen.getByRole('button', { name: 'Ouvir a pergunta' }));
    expect(screen.getByText(SUGESTAO)).toBeInTheDocument();
    expect(screen.getByText(SUGESTAO)).toHaveAttribute('role', 'status');
    expect(screen.getByRole('button', { name: 'Sim, pode ler' })).toBeInTheDocument();

    await u.click(screen.getByRole('button', { name: 'Agora não' }));
    expect(screen.queryByText(SUGESTAO)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Sim, pode ler' })).toBeNull();
    // O foco volta para a pergunta, não fica perdido.
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();

    // Mesmo continuando a usar o "Ouvir", a sugestão recusada não volta.
    await u.click(screen.getByRole('button', { name: 'Pular' }));
    await ouvirEPular(u);
    await ouvirEPular(u);
    await u.click(screen.getByRole('button', { name: 'Ouvir a pergunta' }));
    expect(screen.queryByText(SUGESTAO)).toBeNull();
    expect((await repositorioPerfil.carregar(id))?.adaptacao?.sugestaoLeitura).toBe('recusada');
  });

  it('seguir adiante sem responder vale como "Agora não": não insiste', async () => {
    fingirVozPtBr();
    const u = userEvent.setup();
    const id = await noNucleo();
    await ouvirEPular(u);
    await ouvirEPular(u);
    await u.click(screen.getByRole('button', { name: 'Ouvir a pergunta' }));
    expect(screen.getByText(SUGESTAO)).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Pular' }));
    expect(screen.queryByText(SUGESTAO)).toBeNull();
    expect((await repositorioPerfil.carregar(id))?.adaptacao?.sugestaoLeitura).toBe('recusada');
  });

  it('aceitar liga a leitura sozinha, guarda e oferece "Parar de ler sozinho"', async () => {
    const sintese = fingirVozPtBr();
    const u = userEvent.setup();
    const id = await noNucleo();
    await ouvirEPular(u);
    await ouvirEPular(u);
    await u.click(screen.getByRole('button', { name: 'Ouvir a pergunta' }));
    await u.click(screen.getByRole('button', { name: 'Sim, pode ler' }));

    expect(screen.getByText('Certo. Vou ler cada pergunta sozinho.')).toBeInTheDocument();
    const parar = screen.getByRole('button', { name: 'Parar de ler sozinho' });
    expect(parar).toHaveFocus();
    expect(await repositorioPerfil.carregar(id)).toMatchObject({
      adaptacao: { sugestaoLeitura: 'aceita', leituraAutomatica: true },
    });

    // A próxima pergunta é lida sem tocar em nada.
    sintese.speak.mockClear();
    await u.click(screen.getByRole('button', { name: 'Pular' }));
    expect(sintese.speak).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Parar de ler sozinho' })).toBeInTheDocument();

    await u.click(screen.getByRole('button', { name: 'Parar de ler sozinho' }));
    expect(screen.queryByRole('button', { name: 'Parar de ler sozinho' })).toBeNull();
    expect(screen.getByText(/parei de ler sozinho/)).toBeInTheDocument();
    sintese.speak.mockClear();
    await u.click(screen.getByRole('button', { name: 'Pular' }));
    expect(sintese.speak).not.toHaveBeenCalled();
    expect((await repositorioPerfil.carregar(id))?.adaptacao?.leituraAutomatica).toBe(false);
  });

  it('sem voz pt-BR: nem o "Ouvir" nem a sugestão aparecem', async () => {
    const u = userEvent.setup();
    await noNucleo();
    expect(screen.queryByRole('button', { name: 'Ouvir a pergunta' })).toBeNull();
    await u.click(screen.getByRole('button', { name: 'Pular' }));
    expect(screen.queryByText(SUGESTAO)).toBeNull();
  });

  it('na abertura a sugestão não aparece (ela já pergunta como a pessoa prefere)', async () => {
    fingirVozPtBr();
    const u = userEvent.setup();
    montar('/perfil/novo');
    await naPergunta('Quem está respondendo?');
    await u.click(screen.getByRole('button', { name: 'Ouvir a pergunta' }));
    await escolher(u, 'Só eu');
    await continuar(u);
    await naPergunta('Você prefere ler, ouvir ou ver figuras?');
    await u.click(screen.getByRole('button', { name: 'Ouvir a pergunta' }));
    await u.click(screen.getByRole('button', { name: 'Pular' }));
    await u.click(screen.getByRole('button', { name: 'Ouvir a pergunta' }));
    expect(screen.queryByText(SUGESTAO)).toBeNull();
  });
});

describe('"Falar o nome" no campo de nome (D20)', () => {
  async function ateOCampoDeNome(u: Usuario) {
    montar('/perfil/novo');
    await comunicacaoAdulto(u);
    await naPergunta('Meu nome ou apelido');
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sem reconhecimento de voz: não há botão de falar', async () => {
    const u = userEvent.setup();
    await ateOCampoDeNome(u);
    expect(screen.queryByRole('button', { name: /Falar o nome/ })).toBeNull();
  });

  it('com reconhecimento: o que a pessoa diz preenche o campo e ela pode corrigir', async () => {
    const instancias: { onresult: ((e: unknown) => void) | null; onend: (() => void) | null }[] =
      [];
    vi.stubGlobal(
      'SpeechRecognition',
      class {
        onresult: ((e: unknown) => void) | null = null;
        onend: (() => void) | null = null;
        onerror = null;
        constructor() {
          instancias.push(this);
        }
        start() {}
        abort() {}
      },
    );
    const u = userEvent.setup();
    await ateOCampoDeNome(u);
    await u.click(screen.getByRole('button', { name: /Falar o nome/ }));
    act(() => {
      instancias[0]?.onresult?.({ results: [[{ transcript: 'Bruno' }]] });
      instancias[0]?.onend?.();
    });
    const campo = screen.getByRole('textbox', { name: 'Meu nome ou apelido' });
    expect(campo).toHaveValue('Bruno');
    await u.type(campo, 'zinho');
    expect(campo).toHaveValue('Brunozinho');
  });

  it('só A03 tem o botão: outras perguntas de texto (campo "outra resposta") não têm', async () => {
    vi.stubGlobal('SpeechRecognition', class {});
    const u = userEvent.setup();
    await ateOCampoDeNome(u);
    expect(screen.getAllByRole('button', { name: /Falar o nome/ })).toHaveLength(1);
  });
});
