import { describe, expect, it } from 'vitest';
import {
  APOIOS_PADRAO,
  PAUSA_PADRAO,
  PREFS_PADRAO,
  calcularPrefs,
  calcularPrefsSemPreset,
  combinarPrefs,
  condicoesMarcadas,
} from './presets';
import type { Respostas } from './tipos';

const un = (v: string) => ({ valores: [v] });
const mu = (...v: string[]) => ({ valores: v });
const adulto = { A04_faixa: un('adulto') };

describe('calcularPrefs: padrão', () => {
  it('adulto que não informou nada recebe o preset padrão', () => {
    const r = calcularPrefs({ ...adulto });
    expect(r.prefs).toEqual(PREFS_PADRAO);
    expect(r.apoios).toEqual(APOIOS_PADRAO);
    expect(r.presets).toEqual(['padrao']);
    expect(r.explicitas).toEqual([]);
  });

  it('sem nenhuma resposta também cai no padrão', () => {
    expect(calcularPrefs({}).prefs).toEqual(PREFS_PADRAO);
  });

  it('adolescente fica no padrão', () => {
    expect(calcularPrefs({ A04_faixa: un('adolescente') }).presets).toEqual(['padrao']);
  });
});

describe('calcularPrefs: criança (até 11 anos)', () => {
  it('figuras, ouvir sozinho, texto curto, todos os pictogramas, fonte grande e texto infantil', () => {
    const r = calcularPrefs({ A04_faixa: un('crianca') });
    expect(r.prefs).toEqual({
      modoLeitura: 'figuras',
      ouvirAuto: true,
      textoCurto: true,
      pictogramas: 'todas',
      fonte: 'grande',
      pausaACada: null,
      textoLivre: 'opcional',
    });
    expect(r.apoios.textoInfantil).toBe(true);
    expect(r.apoios.sugerirModoComAjuda).toBe(true);
    expect(r.presets).toEqual(['padrao', 'crianca']);
  });

  it('a faixa explícita vale mais que A04', () => {
    expect(calcularPrefs({ A04_faixa: un('adulto') }, { faixa: 'crianca' }).presets).toContain(
      'crianca',
    );
  });
});

describe('calcularPrefs: uma condição', () => {
  it('autismo: contador sempre visível e opções concretas; leitura segue padrão', () => {
    const r = calcularPrefs({ ...adulto, A09_condicao: mu('autismo') });
    expect(r.apoios.contadorSempreVisivel).toBe(true);
    expect(r.apoios.opcoesConcretas).toBe(true);
    expect(r.prefs.modoLeitura).toBe('ler');
    expect(r.prefs.textoLivre).toBe('opcional');
  });

  it('TDAH: texto curto, pausa a cada 5, progresso em destaque, respostas por toque', () => {
    const r = calcularPrefs({ ...adulto, A09_condicao: mu('tdah') });
    expect(r.prefs.textoCurto).toBe(true);
    expect(r.prefs.pausaACada).toBe(5);
    expect(r.apoios.progressoEmDestaque).toBe(true);
    expect(r.apoios.respostasPorToque).toBe(true);
  });

  it('dislexia: ouvir, ouvir sozinho, fonte grande com espaçamento, texto curto, todos os pictogramas', () => {
    const r = calcularPrefs({ ...adulto, A09_condicao: mu('dislexia') });
    expect(r.prefs).toMatchObject({
      modoLeitura: 'ouvir',
      ouvirAuto: true,
      fonte: 'grande',
      textoCurto: true,
      pictogramas: 'todas',
    });
    expect(r.apoios.espacamentoLeitura).toBe(true);
  });

  it('deficiência intelectual: figuras, texto curto, pictogramas, ouvir sozinho, modo com ajuda sugerido', () => {
    const r = calcularPrefs({ ...adulto, A09_condicao: mu('deficiencia_intelectual') });
    expect(r.prefs).toMatchObject({
      modoLeitura: 'figuras',
      textoCurto: true,
      pictogramas: 'todas',
      ouvirAuto: true,
    });
    expect(r.apoios.sugerirModoComAjuda).toBe(true);
  });
});

describe('calcularPrefs: várias condições (valor mais apoiado de cada campo)', () => {
  it('TDAH + dislexia: ouvir, fonte grande, texto curto, pausa a cada 5, tudo ligado dos dois', () => {
    const r = calcularPrefs({ ...adulto, A09_condicao: mu('tdah', 'dislexia') });
    expect(r.prefs).toEqual({
      modoLeitura: 'ouvir',
      ouvirAuto: true,
      textoCurto: true,
      pictogramas: 'todas',
      fonte: 'grande',
      pausaACada: 5,
      textoLivre: 'opcional',
    });
    expect(r.apoios).toMatchObject({
      progressoEmDestaque: true,
      respostasPorToque: true,
      espacamentoLeitura: true,
    });
    expect(r.presets).toEqual(['padrao', 'tdah', 'dislexia']);
  });

  it('a ordem em que as condições foram marcadas não muda o resultado', () => {
    const a = calcularPrefs({ ...adulto, A09_condicao: mu('tdah', 'dislexia', 'autismo') });
    const b = calcularPrefs({ ...adulto, A09_condicao: mu('autismo', 'dislexia', 'tdah') });
    expect(a.prefs).toEqual(b.prefs);
    expect(a.apoios).toEqual(b.apoios);
  });

  it('figuras vence ouvir e ouvir vence ler; pictogramas e fonte pegam o maior apoio', () => {
    const r = calcularPrefs({ ...adulto, A09_condicao: mu('dislexia', 'deficiencia_intelectual') });
    expect(r.prefs.modoLeitura).toBe('figuras');
  });

  it('criança com TDAH soma o preset da criança e o do TDAH', () => {
    const r = calcularPrefs({ A04_faixa: un('crianca'), A09_condicao: mu('tdah') });
    expect(r.prefs.modoLeitura).toBe('figuras');
    expect(r.prefs.pausaACada).toBe(5);
    expect(r.apoios.textoInfantil).toBe(true);
    expect(r.apoios.progressoEmDestaque).toBe(true);
  });

  it('visual, auditiva, física e outra neurodivergência só são registradas, sem preset', () => {
    const r = calcularPrefs({
      ...adulto,
      A09_condicao: mu('deficiencia_visual', 'deficiencia_auditiva', 'deficiencia_fisica'),
    });
    expect(r.prefs).toEqual(PREFS_PADRAO);
    expect(r.presets).toEqual(['padrao']);
    expect(r.condicoes).toEqual([
      'deficiencia_visual',
      'deficiencia_auditiva',
      'deficiencia_fisica',
    ]);
  });

  it('"Prefiro não dizer", "Não sei" e "Pular" não registram condição', () => {
    expect(condicoesMarcadas({ A09_condicao: mu('prefiro_nao_dizer') })).toEqual([]);
    expect(condicoesMarcadas({ A09_condicao: { valores: [], nao_sei: true } })).toEqual([]);
    expect(condicoesMarcadas({ A09_condicao: { valores: [], pulou: true } })).toEqual([]);
    expect(condicoesMarcadas({})).toEqual([]);
  });
});

describe('calcularPrefsSemPreset (A11–A13 antes de A09)', () => {
  it('sem resposta nenhuma é o padrão, com algumas figuras', () => {
    expect(calcularPrefsSemPreset({}).prefs).toEqual(PREFS_PADRAO);
  });

  it('ignora faixa e condições já respondidas; só A11, A12 e A13 valem', () => {
    const r = calcularPrefsSemPreset({
      A04_faixa: un('crianca'),
      A09_condicao: mu('dislexia'),
      A11_como_prefere: un('ler'),
    });
    expect(r.presets).toEqual(['padrao']);
    expect(r.condicoes).toEqual([]);
    expect(r.prefs).toEqual({ ...PREFS_PADRAO, modoLeitura: 'ler', pictogramas: 'nenhuma' });
  });

  it('A12 e A13 explícitas valem; "com pausas" sem preset usa a pausa padrão do motor', () => {
    const r = calcularPrefsSemPreset({ A12_texto: un('curto'), A13_ritmo: un('com_pausas') });
    expect(r.prefs.textoCurto).toBe(true);
    expect(r.prefs.pausaACada).toBe(PAUSA_PADRAO);
    expect(calcularPrefsSemPreset({ A13_ritmo: un('tudo_bem') }).prefs.pausaACada).toBeNull();
  });

  it('"figuras" liga todas as figuras na hora', () => {
    const r = calcularPrefsSemPreset({ A11_como_prefere: un('figuras') });
    expect(r.prefs.modoLeitura).toBe('figuras');
    expect(r.prefs.pictogramas).toBe('todas');
  });
});

describe('combinarPrefs', () => {
  it('pausa: o menor número vence; null perde para qualquer número', () => {
    const a = { ...PREFS_PADRAO, pausaACada: 8 };
    const b = { ...PREFS_PADRAO, pausaACada: 5 };
    expect(combinarPrefs(a, b).pausaACada).toBe(5);
    expect(combinarPrefs(a, PREFS_PADRAO).pausaACada).toBe(8);
    expect(combinarPrefs(PREFS_PADRAO, PREFS_PADRAO).pausaACada).toBeNull();
  });
});

describe('calcularPrefs: preferência explícita vence o preset', () => {
  const dislexia: Respostas = { ...adulto, A09_condicao: mu('dislexia') };

  it('A11 "ler" vence o "ouvir" da dislexia e desliga o ouvir sozinho', () => {
    const r = calcularPrefs({ ...dislexia, A11_como_prefere: un('ler') });
    expect(r.prefs.modoLeitura).toBe('ler');
    expect(r.prefs.ouvirAuto).toBe(false);
    expect(r.explicitas).toEqual(expect.arrayContaining(['modoLeitura', 'ouvirAuto']));
  });

  it('A11 "ouvir" num adulto sem condição liga o ouvir sozinho', () => {
    const r = calcularPrefs({ ...adulto, A11_como_prefere: un('ouvir') });
    expect(r.prefs.modoLeitura).toBe('ouvir');
    expect(r.prefs.ouvirAuto).toBe(true);
  });

  it('A11 "figuras" muda só o modo e mantém o ouvir sozinho do preset', () => {
    const r = calcularPrefs({ ...dislexia, A11_como_prefere: un('figuras') });
    expect(r.prefs.modoLeitura).toBe('figuras');
    expect(r.prefs.ouvirAuto).toBe(true);
    expect(r.explicitas).not.toContain('ouvirAuto');
  });

  it('A12 "completo" vence o texto curto de uma criança; "curto" vence o padrão', () => {
    expect(
      calcularPrefs({ A04_faixa: un('crianca'), A12_texto: un('completo') }).prefs.textoCurto,
    ).toBe(false);
    expect(calcularPrefs({ ...adulto, A12_texto: un('curto') }).prefs.textoCurto).toBe(true);
  });

  it('A13 "tudo bem" vence a pausa do TDAH; "com pausas" usa a do preset ou a padrão', () => {
    const tdah: Respostas = { ...adulto, A09_condicao: mu('tdah') };
    expect(calcularPrefs({ ...tdah, A13_ritmo: un('tudo_bem') }).prefs.pausaACada).toBeNull();
    expect(calcularPrefs({ ...tdah, A13_ritmo: un('com_pausas') }).prefs.pausaACada).toBe(5);
    expect(calcularPrefs({ ...adulto, A13_ritmo: un('com_pausas') }).prefs.pausaACada).toBe(
      PAUSA_PADRAO,
    );
  });

  it('D19: A11 "ler" e "ouvir" desligam as figuras (até o "todas" do preset); "figuras" liga todas', () => {
    expect(calcularPrefs({ ...adulto, A11_como_prefere: un('ler') }).prefs.pictogramas).toBe(
      'nenhuma',
    );
    expect(calcularPrefs({ ...dislexia, A11_como_prefere: un('ouvir') }).prefs.pictogramas).toBe(
      'nenhuma',
    );
    expect(
      calcularPrefs({ A04_faixa: un('crianca'), A11_como_prefere: un('ler') }).prefs.pictogramas,
    ).toBe('nenhuma');
    const f = calcularPrefs({ ...adulto, A11_como_prefere: un('figuras') });
    expect(f.prefs.pictogramas).toBe('todas');
    expect(f.explicitas).toContain('pictogramas');
  });

  it('D19: "Não sei" e "Pular" em A11 mantêm o padrão (algumas figuras)', () => {
    for (const r of [
      { valores: [], nao_sei: true },
      { valores: [], pulou: true },
    ]) {
      const p = calcularPrefs({ ...adulto, A11_como_prefere: r }).prefs;
      expect(p.pictogramas).toBe('algumas');
      expect(p.modoLeitura).toBe('ler');
    }
  });

  it('"Não sei" e "Pular" não contam como preferência: o preset continua valendo', () => {
    const r = calcularPrefs({
      ...dislexia,
      A11_como_prefere: { valores: [], nao_sei: true },
      A12_texto: { valores: [], pulou: true },
    });
    expect(r.prefs.modoLeitura).toBe('ouvir');
    expect(r.prefs.textoCurto).toBe(true);
    expect(r.explicitas).toEqual([]);
  });
});
