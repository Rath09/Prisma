import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BotaoOuvir } from './BotaoOuvir';

function fingirSintese(lang: string) {
  const vozes = [{ lang, name: 'v', localService: true, default: true, voiceURI: 'v' }];
  const sintese = {
    getVoices: () => vozes,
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

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('BotaoOuvir', () => {
  it('some se não houver voz pt-BR', () => {
    fingirSintese('en-US');
    const { container } = render(<BotaoOuvir texto="Olá" />);
    expect(container.innerHTML).toBe('');
  });

  it('com voz pt-BR: lê ao apertar e vira "Parar de ouvir"', async () => {
    const user = userEvent.setup();
    const sintese = fingirSintese('pt-BR');
    render(<BotaoOuvir texto="Olá" />);
    await user.click(screen.getByRole('button', { name: 'Ouvir a pergunta' }));
    expect(sintese.speak).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Parar de ouvir' }));
    expect(sintese.cancel).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Ouvir a pergunta' })).toBeDefined();
  });

  it('entrando em outra pergunta com o `speaking` do Chrome ainda preso: o 1º clique lê', async () => {
    // Bug do Fundador: o cancel() da pergunta anterior é assíncrono no Chrome, então `speaking`
    // continua true na hora em que a nova tela monta. O clique virava "parar" e não fazia nada.
    const user = userEvent.setup();
    const sintese = fingirSintese('pt-BR') as ReturnType<typeof fingirSintese> & {
      speaking: boolean;
    };
    sintese.speaking = true;
    const { rerender } = render(<BotaoOuvir texto="Primeira" />);
    rerender(<BotaoOuvir texto="Segunda" />);
    sintese.speaking = false; // o Chrome terminou de cancelar, mas o botão não re-renderiza
    await user.click(screen.getByRole('button', { name: 'Ouvir a pergunta' }));
    expect(sintese.speak).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Parar de ouvir' })).toBeDefined();
  });

  it('com leitura automática em curso, o clique para a fala (e não começa outra)', async () => {
    const user = userEvent.setup();
    const sintese = fingirSintese('pt-BR');
    render(<BotaoOuvir texto="Olá" lerAoAbrir />);
    expect(sintese.speak).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Parar de ouvir' }));
    expect(sintese.speak).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Ouvir a pergunta' })).toBeDefined();
  });

  it('cancela a fala ao sair da tela', () => {
    const sintese = fingirSintese('pt-BR');
    const { unmount } = render(<BotaoOuvir texto="Olá" />);
    sintese.cancel.mockClear();
    unmount();
    expect(sintese.cancel).toHaveBeenCalled();
  });

  it('leitura automática fala 1 vez por pergunta, mesmo com re-render e StrictMode', () => {
    // Fila de verdade: `speak` enfileira, `cancel` esvazia (como o navegador).
    const sintese = fingirSintese('pt-BR');
    const fila: unknown[] = [];
    sintese.speak.mockImplementation((f: unknown) => void fila.push(f));
    sintese.cancel.mockImplementation(() => void (fila.length = 0));
    const { rerender } = render(
      <StrictMode>
        <BotaoOuvir texto="Primeira" lerAoAbrir />
      </StrictMode>,
    );
    expect(fila).toHaveLength(1); // o StrictMode monta duas vezes, mas só uma fala fica na fila
    const falasAteAqui = sintese.speak.mock.calls.length;

    // Re-renders sem mudar a pergunta (preferência igual, props novas) não falam de novo.
    rerender(
      <StrictMode>
        <BotaoOuvir texto="Primeira" lerAoAbrir aoComecar={() => {}} />
      </StrictMode>,
    );
    rerender(
      <StrictMode>
        <BotaoOuvir texto="Primeira" lerAoAbrir rotulo="Ouvir de novo" />
      </StrictMode>,
    );
    expect(sintese.speak).toHaveBeenCalledTimes(falasAteAqui);

    // Outra pergunta: lê uma vez e a anterior sai da fila.
    rerender(
      <StrictMode>
        <BotaoOuvir texto="Segunda" lerAoAbrir />
      </StrictMode>,
    );
    expect(fila).toHaveLength(1);
    expect((fila[0] as { text: string }).text).toBe('Segunda');
  });

  it('N cliques rápidos no botão deixam no máximo 1 fala na fila', async () => {
    const user = userEvent.setup();
    const sintese = fingirSintese('pt-BR');
    const fila: unknown[] = [];
    sintese.speak.mockImplementation((f: unknown) => void fila.push(f));
    sintese.cancel.mockImplementation(() => void (fila.length = 0));
    render(<BotaoOuvir texto="Olá" />);
    for (let i = 0; i < 6; i++) {
      await user.click(screen.getByRole('button'));
    }
    expect(fila.length).toBeLessThanOrEqual(1);
  });

  it('lerAoAbrir lê sozinho e relê quando o texto muda', () => {
    const sintese = fingirSintese('pt-BR');
    const { rerender } = render(<BotaoOuvir texto="Primeira" lerAoAbrir />);
    expect(sintese.speak).toHaveBeenCalledTimes(1);
    rerender(<BotaoOuvir texto="Segunda" lerAoAbrir />);
    expect(sintese.speak).toHaveBeenCalledTimes(2);
  });
});
