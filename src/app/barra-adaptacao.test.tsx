// Barra de adaptação da tela (S52, D34): tamanho, contraste e dislexia na raiz, guardados no aparelho,
// e a escolha da barra por cima do preset do questionário. O "recolhida no celular" é CSS (captura).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BarraAdaptacao } from './BarraAdaptacao';
import { PreferenciasApresentacao } from './PreferenciasApresentacao';
import {
  CHAVE_ADAPTACAO_TELA,
  contarAjustes,
  iniciarAdaptacaoTela,
  lerAdaptacaoTela,
  tamanhoEfetivo,
} from './adaptacao-tela';

const raiz = () => document.documentElement;
// O indicador de tamanho não tem papel próprio (um `status` a mais na página quebraria as telas que
// procuram o aviso delas); ele é uma região `aria-live`.
const indicador = () => document.querySelector('.adaptar-indicador') as HTMLElement;
const MENOS = { name: /^A-/ };
const MAIS = { name: /^A\+/ };
const CONTRASTE = { name: 'Contraste alto' };
const DISLEXIA = { name: 'Fonte para dislexia' };
const ATRIBUTOS = ['data-tamanho', 'data-contraste', 'data-dislexia', 'data-fonte'];

beforeEach(() => window.localStorage.clear());

afterEach(() => {
  vi.restoreAllMocks();
  for (const a of ATRIBUTOS) raiz().removeAttribute(a);
});

describe('tamanho do texto', () => {
  it('sem escolha, não põe data-tamanho e começa em "padrão", com A- no mínimo', () => {
    render(<BarraAdaptacao />);
    expect(raiz().hasAttribute('data-tamanho')).toBe(false);
    expect(indicador()).toHaveTextContent('Texto padrão');
    expect(screen.getByRole('button', MENOS)).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', MAIS)).toHaveAttribute('aria-disabled', 'false');
  });

  it('A+ sobe até "maior" e para; A- desce até "padrão" e para', async () => {
    const usuario = userEvent.setup();
    render(<BarraAdaptacao />);
    const mais = screen.getByRole('button', MAIS);
    const menos = screen.getByRole('button', MENOS);

    await usuario.click(mais);
    expect(raiz().getAttribute('data-tamanho')).toBe('grande');
    expect(indicador()).toHaveTextContent('Texto grande');
    await usuario.click(mais);
    expect(raiz().getAttribute('data-tamanho')).toBe('maior');
    expect(mais).toHaveAttribute('aria-disabled', 'true');
    await usuario.click(mais); // no extremo: nada muda
    expect(raiz().getAttribute('data-tamanho')).toBe('maior');

    await usuario.click(menos);
    await usuario.click(menos);
    expect(raiz().getAttribute('data-tamanho')).toBe('normal');
    expect(menos).toHaveAttribute('aria-disabled', 'true');
    await usuario.click(menos);
    expect(raiz().getAttribute('data-tamanho')).toBe('normal');
  });

  it('A- e A+ dizem o que fazem para o leitor de tela', () => {
    render(<BarraAdaptacao />);
    expect(screen.getByRole('button', { name: 'A-, diminuir o texto' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'A+, aumentar o texto' })).toBeVisible();
  });
});

describe('contraste alto e fonte para dislexia', () => {
  it('ligam e desligam o atributo e o aria-pressed', async () => {
    const usuario = userEvent.setup();
    render(<BarraAdaptacao />);
    const contraste = screen.getByRole('button', CONTRASTE);
    const dislexia = screen.getByRole('button', DISLEXIA);
    expect(contraste).toHaveAttribute('aria-pressed', 'false');
    expect(dislexia).toHaveAttribute('aria-pressed', 'false');

    await usuario.click(contraste);
    expect(raiz().getAttribute('data-contraste')).toBe('alto');
    expect(contraste).toHaveAttribute('aria-pressed', 'true');
    await usuario.click(contraste);
    expect(raiz().hasAttribute('data-contraste')).toBe(false);
    expect(contraste).toHaveAttribute('aria-pressed', 'false');

    await usuario.click(dislexia);
    expect(raiz().getAttribute('data-dislexia')).toBe('sim');
    expect(dislexia).toHaveAttribute('aria-pressed', 'true');
    await usuario.click(dislexia);
    expect(raiz().hasAttribute('data-dislexia')).toBe(false);
    expect(dislexia).toHaveAttribute('aria-pressed', 'false');
  });

  it('o botão do celular mostra quantos ajustes estão ligados', async () => {
    const usuario = userEvent.setup();
    render(<BarraAdaptacao />);
    const abrir = screen.getByRole('button', { name: /^Adaptar tela/ });
    expect(abrir).toHaveAccessibleName('Adaptar tela');
    await usuario.click(screen.getByRole('button', CONTRASTE));
    expect(abrir).toHaveAccessibleName('Adaptar tela 1 ajuste');
    await usuario.click(screen.getByRole('button', DISLEXIA));
    await usuario.click(screen.getByRole('button', MAIS));
    expect(abrir).toHaveAccessibleName('Adaptar tela 3 ajustes');
  });

  it('abrir e fechar o painel no celular: aria-expanded e Esc devolve o foco ao botão', async () => {
    const usuario = userEvent.setup();
    render(<BarraAdaptacao />);
    const abrir = screen.getByRole('button', { name: /^Adaptar tela/ });
    expect(abrir).toHaveAttribute('aria-expanded', 'false');
    await usuario.click(abrir);
    expect(abrir).toHaveAttribute('aria-expanded', 'true');
    screen.getByRole('button', CONTRASTE).focus();
    await usuario.keyboard('{Escape}');
    expect(abrir).toHaveAttribute('aria-expanded', 'false');
    expect(abrir).toHaveFocus();
  });
});

describe('guardado no aparelho', () => {
  it('grava a escolha e um render novo (recarregar) lê de volta', async () => {
    const usuario = userEvent.setup();
    const primeira = render(<BarraAdaptacao />);
    await usuario.click(screen.getByRole('button', MAIS));
    await usuario.click(screen.getByRole('button', CONTRASTE));
    expect(JSON.parse(window.localStorage.getItem(CHAVE_ADAPTACAO_TELA) ?? '{}')).toEqual({
      tamanho: 'grande',
      contraste: true,
      dislexia: false,
    });
    primeira.unmount();
    for (const a of ATRIBUTOS) raiz().removeAttribute(a); // página nova: raiz limpa

    render(<BarraAdaptacao />);
    expect(raiz().getAttribute('data-tamanho')).toBe('grande');
    expect(raiz().getAttribute('data-contraste')).toBe('alto');
    expect(screen.getByRole('button', CONTRASTE)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', DISLEXIA)).toHaveAttribute('aria-pressed', 'false');
    expect(indicador()).toHaveTextContent('Texto grande');
  });

  it('iniciarAdaptacaoTela liga os atributos guardados antes de qualquer tela', () => {
    window.localStorage.setItem(
      CHAVE_ADAPTACAO_TELA,
      JSON.stringify({ tamanho: 'maior', contraste: false, dislexia: true }),
    );
    iniciarAdaptacaoTela();
    expect(raiz().getAttribute('data-tamanho')).toBe('maior');
    expect(raiz().getAttribute('data-dislexia')).toBe('sim');
    expect(raiz().hasAttribute('data-contraste')).toBe(false);
  });

  it('valor guardado quebrado ou estranho vira tudo desligado', () => {
    for (const lixo of ['{nao-e-json', '42', 'null', '{"tamanho":"gigante","contraste":"sim"}']) {
      window.localStorage.setItem(CHAVE_ADAPTACAO_TELA, lixo);
      expect(lerAdaptacaoTela()).toEqual({ tamanho: null, contraste: false, dislexia: false });
    }
  });

  it('sem localStorage (ler e gravar lançam), a barra abre e funciona, só não lembra', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const usuario = userEvent.setup();
    render(<BarraAdaptacao />);
    expect(screen.getByRole('button', CONTRASTE)).toHaveAttribute('aria-pressed', 'false');
    await usuario.click(screen.getByRole('button', CONTRASTE));
    await usuario.click(screen.getByRole('button', MAIS));
    expect(raiz().getAttribute('data-contraste')).toBe('alto');
    expect(raiz().getAttribute('data-tamanho')).toBe('grande');
  });
});

describe('a barra vence o preset do questionário', () => {
  // A09 "dislexia" liga data-fonte="grande" quando o preset está liberado.
  const respostasComPreset = { A09_condicao: { valores: ['dislexia'] } };

  function montarComPreset() {
    return render(
      <PreferenciasApresentacao respostas={respostasComPreset} presetLiberado>
        <BarraAdaptacao />
      </PreferenciasApresentacao>,
    );
  }

  it('sem escolha na barra, vale o preset (data-fonte) e o indicador diz "grande"', async () => {
    montarComPreset();
    expect(raiz().getAttribute('data-fonte')).toBe('grande');
    expect(raiz().hasAttribute('data-tamanho')).toBe(false);
    // o indicador acompanha o preset assim que a raiz muda (observador de atributo)
    await waitFor(() => expect(indicador()).toHaveTextContent('Texto grande'));
    expect(screen.getByRole('button', MAIS)).toHaveAttribute('aria-disabled', 'false');
  });

  it('com escolha na barra, o preset convive e não apaga data-tamanho, contraste nem dislexia', async () => {
    const usuario = userEvent.setup();
    const { rerender } = montarComPreset();
    await waitFor(() => expect(indicador()).toHaveTextContent('Texto grande'));
    await usuario.click(screen.getByRole('button', MAIS)); // grande -> maior
    await usuario.click(screen.getByRole('button', CONTRASTE));
    await usuario.click(screen.getByRole('button', DISLEXIA));

    // o questionário muda de resposta: o preset é aplicado de novo
    rerender(
      <PreferenciasApresentacao
        respostas={{ ...respostasComPreset, A11_como_prefere: { valores: ['ouvir'] } }}
        presetLiberado
      >
        <BarraAdaptacao />
      </PreferenciasApresentacao>,
    );
    expect(raiz().getAttribute('data-fonte')).toBe('grande'); // o preset continua lá...
    expect(raiz().getAttribute('data-tamanho')).toBe('maior'); // ...e a barra continua por cima
    expect(raiz().getAttribute('data-contraste')).toBe('alto');
    expect(raiz().getAttribute('data-dislexia')).toBe('sim');
  });

  it('o preset que sai da tela (cleanup) também não leva embora a escolha da barra', async () => {
    const usuario = userEvent.setup();
    const { unmount } = render(
      <>
        <BarraAdaptacao />
        <PreferenciasApresentacao respostas={respostasComPreset} presetLiberado>
          <p>pergunta</p>
        </PreferenciasApresentacao>
      </>,
    );
    await usuario.click(screen.getByRole('button', CONTRASTE));
    expect(raiz().getAttribute('data-fonte')).toBe('grande');
    unmount(); // sai a tela e a barra; a escolha já estava no aparelho
    expect(raiz().hasAttribute('data-fonte')).toBe(false);
    expect(lerAdaptacaoTela().contraste).toBe(true);
  });
});

describe('contas de exibição', () => {
  it('tamanhoEfetivo e contarAjustes', () => {
    const vazio = { tamanho: null, contraste: false, dislexia: false };
    expect(tamanhoEfetivo(vazio, null)).toBe('normal');
    expect(tamanhoEfetivo(vazio, 'grande')).toBe('grande');
    expect(tamanhoEfetivo({ ...vazio, tamanho: 'normal' }, 'grande')).toBe('normal');
    expect(contarAjustes(vazio, 'normal')).toBe(0);
    expect(contarAjustes({ ...vazio, contraste: true, dislexia: true }, 'grande')).toBe(3);
  });
});
