// Foco ao trocar de rota (WCAG 2.4.3), título da aba por tela (2.4.2) e erro ligado aos campos.
import { useEffect, useRef } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, RouterProvider, createMemoryRouter } from 'react-router';
import { rotas } from './routes';
import { Layout } from './Layout';
import { TEXTOS_ENTRAR } from '../features/entrar/textos';
import { APP_NAME } from './constantes';

function BotaoQueSeFoca() {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return <button ref={ref}>Eu me foco</button>;
}

function montarLayout(inicial = '/') {
  const router = createMemoryRouter(
    [
      {
        element: <Layout />,
        children: [
          {
            path: '/',
            element: (
              <>
                <h1>Início</h1>
                <Link to="/com-titulo">Ir</Link>
                <Link to="/sem-titulo">Ir sem título</Link>
                <Link to="/se-foca">Ir e focar</Link>
              </>
            ),
          },
          { path: '/com-titulo', element: <h1>Outra tela</h1> },
          { path: '/sem-titulo', element: <p>Só texto</p> },
          { path: '/se-foca', element: <BotaoQueSeFoca /> },
        ],
      },
    ],
    { initialEntries: [inicial] },
  );
  render(<RouterProvider router={router} />);
}

function abrir(caminho: string) {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  return render(<RouterProvider router={router} />);
}

beforeEach(() => {
  document.title = APP_NAME;
});

describe('foco ao trocar de rota (F2)', () => {
  it('na primeira carga não mexe no foco', () => {
    montarLayout();
    expect(document.body).toHaveFocus();
  });

  it('ao trocar de rota leva o foco ao h1 da tela nova', async () => {
    montarLayout();
    await userEvent.click(screen.getByRole('link', { name: 'Ir' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Outra tela' })).toHaveFocus();
  });

  it('sem h1, o foco vai para o conteúdo', async () => {
    montarLayout();
    await userEvent.click(screen.getByRole('link', { name: 'Ir sem título' }));
    await screen.findByText('Só texto');
    expect(document.getElementById('conteudo')).toHaveFocus();
  });

  it('não tira o foco de quem a tela já focou sozinha', async () => {
    montarLayout();
    await userEvent.click(screen.getByRole('link', { name: 'Ir e focar' }));
    expect(await screen.findByRole('button', { name: 'Eu me foco' })).toHaveFocus();
  });
});

describe('título da aba (F5)', () => {
  it('créditos', () => {
    abrir('/creditos');
    expect(document.title).toBe(`Créditos e privacidade — ${APP_NAME}`);
  });

  it('página não encontrada, com o botão secundário (F8)', () => {
    abrir('/nada-aqui');
    expect(document.title).toBe(`Página não encontrada — ${APP_NAME}`);
    expect(screen.getByRole('link', { name: 'Voltar para o início' })).toHaveClass(
      'botao',
      'botao-secundario',
    );
  });

  it('entrar e criar conta', async () => {
    abrir('/entrar');
    expect(document.title).toBe(`Entrar — ${APP_NAME}`);
    await userEvent.click(screen.getByRole('button', { name: TEXTOS_ENTRAR.abaCriar }));
    expect(document.title).toBe(`Criar conta — ${APP_NAME}`);
  });
});

describe('erro de /entrar ligado aos campos (F9)', () => {
  it('sem erro, os campos não estão marcados como inválidos', () => {
    abrir('/entrar');
    expect(screen.getByLabelText(TEXTOS_ENTRAR.email)).not.toHaveAttribute('aria-invalid');
  });

  it('com erro, e-mail e senha ganham aria-invalid e apontam para o aviso', async () => {
    abrir('/entrar');
    await userEvent.click(screen.getByRole('button', { name: TEXTOS_ENTRAR.botaoEntrar }));
    const aviso = await screen.findByText(TEXTOS_ENTRAR.faltaEmail);
    const caixa = aviso.closest('[role="alert"]');
    expect(caixa?.id).toBeTruthy();
    for (const campo of [
      screen.getByLabelText(TEXTOS_ENTRAR.email),
      screen.getByLabelText(TEXTOS_ENTRAR.senha),
    ]) {
      expect(campo).toHaveAttribute('aria-invalid', 'true');
      expect(campo.getAttribute('aria-describedby')?.split(' ')).toContain(caixa?.id);
    }
  });
});
