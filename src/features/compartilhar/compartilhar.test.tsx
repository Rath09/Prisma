// Testes da tela de compartilhar (S12). Dados só fictícios: Theo e Bruno.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import type { FontePerfilDono } from '../perfil/dados';
import { ID_BRUNO, ID_THEO, criarFonteFixtures } from '../perfil/fonte-fixtures';
import { CompartilharPagina } from './CompartilharPagina';
import type { AcessoListado, FonteCompartilhar } from './dados';
import { criarFonteMemoria, type OpcoesFonteMemoria } from './fonte-memoria';

const ORIGEM = 'https://site.test';

function montar(
  id: string,
  opcoes: {
    fontePerfil?: FontePerfilDono;
    fonte?: FonteCompartilhar;
    memoria?: OpcoesFonteMemoria;
  } = {},
) {
  const fonte = opcoes.fonte ?? criarFonteMemoria(opcoes.memoria);
  const router = createMemoryRouter(
    [
      {
        path: '/perfil/:id/compartilhar',
        element: (
          <CompartilharPagina
            fontePerfil={opcoes.fontePerfil ?? criarFonteFixtures()}
            fonte={fonte}
            origem={ORIGEM}
          />
        ),
      },
    ],
    { initialEntries: [`/perfil/${id}/compartilhar`] },
  );
  render(<RouterProvider router={router} />);
  return { fonte };
}

function perfilSemAutorizacao(): FontePerfilDono {
  const base = criarFonteFixtures();
  return {
    ...base,
    async carregar(id) {
      const d = await base.carregar(id);
      return d ? { ...d, modo: 'familia_sem_autorizacao' } : d;
    },
  };
}

const parte = (nome: string | RegExp) => screen.getByRole('checkbox', { name: nome });

afterEach(() => {
  for (const a of ['data-fonte', 'data-figuras', 'data-leitura']) {
    document.documentElement.removeAttribute(a);
  }
});

describe('escolher o papel e as partes', () => {
  it('só mostra as partes depois de escolher o papel; vêm marcadas pela visibilidade padrão', async () => {
    const usuario = userEvent.setup();
    montar(ID_BRUNO);
    await screen.findByRole('heading', { level: 1, name: 'Compartilhar o perfil de Bruno' });
    expect(screen.queryByRole('checkbox')).toBeNull();

    await usuario.click(screen.getByRole('radio', { name: /Gestor ou colega de trabalho/ }));
    expect(parte('Sobre mim')).toBeChecked();
    // trabalho marcado; saúde e terapia não (não são do papel "trabalho")
    const marcadas = screen
      .getAllByRole('checkbox')
      .filter((c) => (c as HTMLInputElement).checked)
      .map((c) => (c as HTMLInputElement).value);
    expect(marcadas).toContain('nucleo');
    expect(marcadas).toContain('trabalho');
    expect(marcadas).not.toContain('saude');
    expect(marcadas).not.toContain('terapia');
  });

  it('a condição vem desmarcada para qualquer papel e tem o aviso (regra 4)', async () => {
    const usuario = userEvent.setup();
    montar(ID_THEO);
    await screen.findByRole('heading', { level: 1, name: /Compartilhar o perfil de Theo/ });
    for (const papel of [/Familiar/, /Professor ou escola/, /Profissional de saúde/]) {
      await usuario.click(screen.getByRole('radio', { name: papel }));
      const condicao = parte(/O que escolhi contar sobre mim/);
      expect(condicao).not.toBeChecked();
      expect(condicao).toHaveAccessibleDescription(/fica desmarcada de propósito/i);
    }
  });

  it('trocar de papel refaz as marcações; marcar e desmarcar à mão vale', async () => {
    const usuario = userEvent.setup();
    montar(ID_BRUNO);
    await screen.findByRole('radio', { name: /Familiar/ });
    await usuario.click(screen.getByRole('radio', { name: /Gestor ou colega de trabalho/ }));
    const trabalho = screen
      .getAllByRole('checkbox')
      .find((c) => (c as HTMLInputElement).value === 'trabalho')!;
    expect(trabalho).toBeChecked();
    await usuario.click(trabalho);
    expect(trabalho).not.toBeChecked();
    await usuario.click(screen.getByRole('radio', { name: /Familiar/ }));
    // trocar de papel volta ao padrão do novo papel
    const depois = screen
      .getAllByRole('checkbox')
      .find((c) => (c as HTMLInputElement).value === 'nucleo')!;
    expect(depois).toBeChecked();
  });
});

describe('prévia "Ver como"', () => {
  it('mostra só as partes marcadas, com SecaoPerfil, sem criar nenhum acesso', async () => {
    const usuario = userEvent.setup();
    const criar = vi.fn();
    const base = criarFonteMemoria();
    const { fonte } = montar(ID_BRUNO, { fonte: { ...base, criarAcesso: criar } });
    expect(fonte).toBeDefined();
    await screen.findByRole('radio', { name: /Familiar/ });
    await usuario.click(screen.getByRole('radio', { name: /Gestor ou colega de trabalho/ }));
    await usuario.click(
      screen.getByRole('button', { name: 'Ver como gestor ou colega de trabalho' }),
    );

    const previa = screen.getByRole('region', { name: /Assim essa pessoa vai ver/ });
    const ids = [...previa.querySelectorAll('.secao-perfil')].map((s) =>
      s.getAttribute('data-secao'),
    );
    expect(ids).toContain('nucleo');
    expect(ids).toContain('trabalho');
    expect(ids).not.toContain('saude');
    // nenhum botão "Ouvir" na prévia e nenhuma chamada de criação
    expect(within(previa).queryByRole('button', { name: /Ouvir/ })).toBeNull();
    expect(criar).not.toHaveBeenCalled();

    // desmarcar uma parte tira da prévia na hora
    await usuario.click(parte('Trabalho'));
    expect(previa.querySelector('[data-secao="trabalho"]')).toBeNull();

    await usuario.click(screen.getByRole('button', { name: 'Fechar a prévia' }));
    expect(screen.queryByRole('region', { name: /Assim essa pessoa vai ver/ })).toBeNull();
  });

  it('sem nenhuma parte marcada, avisa e bloqueia o botão de criar', async () => {
    const usuario = userEvent.setup();
    const criar = vi.fn();
    montar(ID_BRUNO, { fonte: { ...criarFonteMemoria(), criarAcesso: criar } });
    await screen.findByRole('radio', { name: /Familiar/ });
    await usuario.click(screen.getByRole('radio', { name: /Gestor ou colega de trabalho/ }));
    for (const c of screen.getAllByRole('checkbox')) {
      if ((c as HTMLInputElement).checked) await usuario.click(c);
    }
    expect(screen.getByText('Escolha pelo menos uma parte para compartilhar.')).toBeVisible();
    const botao = screen.getByRole('button', { name: 'Criar link' });
    expect(botao).toHaveAttribute('aria-disabled', 'true');
    await usuario.click(botao);
    expect(criar).not.toHaveBeenCalled();
  });
});

describe('criar o link', () => {
  it('cria com o papel, as partes marcadas e a validade de 7 dias; mostra o link e copia', async () => {
    const usuario = userEvent.setup();
    const criar = vi.fn(async () => ({ acessoId: 'a1', token: 'tok_abc-DEF_1234567890123456' }));
    montar(ID_BRUNO, { fonte: { ...criarFonteMemoria(), criarAcesso: criar } });
    await screen.findByRole('radio', { name: /Familiar/ });
    await usuario.click(screen.getByRole('radio', { name: /Gestor ou colega de trabalho/ }));
    const antes = Date.now();
    await usuario.click(screen.getByRole('button', { name: 'Criar link' }));

    const titulo = await screen.findByRole('heading', { name: /Link criado/ });
    await waitFor(() => expect(titulo).toHaveFocus());
    expect(criar).toHaveBeenCalledTimes(1);
    const chamada = (
      criar.mock.calls[0] as unknown as [Parameters<FonteCompartilhar['criarAcesso']>[0]]
    )[0];
    expect(chamada.papel).toBe('trabalho');
    expect(chamada.secoes).toEqual(expect.arrayContaining(['nucleo', 'trabalho']));
    expect(chamada.secoes).not.toContain('diagnostico');
    const dias = (Date.parse(chamada.expiraEm) - antes) / 86_400_000;
    expect(dias).toBeGreaterThan(6.99);
    expect(dias).toBeLessThan(7.01);

    const campo = screen.getByLabelText('Link para enviar') as HTMLInputElement;
    expect(campo.value).toBe(`${ORIGEM}/v/tok_abc-DEF_1234567890123456`);
    expect(campo).toHaveAttribute('readonly');

    await usuario.click(screen.getByRole('button', { name: 'Copiar link' }));
    expect(await screen.findByText('Link copiado.')).toBeVisible();
    expect(await navigator.clipboard.readText()).toBe(campo.value);
  });

  it('a validade de 30 dias vai para o banco como uma data 30 dias à frente', async () => {
    const usuario = userEvent.setup();
    const criar = vi.fn(async () => ({ acessoId: 'a1', token: 'x'.repeat(30) }));
    montar(ID_BRUNO, { fonte: { ...criarFonteMemoria(), criarAcesso: criar } });
    await screen.findByRole('radio', { name: /Familiar/ });
    await usuario.click(screen.getByRole('radio', { name: /Familiar/ }));
    expect(screen.getByRole('radio', { name: '7 dias' })).toBeChecked();
    await usuario.click(screen.getByRole('radio', { name: '30 dias' }));
    await usuario.click(screen.getByRole('button', { name: 'Criar link' }));
    await screen.findByRole('heading', { name: /Link criado/ });
    const chamada = (
      criar.mock.calls[0] as unknown as [Parameters<FonteCompartilhar['criarAcesso']>[0]]
    )[0];
    const dias = (Date.parse(chamada.expiraEm) - Date.now()) / 86_400_000;
    expect(dias).toBeGreaterThan(29.99);
    expect(dias).toBeLessThan(30.01);
  });

  it('incluir a condição manda "diagnostico" (nome da seção no banco)', async () => {
    const usuario = userEvent.setup();
    const criar = vi.fn(async () => ({ acessoId: 'a1', token: 'x'.repeat(30) }));
    montar(ID_THEO, { fonte: { ...criarFonteMemoria(), criarAcesso: criar } });
    await screen.findByRole('radio', { name: /Familiar/ });
    await usuario.click(screen.getByRole('radio', { name: /Familiar/ }));
    await usuario.click(parte(/O que escolhi contar sobre mim/));
    await usuario.click(screen.getByRole('button', { name: 'Criar link' }));
    await screen.findByRole('heading', { name: /Link criado/ });
    const chamada = (
      criar.mock.calls[0] as unknown as [Parameters<FonteCompartilhar['criarAcesso']>[0]]
    )[0];
    expect(chamada.secoes).toContain('diagnostico');
    expect(chamada.secoes).not.toContain('condicao');
  });

  it('falha ao criar mostra uma frase simples, sem erro técnico, e mantém o formulário', async () => {
    const usuario = userEvent.setup();
    montar(ID_BRUNO, { memoria: { falharAoCriar: true } });
    await screen.findByRole('radio', { name: /Familiar/ });
    await usuario.click(screen.getByRole('radio', { name: /Familiar/ }));
    await usuario.click(screen.getByRole('button', { name: 'Criar link' }));
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Não deu para criar o link agora. Tente de novo.');
    expect(alerta.textContent).not.toMatch(/falha simulada/);
    expect(screen.getByRole('button', { name: 'Criar link' })).toBeVisible();
  });
});

describe('lista de acessos', () => {
  const visto: AcessoListado = {
    id: 'v1',
    papel: 'trabalho',
    rotulo: null,
    secoes: ['nucleo', 'trabalho'],
    criadoEm: '2026-11-25T12:00:00.000Z',
    expiraEm: '2999-01-01T12:00:00.000Z',
    revogadoEm: null,
    ultimoVistoEm: '2026-11-28T15:00:00.000Z',
    vezesVisto: 1,
  };
  const revogado: AcessoListado = {
    ...visto,
    id: 'r1',
    papel: 'professor',
    secoes: ['nucleo', 'escola'],
    revogadoEm: '2026-11-29T10:00:00.000Z',
    ultimoVistoEm: null,
    vezesVisto: 0,
  };

  it('mostra "visto por [papel] em [data]", o estado e o botão de parar só no que está ativo', async () => {
    montar(ID_BRUNO, { memoria: { acessos: [visto, revogado] } });
    const lista = await screen.findByRole('region', { name: 'Links que você já criou' });
    const itens = await within(lista).findAllByRole('listitem');
    expect(itens).toHaveLength(2);
    expect(
      within(itens[0]!).getByText('Visto por gestor ou colega de trabalho em 28/11/2026'),
    ).toBeVisible();
    // O botão diz "Parar de compartilhar" e o nome acessível continua dizendo de qual link se trata.
    const botao = within(itens[0]!).getByRole('button', {
      name: /Parar de compartilhar o link para gestor/,
    });
    expect(botao).toBeVisible();
    expect(botao).toHaveTextContent('Parar de compartilhar');
    expect(within(itens[1]!).getByText('Ainda ninguém abriu este link.')).toBeVisible();
    expect(within(itens[1]!).getByText(/Compartilhamento parado em 29\/11\/2026/)).toBeVisible();
    expect(within(itens[1]!).queryByRole('button')).toBeNull();
  });

  it('revogar chama a RPC, avisa e o link passa a "revogado" sem o botão', async () => {
    const usuario = userEvent.setup();
    const { fonte } = montar(ID_BRUNO, { memoria: { acessos: [{ ...visto }] } });
    const revogar = vi.spyOn(fonte, 'revogarAcesso');
    await screen.findByRole('region', { name: 'Links que você já criou' });
    await usuario.click(
      await screen.findByRole('button', { name: /Parar de compartilhar o link para gestor/ }),
    );
    expect(revogar).toHaveBeenCalledWith('v1');
    const aviso = await screen.findByText(/Você parou de compartilhar\. Este link não abre mais\./);
    await waitFor(() => expect(aviso).toHaveFocus());
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /Parar de compartilhar o link/ })).toBeNull(),
    );
    expect(screen.getByText(/Compartilhamento parado em/)).toBeVisible();
  });

  it('parar de compartilhar o link recém-criado troca o painel "Link criado" por um aviso', async () => {
    const usuario = userEvent.setup();
    montar(ID_BRUNO);
    await usuario.click(await screen.findByRole('radio', { name: /Gestor ou colega de trabalho/ }));
    await usuario.click(screen.getByRole('button', { name: 'Criar link' }));
    await screen.findByRole('heading', { name: /Link criado/ });
    expect(screen.getByLabelText('Link para enviar')).toBeVisible();

    await usuario.click(
      await screen.findByRole('button', { name: /Parar de compartilhar o link para gestor/ }),
    );
    expect(await screen.findByText(/O link não abre mais\. Se quiser, crie outro\./)).toBeVisible();
    // o link some do painel: ninguém copia um link que já não abre
    expect(screen.queryByLabelText('Link para enviar')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Copiar link' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Criar outro link' })).toBeVisible();
  });

  it('parar de compartilhar OUTRO link não mexe no painel "Link criado"', async () => {
    const usuario = userEvent.setup();
    montar(ID_BRUNO, { memoria: { acessos: [{ ...visto }] } });
    await usuario.click(await screen.findByRole('radio', { name: /Familiar/ }));
    await usuario.click(screen.getByRole('button', { name: 'Criar link' }));
    await screen.findByRole('heading', { name: /Link criado/ });
    await usuario.click(
      await screen.findByRole('button', { name: /Parar de compartilhar o link para gestor/ }),
    );
    await screen.findByText(/Compartilhamento parado em/);
    expect(screen.getByLabelText('Link para enviar')).toBeVisible();
    expect(screen.queryByText(/O link não abre mais/)).toBeNull();
  });

  it('um link criado agora entra na lista na hora', async () => {
    const usuario = userEvent.setup();
    montar(ID_BRUNO);
    expect(await screen.findByText('Você ainda não criou nenhum link.')).toBeVisible();
    await usuario.click(screen.getByRole('radio', { name: /Gestor ou colega de trabalho/ }));
    await usuario.click(screen.getByRole('button', { name: 'Criar link' }));
    const lista = await screen.findByRole('region', { name: 'Links que você já criou' });
    expect(await within(lista).findByText('Para: Gestor ou colega de trabalho')).toBeVisible();
    expect(within(lista).getByText('Ainda ninguém abriu este link.')).toBeVisible();
  });

  it('membro sem autorização: esconde a lista com uma frase, sem erro técnico', async () => {
    montar(ID_THEO, { memoria: { semPermissaoParaListar: true } });
    expect(
      await screen.findByText('Só a pessoa ou um familiar autorizado vê os links deste perfil.'),
    ).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('membro sem autorização: o formulário de criar link também some, com uma frase no lugar', async () => {
    montar(ID_THEO, { memoria: { semPermissaoParaListar: true } });
    expect(
      await screen.findByText(
        'Só a pessoa ou um familiar autorizado pode compartilhar este perfil.',
      ),
    ).toBeVisible();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Criar link' })).toBeNull();
  });

  it('falha técnica ao listar mostra o aviso e deixa tentar de novo', async () => {
    montar(ID_THEO, { memoria: { falharAoListar: true } });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não deu para mostrar os links agora.',
    );
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeVisible();
  });
});

describe('perfil sem autorização da pessoa (regra 1)', () => {
  it('não mostra o formulário nem o botão de criar link: só a explicação e o caminho de volta', async () => {
    montar(ID_THEO, { fontePerfil: perfilSemAutorizacao() });
    expect(
      await screen.findByRole('heading', { name: 'Compartilhar está bloqueado' }),
    ).toBeVisible();
    expect(screen.getByText(/ainda não foi autorizado pela pessoa/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Criar link' })).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.getByRole('link', { name: 'Voltar ao perfil' })).toHaveAttribute(
      'href',
      `/perfil/${ID_THEO}`,
    );
    // nem chama a lista de links
    expect(screen.queryByText('Links que você já criou')).toBeNull();
  });
});

describe('estados do perfil', () => {
  it('perfil que não existe mostra a mensagem de não encontrado', async () => {
    montar('nao-existe');
    expect(
      await screen.findByRole('heading', { name: 'Não encontramos este perfil.' }),
    ).toBeVisible();
  });

  it('erro ao carregar o perfil deixa tentar de novo', async () => {
    montar(ID_THEO, { fontePerfil: criarFonteFixtures({ falharAoCarregar: true }) });
    expect(await screen.findByRole('alert')).toHaveTextContent('Suas respostas não se perderam');
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeVisible();
  });
});
