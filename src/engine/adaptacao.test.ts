import { describe, expect, it } from 'vitest';
import {
  ADAPTACAO_INICIAL,
  aplicarAdaptacao,
  lerEstadoAdaptacao,
  pararLeituraAutomatica,
  proximaSugestao,
  registrarOuvir,
  registrarTela,
  responderSugestao,
  telasComOuvir,
  type EstadoAdaptacao,
  type EventoTela,
} from './adaptacao';
import { PREFS_PADRAO } from './presets';

/** Telas T1..Tn; `ouviu` diz em quais (1, 2, ...) a pessoa tocou em "Ouvir". */
function historicoDe(n: number, ouviu: number[]): EventoTela[] {
  return Array.from({ length: n }, (_, i) => ({
    tela: `T${i + 1}`,
    usouOuvir: ouviu.includes(i + 1),
  }));
}

const desligado = { ouvirAuto: false };

describe('proximaSugestao: "Ouvir" em 3 das últimas 5 telas', () => {
  it('dispara com 3 de 5', () => {
    expect(proximaSugestao(historicoDe(5, [1, 3, 5]), desligado, ADAPTACAO_INICIAL)).toBe(
      'leitura_automatica',
    );
  });

  it('não dispara com 2 de 5', () => {
    expect(proximaSugestao(historicoDe(5, [2, 4]), desligado, ADAPTACAO_INICIAL)).toBeNull();
  });

  it('só conta as últimas 5: um "Ouvir" que ficou para trás não vale', () => {
    // 7 telas, "Ouvir" nas 1, 2 e 7: nas últimas 5 (3 a 7) só a 7 conta.
    expect(proximaSugestao(historicoDe(7, [1, 2, 7]), desligado, ADAPTACAO_INICIAL)).toBeNull();
    expect(proximaSugestao(historicoDe(7, [3, 4, 7]), desligado, ADAPTACAO_INICIAL)).toBe(
      'leitura_automatica',
    );
  });

  it('não dispara se a leitura automática já está ligada', () => {
    expect(
      proximaSugestao(historicoDe(5, [1, 2, 3]), { ouvirAuto: true }, ADAPTACAO_INICIAL),
    ).toBeNull();
  });

  it('dispara só uma vez: depois de feita (aceita ou recusada) não volta', () => {
    const h = historicoDe(5, [1, 2, 3, 4, 5]);
    expect(proximaSugestao(h, desligado, ADAPTACAO_INICIAL)).toBe('leitura_automatica');
    const aceita: EstadoAdaptacao = responderSugestao(ADAPTACAO_INICIAL, true);
    expect(proximaSugestao(h, desligado, aceita)).toBeNull();
    // Mesmo se depois a pessoa parar de ler sozinho, a sugestão não volta.
    expect(proximaSugestao(h, desligado, pararLeituraAutomatica(aceita))).toBeNull();
  });

  it('não repete depois de recusada, por mais que a pessoa continue usando o "Ouvir"', () => {
    const recusada = responderSugestao(ADAPTACAO_INICIAL, false);
    expect(recusada.sugestaoLeitura).toBe('recusada');
    expect(proximaSugestao(historicoDe(5, [1, 2, 3, 4, 5]), desligado, recusada)).toBeNull();
  });

  it('a mesma tela revisitada (Voltar) conta uma vez só', () => {
    let h: EventoTela[] = [];
    for (const tela of ['A', 'B', 'A', 'B', 'A']) h = registrarOuvir(registrarTela(h, tela), tela);
    expect(telasComOuvir(h)).toBe(2);
    expect(proximaSugestao(h, desligado, ADAPTACAO_INICIAL)).toBeNull();
  });
});

describe('aceitar e recusar', () => {
  it('aceitar liga a leitura automática', () => {
    const estado = responderSugestao(ADAPTACAO_INICIAL, true);
    expect(estado).toEqual({ sugestaoLeitura: 'aceita', leituraAutomatica: true });
    expect(aplicarAdaptacao(PREFS_PADRAO, estado).ouvirAuto).toBe(true);
  });

  it('recusar não liga nada e lembra da recusa', () => {
    const estado = responderSugestao(ADAPTACAO_INICIAL, false);
    expect(estado.leituraAutomatica).toBeNull();
    expect(aplicarAdaptacao(PREFS_PADRAO, estado)).toEqual(PREFS_PADRAO);
  });

  it('"Parar de ler sozinho" desliga, mesmo que a leitura venha das preferências', () => {
    const estado = pararLeituraAutomatica(ADAPTACAO_INICIAL);
    const comOuvirAuto = { ...PREFS_PADRAO, ouvirAuto: true };
    expect(aplicarAdaptacao(comOuvirAuto, estado).ouvirAuto).toBe(false);
  });

  it('sem escolha feita, as preferências ficam como estão (mesmo objeto)', () => {
    expect(aplicarAdaptacao(PREFS_PADRAO, ADAPTACAO_INICIAL)).toBe(PREFS_PADRAO);
  });
});

describe('histórico', () => {
  it('registrarTela não duplica a tela em que a pessoa já está e guarda só as últimas', () => {
    let h: EventoTela[] = [];
    h = registrarTela(h, 'A');
    h = registrarTela(h, 'A');
    expect(h).toHaveLength(1);
    for (let i = 0; i < 30; i += 1) h = registrarTela(h, `T${i}`);
    expect(h.length).toBeLessThanOrEqual(10);
  });

  it('registrarOuvir marca a tela de agora e não mexe nas outras', () => {
    let h = registrarTela(registrarTela([], 'A'), 'B');
    h = registrarOuvir(h, 'B');
    expect(h).toEqual([
      { tela: 'A', usouOuvir: false },
      { tela: 'B', usouOuvir: true },
    ]);
  });

  it('não altera o histórico recebido', () => {
    const h = historicoDe(2, []);
    registrarOuvir(h, 'T2');
    expect(h[1]?.usouOuvir).toBe(false);
  });
});

describe('lerEstadoAdaptacao', () => {
  it('lê o que foi guardado', () => {
    expect(lerEstadoAdaptacao({ sugestaoLeitura: 'recusada', leituraAutomatica: null })).toEqual({
      sugestaoLeitura: 'recusada',
      leituraAutomatica: null,
    });
    expect(lerEstadoAdaptacao({ sugestaoLeitura: 'aceita', leituraAutomatica: true })).toEqual({
      sugestaoLeitura: 'aceita',
      leituraAutomatica: true,
    });
  });

  it('lixo, vazio ou ausente vira o estado inicial', () => {
    for (const ruim of [undefined, null, 3, 'x', [], { sugestaoLeitura: 'qualquer' }]) {
      expect(lerEstadoAdaptacao(ruim)).toEqual(ADAPTACAO_INICIAL);
    }
  });
});
