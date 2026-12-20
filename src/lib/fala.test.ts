import { afterEach, describe, expect, it, vi } from 'vitest';
import { cancelarFala, escolherVozPtBr, falar, falaSuportada, vozPtBrDisponivel } from './fala';

function voz(lang: string, extra: Partial<SpeechSynthesisVoice> = {}): SpeechSynthesisVoice {
  return {
    lang,
    name: `voz ${lang}`,
    localService: false,
    default: false,
    voiceURI: lang,
    ...extra,
  };
}

/** Falso `speechSynthesis` com a lista de vozes dada. */
function fingirSintese(vozes: SpeechSynthesisVoice[]) {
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
      voice: SpeechSynthesisVoice | null = null;
      constructor(public text: string) {}
    },
  );
  return sintese;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('escolherVozPtBr', () => {
  it('não escolhe nada sem voz pt-BR (inglês e português de Portugal não servem)', () => {
    expect(escolherVozPtBr([voz('en-US'), voz('pt-PT'), voz('es-ES')])).toBeNull();
    expect(escolherVozPtBr([])).toBeNull();
  });

  it('aceita pt-BR e a grafia pt_BR do Android', () => {
    expect(escolherVozPtBr([voz('en-US'), voz('pt_BR')])?.lang).toBe('pt_BR');
    expect(escolherVozPtBr([voz('PT-br')])?.lang).toBe('PT-br');
  });

  it('prefere a voz do aparelho', () => {
    const remota = voz('pt-BR', { name: 'remota' });
    const local = voz('pt-BR', { name: 'local', localService: true });
    expect(escolherVozPtBr([remota, local])?.name).toBe('local');
  });

  const nome = (n: string, extra: Partial<SpeechSynthesisVoice> = {}) =>
    voz('pt-BR', { name: n, ...extra });

  it('prefere voz "Natural" ou "Online" (Edge) a qualquer outra, mesmo sem ser do aparelho', () => {
    const lista = [
      nome('Microsoft Maria - Portuguese (Brazil)', { localService: true, default: true }),
      nome('Google português do Brasil'),
      nome('Microsoft Francisca Online (Natural) - Portuguese (Brazil)'),
    ];
    expect(escolherVozPtBr(lista)?.name).toContain('Francisca Online');
  });

  it('entre as naturais, prefere a feminina conhecida', () => {
    const lista = [
      nome('Microsoft Antonio Online (Natural) - Portuguese (Brazil)'),
      nome('Microsoft Thalita Online (Natural) - Portuguese (Brazil)'),
    ];
    expect(escolherVozPtBr(lista)?.name).toContain('Thalita');
  });

  it('sem natural: "Google português do Brasil" vem antes das femininas do sistema', () => {
    const lista = [
      nome('Microsoft Maria - Portuguese (Brazil)', { localService: true }),
      nome('Google português do Brasil'),
    ];
    expect(escolherVozPtBr(lista)?.name).toBe('Google português do Brasil');
  });

  it('sem natural nem Google: voz feminina conhecida antes de uma qualquer', () => {
    const lista = [
      nome('Microsoft Daniel - Portuguese (Brazil)', { localService: true, default: true }),
      nome('Luciana', { localService: true }),
    ];
    expect(escolherVozPtBr(lista)?.name).toBe('Luciana');
  });

  it('só desempata por aparelho e padrão quando o nome não diz nada', () => {
    const lista = [
      nome('A', { default: true }),
      nome('B', { localService: true }),
      nome('C', { localService: true, default: true }),
    ];
    expect(escolherVozPtBr(lista)?.name).toBe('C');
  });

  it('nunca escolhe voz de Portugal, mesmo natural', () => {
    const pt = voz('pt-PT', { name: 'Microsoft Raquel Online (Natural) - Portuguese (Portugal)' });
    expect(escolherVozPtBr([pt, nome('Voz comum')])?.name).toBe('Voz comum');
  });
});

describe('disponibilidade', () => {
  it('sem Web Speech no navegador: indisponível e falar não faz nada', () => {
    vi.stubGlobal('speechSynthesis', undefined);
    expect(falaSuportada()).toBe(false);
    expect(vozPtBrDisponivel()).toBe(false);
    expect(falar('olá')).toBe(false);
    expect(() => cancelarFala()).not.toThrow();
  });

  it('com Web Speech mas sem voz pt-BR: indisponível, não fala', () => {
    const sintese = fingirSintese([voz('en-US'), voz('pt-PT')]);
    expect(falaSuportada()).toBe(true);
    expect(vozPtBrDisponivel()).toBe(false);
    expect(falar('olá')).toBe(false);
    expect(sintese.speak).not.toHaveBeenCalled();
  });

  it('com voz pt-BR: disponível e fala com essa voz', () => {
    const sintese = fingirSintese([voz('en-US'), voz('pt-BR')]);
    expect(vozPtBrDisponivel()).toBe(true);
    expect(falar('olá')).toBe(true);
    expect(sintese.cancel).toHaveBeenCalledTimes(1); // corta a fala anterior
    expect(sintese.speak).toHaveBeenCalledTimes(1);
    const fala = sintese.speak.mock.calls[0]?.[0] as { lang: string; voice: SpeechSynthesisVoice };
    expect(fala.lang).toBe('pt-BR');
    expect(fala.voice.lang).toBe('pt-BR');
  });

  it('lê um pouco mais devagar e destrava a fila pausada do Chrome', () => {
    const sintese = fingirSintese([voz('pt-BR')]);
    Object.assign(sintese, { paused: true, resume: vi.fn() });
    falar('olá');
    const fala = sintese.speak.mock.calls[0]?.[0] as { rate: number };
    expect(fala.rate).toBe(0.95);
    expect((sintese as unknown as { resume: ReturnType<typeof vi.fn> }).resume).toHaveBeenCalled();
  });

  it('a voz é escolhida na hora de falar (a lista do Chrome chega depois)', () => {
    const vozes: SpeechSynthesisVoice[] = [];
    const sintese = fingirSintese(vozes);
    expect(vozPtBrDisponivel()).toBe(false);
    vozes.push(voz('pt-BR', { name: 'Microsoft Francisca Online (Natural)' }));
    expect(vozPtBrDisponivel()).toBe(true);
    falar('olá');
    const fala = sintese.speak.mock.calls[0]?.[0] as { voice: SpeechSynthesisVoice };
    expect(fala.voice.name).toContain('Francisca');
  });

  it('texto vazio não fala', () => {
    const sintese = fingirSintese([voz('pt-BR')]);
    expect(falar('   ')).toBe(false);
    expect(sintese.speak).not.toHaveBeenCalled();
  });

  it('cancelarFala corta a fala em curso', () => {
    const sintese = fingirSintese([voz('pt-BR')]);
    cancelarFala();
    expect(sintese.cancel).toHaveBeenCalledTimes(1);
  });
});

/** Falso `speechSynthesis` com fila de verdade: `speak` enfileira, `cancel` esvazia. */
function fingirSinteseComFila(opcoes: { cancelNaoEsvazia?: boolean } = {}) {
  const fila: { text: string; onstart?: () => void }[] = [];
  const sintese = {
    fila,
    paused: false,
    get pending() {
      return fila.length > 0;
    },
    getVoices: () => [voz('pt-BR')],
    speak: vi.fn((f: { text: string }) => void fila.push(f)),
    cancel: vi.fn(() => {
      if (!opcoes.cancelNaoEsvazia) fila.length = 0;
    }),
    resume: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal('speechSynthesis', sintese);
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      lang = '';
      voice: SpeechSynthesisVoice | null = null;
      onstart?: () => void;
      constructor(public text: string) {}
    },
  );
  return sintese;
}

describe('fila de fala (bug das falas antigas que saíam sozinhas)', () => {
  it('N cliques rápidos deixam no máximo 1 fala na fila', () => {
    const sintese = fingirSinteseComFila();
    for (let i = 0; i < 10; i++) falar(`clique ${i}`);
    expect(sintese.speak).toHaveBeenCalledTimes(10);
    expect(sintese.fila).toHaveLength(1);
    expect(sintese.fila[0]?.text).toBe('clique 9');
  });

  it('o cancel vem antes de cada speak', () => {
    const sintese = fingirSinteseComFila();
    falar('a');
    falar('b');
    const ordem = [
      ...sintese.cancel.mock.invocationCallOrder.map((n) => ['cancel', n] as const),
      ...sintese.speak.mock.invocationCallOrder.map((n) => ['speak', n] as const),
    ].sort((x, y) => x[1] - y[1]);
    expect(ordem.map(([nome]) => nome)).toEqual(['cancel', 'speak', 'cancel', 'speak']);
  });

  it('fila pausada e vazia: resume() depois do cancel() e antes do speak()', () => {
    const sintese = fingirSinteseComFila();
    sintese.paused = true;
    falar('olá');
    expect(sintese.resume).toHaveBeenCalledTimes(1);
    expect(sintese.resume.mock.invocationCallOrder[0]).toBeGreaterThan(
      sintese.cancel.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it('resume() nunca solta falas antigas: se o cancel não esvaziou a fila, não resume', () => {
    const sintese = fingirSinteseComFila({ cancelNaoEsvazia: true });
    sintese.fila.push({ text: 'velha 1' }, { text: 'velha 2' });
    sintese.paused = true;
    falar('nova');
    expect(sintese.resume).not.toHaveBeenCalled();
    expect(sintese.cancel).toHaveBeenCalledTimes(2); // tenta esvaziar uma segunda vez
  });

  it('sem estar pausada, nunca chama resume()', () => {
    const sintese = fingirSinteseComFila();
    falar('olá');
    expect(sintese.resume).not.toHaveBeenCalled();
  });

  it('uma fala antiga que começa a tocar depois de uma nova ter sido pedida é cortada', () => {
    const sintese = fingirSinteseComFila({ cancelNaoEsvazia: true });
    falar('velha');
    const velha = sintese.fila[0];
    falar('nova');
    sintese.cancel.mockClear();
    velha?.onstart?.();
    expect(sintese.cancel).toHaveBeenCalledTimes(1);
  });

  it('a fala atual que começa a tocar não é cortada', () => {
    const sintese = fingirSinteseComFila();
    falar('nova');
    sintese.cancel.mockClear();
    sintese.fila[0]?.onstart?.();
    expect(sintese.cancel).not.toHaveBeenCalled();
  });
});
