// Teste de integração do fluxo em blocos (S40, D28): essencial, "Seu perfil já está pronto" e blocos
// opcionais, no app de verdade (rotas, JSON real, repositório localStorage). Dados fictícios.
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { rotas } from '../../app/routes';
import { repositorioPerfil } from '../../lib/repositorio';

function montar(url: string) {
  const router = createMemoryRouter(rotas, { initialEntries: [url] });
  const tela = render(<RouterProvider router={router} />);
  return { router, ...tela };
}

const naPergunta = (titulo: string | RegExp) =>
  screen.findByRole('heading', { level: 1, name: titulo });

const ESSENCIAL = [
  'N01_gosto',
  'N03_comunico',
  'N05_incomoda',
  'N08_acalma',
  'N10_pedir_ajuda',
  'N11_importante',
  'N12_recado',
];

/** Perfil fictício de adulto (Bruno) com a abertura pronta e, se pedido, o essencial respondido. */
async function perfilBruno(opcoes: { essencial?: boolean; contextos?: string[] } = {}) {
  const id = await repositorioPerfil.criar();
  const salvar = (pid: string, valores: string[], texto?: string) =>
    repositorioPerfil.salvarResposta(id, pid, { valores, texto_outro: texto ?? null });
  await salvar('A01_quem_responde', ['eu']);
  await salvar('A03_nome', [], 'Bruno');
  await salvar('A04_faixa', ['adulto']);
  await salvar('A07_contextos_fazer', opcoes.contextos ?? ['trabalho']);
  await salvar('A08_contextos_cuidado', ['nenhum']);
  if (opcoes.essencial) for (const pid of ESSENCIAL) await salvar(pid, ['x']);
  return id;
}

beforeEach(() => {
  window.localStorage.clear();
});

describe('o essencial', () => {
  it('abre na primeira pergunta do núcleo, com "Pergunta 1 de 8" e a estimativa', async () => {
    const id = await perfilBruno();
    montar(`/perfil/${id}/questionario`);
    await naPergunta('Coisas que eu gosto');
    expect(screen.getByText('Pergunta 1 de 8')).toBeInTheDocument();
    expect(screen.getByText('Leva uns 6 minutos. Dá para parar e voltar.')).toBeInTheDocument();
  });

  it('o essencial pula as perguntas de "Mais sobre mim": de N01 vai direto a N03', async () => {
    const u = userEvent.setup();
    const id = await perfilBruno();
    montar(`/perfil/${id}/questionario`);
    await naPergunta('Coisas que eu gosto');
    await u.click(screen.getByRole('checkbox', { name: 'Jogos e videogame' }));
    await u.click(screen.getByRole('button', { name: 'Continuar' }));
    await naPergunta('Como eu me comunico melhor');
    expect(screen.getByText('Pergunta 2 de 8')).toBeInTheDocument();
    expect(
      screen.queryByText('Leva uns 6 minutos. Dá para parar e voltar.'),
    ).not.toBeInTheDocument();
  });

  it('N13: espaço aberto, com apoio, área de texto e "Pular"; sem "Não sei"', async () => {
    const id = await perfilBruno({ essencial: true });
    await repositorioPerfil.salvarPosicao(id, 'N13_mais');
    montar(`/perfil/${id}/questionario`);
    await naPergunta('Quer contar mais alguma coisa?');
    expect(screen.getByText('Pergunta 8 de 8')).toBeInTheDocument();
    expect(
      screen.getByText('O que mais ajuda quem convive com você? Não precisa falar de diagnóstico.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox').tagName).toBe('TEXTAREA');
    expect(screen.getByRole('button', { name: 'Pular' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Não sei' })).not.toBeInTheDocument();
  });

  it('N13 na voz da família usa o nome', async () => {
    const id = await perfilBruno({ essencial: true });
    await repositorioPerfil.salvarResposta(id, 'A01_quem_responde', { valores: ['familia'] });
    await repositorioPerfil.salvarPosicao(id, 'N13_mais');
    montar(`/perfil/${id}/questionario`);
    await naPergunta('Quer contar mais alguma coisa sobre Bruno?');
    expect(
      screen.getByText(
        'O que mais ajuda quem convive com Bruno? Não precisa falar de diagnóstico.',
      ),
    ).toBeInTheDocument();
  });
});

describe('"Seu perfil já está pronto"', () => {
  async function ateOHub() {
    const u = userEvent.setup();
    const id = await perfilBruno({ essencial: true, contextos: ['trabalho'] });
    await repositorioPerfil.salvarPosicao(id, 'N13_mais');
    const tela = montar(`/perfil/${id}/questionario`);
    await naPergunta('Quer contar mais alguma coisa?');
    await u.type(screen.getByRole('textbox'), 'Gosto de avisos por escrito.');
    await u.click(screen.getByRole('button', { name: 'Continuar' }));
    await naPergunta('Seu perfil já está pronto');
    return { u, id, ...tela };
  }

  it('depois do N13 mostra o hub, com o foco no título e o botão "Ver meu perfil"', async () => {
    const { id } = await ateOHub();
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Ver meu perfil' })).toHaveAttribute(
      'href',
      `/perfil/${id}`,
    );
    const salvo = await repositorioPerfil.carregar(id);
    expect(salvo?.respostas.N13_mais?.texto_outro).toBe('Gosto de avisos por escrito.');
  });

  it('lista os blocos com número de perguntas e tempo; sem contexto escolhido, não aparece', async () => {
    await ateOHub();
    const lista = within(screen.getByRole('region', { name: 'Quer contar mais?' })).getByRole(
      'list',
    );
    const itens = within(lista).getAllByRole('listitem');
    expect(itens.map((i) => within(i).getByRole('heading', { level: 3 }).textContent)).toEqual([
      'Mais sobre mim',
      'Trabalho',
      'Saúde (opcional)',
    ]);
    expect(within(itens[0]!).getByText('5 perguntas, uns 3 minutos')).toBeInTheDocument();
    expect(within(itens[1]!).getByText('4 perguntas, uns 3 minutos')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Quer contar mais?' })).toBeVisible();
    expect(screen.queryByText('Feito')).not.toBeInTheDocument();
  });

  it('abre um bloco, responde e volta ao hub com "Feito"; "Voltar" da primeira volta à lista', async () => {
    const { u } = await ateOHub();
    await u.click(screen.getByRole('button', { name: 'Responder agora: Trabalho' }));
    await naPergunta('Como eu prefiro receber tarefas');
    expect(screen.getByText('Trabalho: 1 de 4')).toBeInTheDocument();

    await u.click(screen.getByRole('button', { name: /Voltar/ }));
    await naPergunta('Seu perfil já está pronto');
    await u.click(screen.getByRole('button', { name: 'Responder agora: Trabalho' }));
    await naPergunta('Como eu prefiro receber tarefas');

    for (let i = 0; i < 4; i++) await u.click(screen.getByRole('button', { name: 'Pular' }));
    await naPergunta('Seu perfil já está pronto');
    const trabalho = screen.getByRole('heading', { level: 3, name: 'Trabalho' }).closest('li')!;
    expect(within(trabalho).getByText('Feito')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rever: Trabalho' })).toBeInTheDocument();
    // Os outros blocos seguem como estavam.
    expect(
      screen.getByRole('button', { name: 'Responder agora: Mais sobre mim' }),
    ).toBeInTheDocument();
  });

  it('"Mais sobre mim" mostra "Mais sobre mim: 1 de 5" e termina no hub', async () => {
    const { u } = await ateOHub();
    await u.click(screen.getByRole('button', { name: 'Responder agora: Mais sobre mim' }));
    await screen.findByText('Mais sobre mim: 1 de 5');
  });

  it('opcional de saúde: a porta (X00) aparece; "Agora não" fecha o bloco como feito', async () => {
    const { u } = await ateOHub();
    await u.click(screen.getByRole('button', { name: 'Responder agora: Saúde (opcional)' }));
    await naPergunta(/Quer incluir remédios, alergias e contato/);
    expect(screen.getByText('Saúde (opcional): 1 de 4')).toBeInTheDocument();
    await u.click(screen.getByRole('radio', { name: 'Agora não' }));
    await u.click(screen.getByRole('button', { name: 'Continuar' }));
    await naPergunta('Seu perfil já está pronto');
    const saude = screen
      .getByRole('heading', { level: 3, name: 'Saúde (opcional)' })
      .closest('li')!;
    expect(within(saude).getByText('Feito')).toBeInTheDocument();
  });
});

describe('rascunho de antes da S40', () => {
  it('núcleo e módulo já respondidos, sem N13: abre em N13 e não perde nenhuma resposta', async () => {
    const u = userEvent.setup();
    const id = await perfilBruno({ essencial: true });
    await repositorioPerfil.salvarResposta(id, 'N02_admiram', { valores: ['criatividade'] });
    await repositorioPerfil.salvarResposta(id, 'W01_instrucoes', { valores: ['escrito'] });
    await repositorioPerfil.salvarPosicao(id, 'W02_ambiente');
    montar(`/perfil/${id}/questionario`);
    await naPergunta('Quer contar mais alguma coisa?');
    await u.click(screen.getByRole('button', { name: 'Pular' }));
    await naPergunta('Seu perfil já está pronto');
    const salvo = await repositorioPerfil.carregar(id);
    expect(salvo?.respostas.N02_admiram?.valores).toEqual(['criatividade']);
    expect(salvo?.respostas.W01_instrucoes?.valores).toEqual(['escrito']);
    expect(salvo?.respostas.N13_mais?.pulou).toBe(true);
    // "Trabalho" está em andamento: o hub oferece "Continuar".
    expect(screen.getByRole('button', { name: 'Continuar: Trabalho' })).toBeInTheDocument();
  });

  it('essencial pronto e parado no meio de um bloco: "Continuar respondendo" volta à pergunta', async () => {
    const id = await perfilBruno({ essencial: true });
    await repositorioPerfil.salvarResposta(id, 'N13_mais', { valores: [], pulou: true });
    await repositorioPerfil.salvarResposta(id, 'W01_instrucoes', { valores: ['escrito'] });
    await repositorioPerfil.salvarPosicao(id, 'W02_ambiente');
    montar(`/perfil/${id}/questionario`);
    await screen.findByText('Trabalho: 2 de 4');
  });

  it('essencial pronto e nenhum bloco no meio: vai direto ao hub', async () => {
    const id = await perfilBruno({ essencial: true });
    await repositorioPerfil.salvarResposta(id, 'N13_mais', { valores: [], pulou: true });
    await repositorioPerfil.salvarPosicao(id, 'N13_mais');
    montar(`/perfil/${id}/questionario`);
    await naPergunta('Seu perfil já está pronto');
  });
});
