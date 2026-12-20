// Testes da tela de escolher o avatar (S37b). Dados só fictícios: Theo e Bruno.
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import type { FonteAvatar } from './dados';
import { AvatarPagina } from './AvatarPagina';
import { ID_BRUNO, ID_THEO, criarFonteAvatarFixtures } from './fonte-fixtures';

function montar(id: string, fonte: FonteAvatar) {
  const router = createMemoryRouter(
    [
      { path: '/perfil/:id/avatar', element: <AvatarPagina fonte={fonte} /> },
      { path: '/perfil/:id', element: <p>Tela do perfil</p> },
    ],
    { initialEntries: [`/perfil/${id}/avatar`] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

const previa = () => document.querySelector<HTMLElement>('.avatar-previa .avatar')!;

describe('tela de escolher o avatar', () => {
  it('mostra o avatar de hoje marcado, em dois grupos de rádio com o nome escrito', async () => {
    montar(ID_BRUNO, criarFonteAvatarFixtures().fonte);
    await screen.findByRole('heading', { level: 1, name: 'Escolha o avatar do perfil' });

    const formato = screen.getByRole('group', { name: 'O que aparece no círculo' });
    const cores = screen.getByRole('group', { name: 'Cor' });
    expect(
      within(formato)
        .getAllByRole('radio')
        .map((r) => r.getAttribute('value')),
    ).toEqual(['iniciais', 'trem', 'futebol', 'musica', 'videogame', 'desenhar', 'tartaruga']);
    expect(within(cores).getAllByRole('radio')).toHaveLength(6);
    // o nome acessível é o nome escrito (a cor e a figura nunca são a única pista)
    expect(within(cores).getByRole('radio', { name: 'Roxo' })).toBeChecked();
    expect(within(formato).getByRole('radio', { name: 'Iniciais' })).toBeChecked();
    expect(within(formato).getByRole('radio', { name: 'Música' })).not.toBeChecked();
    expect(previa()).toHaveAttribute('data-cor', 'roxo');
    expect(previa()).toHaveTextContent('BR');
  });

  it('a prévia muda ao vivo ao escolher figura e cor', async () => {
    const u = userEvent.setup();
    montar(ID_BRUNO, criarFonteAvatarFixtures().fonte);
    await screen.findByRole('heading', { level: 1, name: 'Escolha o avatar do perfil' });

    await u.click(screen.getByRole('radio', { name: 'Tartaruga' }));
    await u.click(screen.getByRole('radio', { name: 'Verde' }));

    expect(previa()).toHaveAttribute('data-tipo', 'figura');
    expect(previa()).toHaveAttribute('data-cor', 'verde');
    expect(previa().querySelector('img')).toHaveAttribute('src', '/pictogramas/tartaruga.png');
    expect(previa().querySelector('img')).toHaveAttribute('alt', '');

    await u.click(screen.getByRole('radio', { name: 'Iniciais' }));
    expect(previa()).toHaveAttribute('data-tipo', 'iniciais');
    expect(previa()).toHaveTextContent('BR');
  });

  it('funciona só com o teclado: Tab chega no grupo e as setas trocam a escolha', async () => {
    const u = userEvent.setup();
    montar(ID_BRUNO, criarFonteAvatarFixtures().fonte);
    await screen.findByRole('heading', { level: 1, name: 'Escolha o avatar do perfil' });

    screen.getByRole('radio', { name: 'Iniciais' }).focus();
    await u.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: 'Trem' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Trem' })).toHaveFocus();
    expect(previa().querySelector('img')).toHaveAttribute('src', '/pictogramas/trem.png');

    screen.getByRole('radio', { name: 'Roxo' }).focus();
    await u.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Laranja' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Roxo' })).not.toBeChecked();
    expect(previa()).toHaveAttribute('data-cor', 'laranja');
  });

  it('salvar chama salvar com o avatar escolhido e volta ao perfil', async () => {
    const u = userEvent.setup();
    const { fonte, salvamentos } = criarFonteAvatarFixtures();
    const router = montar(ID_BRUNO, fonte);
    await screen.findByRole('heading', { level: 1, name: 'Escolha o avatar do perfil' });

    await u.click(screen.getByRole('radio', { name: 'Videogame' }));
    await u.click(screen.getByRole('radio', { name: 'Rosa' }));
    await u.click(screen.getByRole('button', { name: 'Salvar avatar' }));

    expect(await screen.findByText('Tela do perfil')).toBeVisible();
    expect(router.state.location.pathname).toBe(`/perfil/${ID_BRUNO}`);
    expect(salvamentos).toEqual([
      { id: ID_BRUNO, avatar: { tipo: 'figura', figura: 'videogame', cor: 'rosa' } },
    ]);
  });

  it('erro ao salvar: mensagem amigável, fica na tela e o botão vira "Tentar de novo"', async () => {
    const u = userEvent.setup();
    const { fonte } = criarFonteAvatarFixtures({ falharAoSalvar: true });
    montar(ID_THEO, fonte);
    await screen.findByRole('heading', { level: 1, name: 'Escolha o avatar do perfil' });

    await u.click(screen.getByRole('button', { name: 'Salvar avatar' }));

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(/Não deu para salvar\. O perfil continua como estava/);
    expect(alerta.textContent).not.toMatch(/falha simulada|42501|erro \d/i);
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeVisible();
    expect(screen.queryByText('Tela do perfil')).toBeNull();
  });

  it('banco que recusa (sem permissão): mensagem própria, sem texto técnico', async () => {
    const u = userEvent.setup();
    const { fonte } = criarFonteAvatarFixtures({ semPermissao: true });
    montar(ID_THEO, fonte);
    await screen.findByRole('heading', { level: 1, name: 'Escolha o avatar do perfil' });

    await u.click(screen.getByRole('button', { name: 'Salvar avatar' }));

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(/Só a pessoa do perfil/);
    expect(alerta.textContent).not.toMatch(/42501|403|permission/i);
  });

  it('perfil que não existe tem tela própria', async () => {
    montar('outro', criarFonteAvatarFixtures().fonte);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Não encontramos este perfil.' }),
    ).toBeVisible();
  });

  it('erro ao carregar: mensagem calma e botão para tentar de novo', async () => {
    montar(ID_THEO, criarFonteAvatarFixtures({ falharAoCarregar: true }).fonte);
    expect(await screen.findByRole('alert')).toHaveTextContent('Nada se perdeu');
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeVisible();
  });

  it('não pede diagnóstico (regra 4) e não usa palavra proibida; condição só nas legendas dos cordões', async () => {
    montar(ID_THEO, criarFonteAvatarFixtures().fonte);
    await screen.findByRole('heading', { level: 1, name: 'Escolha o avatar do perfil' });
    expect(document.body.textContent).not.toMatch(
      /diagn[oó]stico|portador|sofre|sintoma|normal|grau|birra/i,
    );
    // fora do grupo do cordão (que a pessoa escolhe se quiser), nada de condição
    const cordao = screen.getByRole('group', { name: 'Cordão' });
    const fora = [...document.querySelectorAll('.avatar-cartao > :not(fieldset)')]
      .concat([...document.querySelectorAll('fieldset')].filter((f) => f !== cordao))
      .map((n) => n.textContent)
      .join(' ');
    expect(fora).not.toMatch(/autis|tdah|epilep|ansiedade|deficiência/i);
  });
});

describe('cordão no avatar (D35)', () => {
  const grupoCordao = () => screen.getByRole('group', { name: 'Cordão' });

  it('padrão "Sem cordão", 8 opções com o significado escrito e o aviso de compartilhar', async () => {
    montar(ID_BRUNO, criarFonteAvatarFixtures().fonte);
    await screen.findByRole('heading', { level: 1, name: 'Escolha o avatar do perfil' });

    const grupo = grupoCordao();
    const radios = within(grupo).getAllByRole('radio');
    expect(radios.map((r) => r.getAttribute('value'))).toEqual([
      'nenhum',
      'girassol',
      'azul',
      'roxo',
      'amarelo',
      'vermelho',
      'verde',
      'laranja',
      'rosa',
    ]);
    expect(within(grupo).getByRole('radio', { name: 'Sem cordão' })).toBeChecked();
    expect(within(grupo).getByRole('radio', { name: 'Cordão azul: autismo' })).not.toBeChecked();
    expect(within(grupo).getByRole('radio', { name: 'Cordão roxo: epilepsia' })).toBeVisible();
    expect(
      within(grupo).getByRole('radio', { name: 'Cordão rosa: sensibilidade sensorial' }),
    ).toBeVisible();
    // o aviso faz parte da descrição do grupo (o leitor de tela ouve ao entrar)
    expect(grupo).toHaveAccessibleDescription(
      expect.stringContaining('Todo mundo com quem você compartilhar vai ver o cordão.'),
    );
    // prévia sem cordão e sem legenda
    expect(previa()).not.toHaveAttribute('data-cordao');
    expect(document.querySelector('.avatar-previa .cordao-legenda')).toBeNull();
    // cada opção mostra o avatar com o seu cordão
    expect(grupo.querySelectorAll('svg.avatar-cordao[data-cordao]')).toHaveLength(8);
  });

  it('sugere pela A09 sem escolher sozinho: Theo (autismo) azul', async () => {
    montar(ID_THEO, criarFonteAvatarFixtures().fonte);
    await screen.findByRole('heading', { level: 1, name: 'Escolha o avatar do perfil' });
    const grupo = grupoCordao();
    expect(
      within(grupo).getByText(/Sugestão pelo que você contou no começo: Cordão azul/),
    ).toBeVisible();
    expect(
      within(grupo).getByRole('radio', { name: /^Cordão azul: autismo\. Sugerido$/ }),
    ).not.toBeChecked();
    expect(within(grupo).getByRole('radio', { name: 'Sem cordão' })).toBeChecked();
    expect(within(grupo).getAllByText('Sugerido')).toHaveLength(1);
  });

  it.each([
    [['tdah'], 'Cordão laranja: TDAH'],
    [['deficiencia_intelectual'], 'Cordão amarelo: deficiência intelectual'],
    [['tdah', 'dislexia'], 'Cordão de girassol: deficiência oculta'],
    [['deficiencia_visual'], 'Cordão de girassol: deficiência oculta'],
  ])('A09 %j sugere "%s"', async (condicoes, nome) => {
    montar(ID_BRUNO, criarFonteAvatarFixtures({ condicoes }).fonte);
    await screen.findByRole('heading', { level: 1, name: 'Escolha o avatar do perfil' });
    expect(
      within(grupoCordao()).getByRole('radio', { name: `${nome}. Sugerido` }),
    ).not.toBeChecked();
  });

  it('sem condição em A09 (ou "Prefiro não dizer"): sem sugestão', async () => {
    montar(ID_BRUNO, criarFonteAvatarFixtures({ condicoes: ['prefiro_nao_dizer'] }).fonte);
    await screen.findByRole('heading', { level: 1, name: 'Escolha o avatar do perfil' });
    expect(screen.queryByText(/Sugestão pelo que você contou/)).toBeNull();
    expect(screen.queryByText('Sugerido')).toBeNull();
  });

  it('escolher mostra o cordão e a legenda na prévia; salvar grava a escolha', async () => {
    const u = userEvent.setup();
    const { fonte, salvamentos } = criarFonteAvatarFixtures();
    montar(ID_THEO, fonte);
    await screen.findByRole('heading', { level: 1, name: 'Escolha o avatar do perfil' });

    await u.click(screen.getByRole('radio', { name: /^Cordão azul: autismo/ }));
    expect(previa()).toHaveAttribute('data-cordao', 'azul');
    expect(document.querySelector('.avatar-previa .cordao-legenda')).toHaveTextContent(
      'Cordão azul: autismo',
    );

    await u.click(screen.getByRole('button', { name: 'Salvar avatar' }));
    expect(await screen.findByText('Tela do perfil')).toBeVisible();
    expect(salvamentos).toEqual([
      { id: ID_THEO, avatar: { tipo: 'figura', figura: 'trem', cor: 'azul', cordao: 'azul' } },
    ]);
  });

  it('reabrir mantém a escolha; "Sem cordão" tira e o JSON salvo fica sem a chave', async () => {
    const u = userEvent.setup();
    const { fonte, salvamentos } = criarFonteAvatarFixtures({
      avatarTheo: { tipo: 'iniciais', cor: 'verde', cordao: 'girassol' },
    });
    montar(ID_THEO, fonte);
    await screen.findByRole('heading', { level: 1, name: 'Escolha o avatar do perfil' });
    expect(
      within(grupoCordao()).getByRole('radio', { name: 'Cordão de girassol: deficiência oculta' }),
    ).toBeChecked();
    expect(previa()).toHaveAttribute('data-cordao', 'girassol');

    await u.click(screen.getByRole('radio', { name: 'Sem cordão' }));
    expect(previa()).not.toHaveAttribute('data-cordao');
    await u.click(screen.getByRole('button', { name: 'Salvar avatar' }));
    await screen.findByText('Tela do perfil');
    expect(salvamentos[0]?.avatar).toEqual({ tipo: 'iniciais', cor: 'verde' });
    expect('cordao' in (salvamentos[0]?.avatar ?? {})).toBe(false);
  });
});
