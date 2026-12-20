import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Balao } from './Balao';
import { BotoesNavegacao } from './BotoesNavegacao';
import { Mascote } from './Mascote';
import { Escala3 } from './Escala3';
import { GrupoOpcoes } from './GrupoOpcoes';
import { Opcao } from './Opcao';
import { Progresso } from './Progresso';
import type { OpcaoUi } from './tipos-ui';

const OPCOES: OpcaoUi[] = [
  { valor: 'bem', rotulo: 'Fico bem' },
  { valor: 'pouco', rotulo: 'Incomoda um pouco' },
  { valor: 'muito', rotulo: 'Incomoda muito' },
];

const MULTIPLA: OpcaoUi[] = [
  { valor: 'ler', rotulo: 'Ler' },
  { valor: 'ouvir', rotulo: 'Ouvir' },
  { valor: 'nada', rotulo: 'Prefiro não dizer', exclusiva: true },
];

function GrupoUnica() {
  const [valores, setValores] = useState<string[]>([]);
  return (
    <GrupoOpcoes
      tipo="unica"
      legenda="Barulho"
      opcoes={OPCOES}
      valores={valores}
      aoMudar={setValores}
    />
  );
}

function GrupoMultipla() {
  const [valores, setValores] = useState<string[]>([]);
  return (
    <GrupoOpcoes
      tipo="multipla"
      legenda="Preferência"
      opcoes={MULTIPLA}
      valores={valores}
      aoMudar={setValores}
    />
  );
}

describe('Opcao', () => {
  it('é um rádio nativo e o cartão inteiro é área de toque', async () => {
    const aoMudar = vi.fn();
    render(
      <Opcao tipo="radio" nome="p" valor="x" rotulo="Fico bem" marcada={false} aoMudar={aoMudar} />,
    );
    expect(screen.getByRole('radio', { name: 'Fico bem' })).toBeDefined();
    await userEvent.click(screen.getByText('Fico bem'));
    expect(aoMudar).toHaveBeenCalledWith('x', true);
  });

  it('esconde a figura quando a imagem não existe, mas mantém o cartão', async () => {
    const { container } = render(
      <Opcao
        tipo="radio"
        nome="p"
        valor="x"
        rotulo="Fico bem"
        marcada={false}
        aoMudar={() => {}}
        pictograma="/pictogramas/nao-existe.png"
      />,
    );
    const img = container.querySelector('.opcao-figura img');
    expect(img).not.toBeNull();
    // O navegador avisa que a imagem falhou; o jsdom não carrega imagem, então avisamos à mão.
    const { fireEvent } = await import('@testing-library/react');
    fireEvent.error(img!);
    expect(container.querySelector('.opcao-figura')).toBeNull();
    expect(container.querySelector('.opcao-cartao-sem-figura')).not.toBeNull();
    expect(screen.getByRole('radio', { name: 'Fico bem' })).toBeDefined();
  });

  it('sem pictograma não desenha figura e o cartão vira lista', () => {
    const { container } = render(
      <Opcao tipo="checkbox" nome="p" valor="x" rotulo="Ler" marcada={false} aoMudar={() => {}} />,
    );
    expect(container.querySelector('.opcao-figura')).toBeNull();
    expect(container.querySelector('.opcao-cartao-sem-figura')).not.toBeNull();
  });

  it('com figura, o cartão não ganha a marca de sem figura', () => {
    const { container } = render(
      <Opcao
        tipo="radio"
        nome="p"
        valor="x"
        rotulo="Ler"
        marcada={false}
        aoMudar={() => {}}
        pictograma="/pictogramas/ler.png"
      />,
    );
    expect(container.querySelector('.opcao-figura')).not.toBeNull();
    expect(container.querySelector('.opcao-cartao-sem-figura')).toBeNull();
  });
});

describe('GrupoOpcoes (única): teclado', () => {
  it('é um grupo com legenda e as opções são rádios', () => {
    render(<GrupoUnica />);
    expect(screen.getByRole('group', { name: 'Barulho' })).toBeDefined();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });

  it('Tab entra no grupo, as setas movem e marcam, o foco acompanha', async () => {
    const user = userEvent.setup();
    render(<GrupoUnica />);
    await user.tab();
    expect(screen.getByRole('radio', { name: 'Fico bem' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: 'Incomoda um pouco' })).toHaveFocus();
    expect(screen.getByRole('radio', { name: 'Incomoda um pouco' })).toBeChecked();
    await user.keyboard('{ArrowDown}{ArrowDown}'); // dá a volta
    expect(screen.getByRole('radio', { name: 'Fico bem' })).toBeChecked();
    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('radio', { name: 'Incomoda muito' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Fico bem' })).not.toBeChecked();
  });
});

describe('GrupoOpcoes (múltipla): espaço e exclusiva', () => {
  it('espaço marca e desmarca a opção com foco', async () => {
    const user = userEvent.setup();
    render(<GrupoMultipla />);
    await user.tab();
    expect(screen.getByRole('checkbox', { name: 'Ler' })).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByRole('checkbox', { name: 'Ler' })).toBeChecked();
    await user.keyboard(' ');
    expect(screen.getByRole('checkbox', { name: 'Ler' })).not.toBeChecked();
  });

  it('marcar a exclusiva desmarca as outras, e marcar outra desmarca a exclusiva', async () => {
    const user = userEvent.setup();
    render(<GrupoMultipla />);
    await user.click(screen.getByRole('checkbox', { name: 'Ler' }));
    await user.click(screen.getByRole('checkbox', { name: 'Ouvir' }));
    expect(screen.getByRole('checkbox', { name: 'Ler' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Ouvir' })).toBeChecked();

    await user.click(screen.getByRole('checkbox', { name: 'Prefiro não dizer' }));
    expect(screen.getByRole('checkbox', { name: 'Prefiro não dizer' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Ler' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Ouvir' })).not.toBeChecked();

    await user.click(screen.getByRole('checkbox', { name: 'Ouvir' }));
    expect(screen.getByRole('checkbox', { name: 'Ouvir' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Prefiro não dizer' })).not.toBeChecked();
  });

  it('exclusiva também funciona pelo teclado (Tab + espaço)', async () => {
    const user = userEvent.setup();
    render(<GrupoMultipla />);
    await user.tab();
    await user.keyboard(' '); // Ler
    await user.tab();
    await user.tab(); // Prefiro não dizer
    expect(screen.getByRole('checkbox', { name: 'Prefiro não dizer' })).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByRole('checkbox', { name: 'Prefiro não dizer' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Ler' })).not.toBeChecked();
  });
});

describe('Escala3', () => {
  it('três rádios; escolher chama aoMudar com o valor', async () => {
    const user = userEvent.setup();
    const aoMudar = vi.fn();
    render(<Escala3 legenda="Quanto" opcoes={OPCOES} valor={null} aoMudar={aoMudar} />);
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    await user.click(screen.getByRole('radio', { name: 'Incomoda muito' }));
    expect(aoMudar).toHaveBeenCalledWith('muito');
  });
});

describe('GrupoOpcoes: grade só com figuras (S44a)', () => {
  const props = { tipo: 'unica', legenda: 'Barulho', valores: [], aoMudar: () => {} } as const;

  it('sem `grade`, o grupo é lista (sem a classe da grade)', () => {
    const { container } = render(<GrupoOpcoes {...props} opcoes={OPCOES} />);
    expect(container.querySelector('.opcoes')).not.toBeNull();
    expect(container.querySelector('.opcoes-grade')).toBeNull();
  });

  it('com `grade`, vira grade de 2 colunas', () => {
    const comFigura: OpcaoUi[] = [
      { valor: 'a', rotulo: 'Barulho', pictograma: '/pictogramas/x.png' },
    ];
    const { container } = render(<GrupoOpcoes {...props} opcoes={comFigura} grade />);
    expect(container.querySelector('.opcoes.opcoes-grade')).not.toBeNull();
  });

  it('a escala de 3 não vira grade, mesmo com `grade`', () => {
    const { container } = render(<GrupoOpcoes {...props} opcoes={OPCOES} escala grade />);
    expect(container.querySelector('.opcoes-escala')).not.toBeNull();
    expect(container.querySelector('.opcoes-grade')).toBeNull();
  });
});

describe('Mascote e Balao (S44a)', () => {
  it('o esquilo é enfeite por padrão (alt vazio) e usa o arquivo da pose', () => {
    const { container } = render(<Mascote pose="pensativo" tamanho={76} />);
    const img = container.querySelector('img') as HTMLImageElement;
    expect(img).toHaveAttribute('alt', '');
    expect(img).toHaveAttribute('src', '/marca/mascote-pensativo.webp');
    expect(img).toHaveAttribute('width', '76');
  });

  it('aceita um texto alternativo quando a imagem leva significado', () => {
    render(<Mascote pose="joinha" alt="Esquilo fazendo joinha" />);
    expect(screen.getByRole('img', { name: 'Esquilo fazendo joinha' })).toBeDefined();
  });

  it('o balão mostra o conteúdo ao lado do esquilo, e o leitor de tela só lê o conteúdo', () => {
    render(
      <Balao pose="notebook">
        <p>Conte uma vez quem você é.</p>
      </Balao>,
    );
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText('Conte uma vez quem você é.')).toBeDefined();
  });
});

describe('Progresso', () => {
  it('mostra "Pergunta X de N" numa região educada', () => {
    render(<Progresso posicao={3} total={12} />);
    const texto = screen.getByText('Pergunta 3 de 12');
    expect(texto).toHaveAttribute('aria-live', 'polite');
  });

  it('posição nula não mostra número', () => {
    const { container } = render(<Progresso posicao={null} total={12} />);
    expect(container.textContent).not.toMatch(/\d/);
    expect(container.querySelector('.progresso-trilha')).toBeNull();
  });

  it('texto próprio com barraDe: o texto é o dado e a barra mostra a fração (S39)', () => {
    const { container } = render(
      <Progresso
        posicao={null}
        total={null}
        textoSemNumero="Antes de começar: 3 de 9"
        barraDe={{ posicao: 3, total: 9 }}
      />,
    );
    expect(screen.getByText('Antes de começar: 3 de 9')).toBeDefined();
    const preenchido = container.querySelector<HTMLElement>('.progresso-preenchido');
    expect(preenchido?.style.width).toBe('33%');
    expect(container.querySelector('.progresso-trilha')?.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('BotoesNavegacao', () => {
  const base = { aoVoltar: () => {}, aoNaoSei: () => {}, aoPular: () => {}, aoContinuar: () => {} };

  it('cada botão some quando a pergunta não permite', () => {
    render(<BotoesNavegacao {...base} podeVoltar={false} podeNaoSei={false} podePular={true} />);
    expect(screen.queryByRole('button', { name: /Voltar/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Não sei' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Pular' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDefined();
  });

  it('ordem na tela: Voltar, Não sei, Pular, Continuar', () => {
    render(<BotoesNavegacao {...base} podeVoltar podeNaoSei podePular />);
    const nomes = screen.getAllByRole('button').map((b) => b.textContent?.replace('←', '').trim());
    expect(nomes).toEqual(['Voltar', 'Não sei', 'Pular', 'Continuar']);
  });

  it('Continuar sem resposta continua focável e avisa em vez de avançar', async () => {
    const user = userEvent.setup();
    const aoContinuar = vi.fn();
    const aoSemResposta = vi.fn();
    render(
      <BotoesNavegacao
        {...base}
        aoContinuar={aoContinuar}
        podeVoltar
        podeNaoSei
        podePular
        continuarSemResposta
        aoContinuarSemResposta={aoSemResposta}
      />,
    );
    const botao = screen.getByRole('button', { name: 'Continuar' });
    expect(botao).toHaveAttribute('aria-disabled', 'true');
    expect(botao).not.toBeDisabled();
    botao.focus();
    await user.keyboard('{Enter}');
    expect(aoSemResposta).toHaveBeenCalledTimes(1);
    expect(aoContinuar).not.toHaveBeenCalled();
  });

  it('sem a prop `escolhido`, nenhum botão tem aria-pressed', () => {
    render(<BotoesNavegacao {...base} podeVoltar podeNaoSei podePular />);
    expect(screen.getByRole('button', { name: 'Não sei' })).not.toHaveAttribute('aria-pressed');
    expect(screen.getByRole('button', { name: 'Pular' })).not.toHaveAttribute('aria-pressed');
  });

  it('marca só o botão escolhido (aria-pressed) e a marca visual não entra no nome', () => {
    render(<BotoesNavegacao {...base} podeVoltar podeNaoSei podePular escolhido="naoSei" />);
    const naoSei = screen.getByRole('button', { name: 'Não sei' });
    expect(naoSei).toHaveAttribute('aria-pressed', 'true');
    expect(naoSei.textContent).toContain('✓');
    const pular = screen.getByRole('button', { name: 'Pular' });
    expect(pular).toHaveAttribute('aria-pressed', 'false');
    expect(pular.textContent).not.toContain('✓');
  });

  it('`escolhido` null: os dois ficam sem marca, mas com aria-pressed false', () => {
    render(<BotoesNavegacao {...base} podeVoltar podeNaoSei podePular escolhido={null} />);
    expect(screen.getByRole('button', { name: 'Não sei' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Pular' })).toHaveAttribute('aria-pressed', 'false');
  });
});
