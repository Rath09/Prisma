import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BotaoFalarNome } from './BotaoFalarNome';

class ReconhecedorFalso {
  static ultimo: ReconhecedorFalso | null = null;
  lang = '';
  continuous = true;
  interimResults = true;
  maxAlternatives = 0;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null = null;
  onerror: ((e: { error?: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn(() => this.onend?.());
  constructor() {
    ReconhecedorFalso.ultimo = this;
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  ReconhecedorFalso.ultimo = null;
});

describe('BotaoFalarNome', () => {
  it('sem reconhecimento de voz no navegador: o botão não aparece', () => {
    const { container } = render(<BotaoFalarNome aoTexto={() => {}} idApoio="apoio" />);
    expect(container.innerHTML).toBe('');
  });

  it('com reconhecimento: ouve em pt-BR, anuncia "ouvindo" e entrega o texto', async () => {
    vi.stubGlobal('SpeechRecognition', ReconhecedorFalso);
    const user = userEvent.setup();
    const aoTexto = vi.fn();
    render(<BotaoFalarNome aoTexto={aoTexto} idApoio="apoio" />);
    expect(
      screen.getByText('Sua voz passa pelo serviço do navegador para virar texto.'),
    ).toBeDefined();

    await user.click(screen.getByRole('button', { name: /Falar o nome/ }));
    const r = ReconhecedorFalso.ultimo!;
    expect(r.start).toHaveBeenCalledTimes(1);
    expect(r.lang).toBe('pt-BR');
    expect(r.continuous).toBe(false);
    expect(screen.getByRole('status').textContent).toBe('Estou ouvindo. Pode falar.');

    r.onresult?.({ results: [[{ transcript: ' Bruno ' }]] });
    r.onend?.();
    expect(aoTexto).toHaveBeenCalledWith('Bruno');
    await screen.findByRole('button', { name: /Falar o nome/ });
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('também aceita webkitSpeechRecognition e mostra aviso curto se der erro', async () => {
    vi.stubGlobal('webkitSpeechRecognition', ReconhecedorFalso);
    const user = userEvent.setup();
    render(<BotaoFalarNome aoTexto={() => {}} idApoio="apoio" />);
    await user.click(screen.getByRole('button', { name: /Falar o nome/ }));
    const r = ReconhecedorFalso.ultimo!;
    r.onerror?.({ error: 'not-allowed' });
    r.onend?.();
    expect((await screen.findByRole('status')).textContent).toBe(
      'Não deu para ouvir. Você pode escrever o nome.',
    );
  });
});
