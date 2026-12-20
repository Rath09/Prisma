import { afterEach, describe, expect, it, vi } from 'vitest';
import { limparFalaAoSair } from './fala';

// Precisa de `window` e `document`, por isso roda no ambiente jsdom (arquivo .tsx).

function fingirSintese() {
  const fila: { text: string }[] = [];
  const sintese = {
    fila,
    getVoices: () => [],
    speak: vi.fn(),
    cancel: vi.fn(() => {
      fila.length = 0;
    }),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal('speechSynthesis', sintese);
  return sintese;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('limparFalaAoSair', () => {
  it('cancela ao abrir, ao fechar a página (pagehide) e ao esconder (visibilitychange)', () => {
    const sintese = fingirSintese();
    const desligar = limparFalaAoSair();
    expect(sintese.cancel).toHaveBeenCalledTimes(1); // ao montar a app

    window.dispatchEvent(new Event('pagehide'));
    expect(sintese.cancel).toHaveBeenCalledTimes(2);

    const estado = vi.spyOn(document, 'visibilityState', 'get');
    estado.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(sintese.cancel).toHaveBeenCalledTimes(2); // voltar à aba não corta nada

    estado.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(sintese.cancel).toHaveBeenCalledTimes(3);

    desligar();
    window.dispatchEvent(new Event('pagehide'));
    expect(sintese.cancel).toHaveBeenCalledTimes(3);
  });

  it('esvazia a fila que sobrou de antes', () => {
    const sintese = fingirSintese();
    sintese.fila.push({ text: 'sobra da aba anterior' });
    limparFalaAoSair()();
    expect(sintese.fila).toHaveLength(0);
  });
});
