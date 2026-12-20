import { faixaDoContexto } from './fluxo';
import { temRespostaDeVerdade } from './showIf';
import type { ApoiosPreset, FaixaEtaria, Prefs, Respostas } from './tipos';

// Presets (camada 1 -> valores iniciais da camada 2), docs/arquitetura.md §4.2.
// Funções puras. A condição (A09) só serve para adaptar o questionário: nada daqui vai para o perfil.

export const ID_CONDICAO = 'A09_condicao';
export const ID_COMO_PREFERE = 'A11_como_prefere';
export const ID_TEXTO = 'A12_texto';
export const ID_RITMO = 'A13_ritmo';

/** Valor de A09 que não é condição (opção "exclusiva"). */
export const VALOR_PREFIRO_NAO_DIZER = 'prefiro_nao_dizer';

/** Pausa (em perguntas) usada quando a pessoa escolhe "com pausas" e nenhum preset definiu uma. PROPOSTA. */
export const PAUSA_PADRAO = 5;

export type IdPreset =
  'padrao' | 'crianca' | 'autismo' | 'tdah' | 'dislexia' | 'deficiencia_intelectual';

interface Preset {
  prefs: Partial<Prefs>;
  apoios: Partial<ApoiosPreset>;
}

export const PREFS_PADRAO: Prefs = {
  modoLeitura: 'ler',
  ouvirAuto: false,
  textoCurto: false,
  pictogramas: 'algumas',
  fonte: 'normal',
  pausaACada: null,
  textoLivre: 'opcional',
};

export const APOIOS_PADRAO: ApoiosPreset = {
  contadorSempreVisivel: false,
  progressoEmDestaque: false,
  opcoesConcretas: false,
  respostasPorToque: false,
  espacamentoLeitura: false,
  textoInfantil: false,
  sugerirModoComAjuda: false,
};

/** Tabela da §4.2. O que a linha não cita fica com o valor de `padrao`. */
export const PRESETS: Record<Exclude<IdPreset, 'padrao'>, Preset> = {
  crianca: {
    prefs: {
      modoLeitura: 'figuras',
      ouvirAuto: true,
      textoCurto: true,
      pictogramas: 'todas',
      fonte: 'grande',
    },
    apoios: { textoInfantil: true, sugerirModoComAjuda: true },
  },
  autismo: {
    prefs: { modoLeitura: 'ler', textoLivre: 'opcional' },
    apoios: { contadorSempreVisivel: true, opcoesConcretas: true },
  },
  tdah: {
    prefs: { textoCurto: true, pausaACada: 5 },
    apoios: { progressoEmDestaque: true, respostasPorToque: true },
  },
  dislexia: {
    prefs: {
      modoLeitura: 'ouvir',
      ouvirAuto: true,
      fonte: 'grande',
      textoCurto: true,
      pictogramas: 'todas',
    },
    apoios: { espacamentoLeitura: true },
  },
  deficiencia_intelectual: {
    prefs: {
      modoLeitura: 'figuras',
      textoCurto: true,
      pictogramas: 'todas',
      ouvirAuto: true,
    },
    apoios: { sugerirModoComAjuda: true },
  },
};

/** Condições de A09 que têm preset. As outras (visual, auditiva, física, outra) só são registradas. */
const PRESET_DA_CONDICAO: Record<string, Exclude<IdPreset, 'padrao' | 'crianca'>> = {
  autismo: 'autismo',
  tdah: 'tdah',
  dislexia: 'dislexia',
  deficiencia_intelectual: 'deficiencia_intelectual',
};

// ---------------------------------------------------------------- "mais apoiado"

const ORDEM_LEITURA: Prefs['modoLeitura'][] = ['ler', 'ouvir', 'figuras'];
const ORDEM_PICTOGRAMAS: Prefs['pictogramas'][] = ['nenhuma', 'algumas', 'todas'];

function maisApoiado<T>(ordem: T[], a: T, b: T): T {
  return ordem.indexOf(b) > ordem.indexOf(a) ? b : a;
}

/** Menor pausa = mais pausas = mais apoio; `null` (sem pausa) perde para qualquer número. */
function menorPausa(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return Math.min(a, b);
}

/** Combina dois conjuntos de prefs pegando o valor mais apoiado de cada campo. */
export function combinarPrefs(a: Prefs, b: Prefs): Prefs {
  return {
    modoLeitura: maisApoiado(ORDEM_LEITURA, a.modoLeitura, b.modoLeitura),
    ouvirAuto: a.ouvirAuto || b.ouvirAuto,
    textoCurto: a.textoCurto || b.textoCurto,
    pictogramas: maisApoiado(ORDEM_PICTOGRAMAS, a.pictogramas, b.pictogramas),
    fonte: a.fonte === 'grande' || b.fonte === 'grande' ? 'grande' : 'normal',
    pausaACada: menorPausa(a.pausaACada, b.pausaACada),
    textoLivre: a.textoLivre === 'oculto' || b.textoLivre === 'oculto' ? 'oculto' : 'opcional',
  };
}

function combinarApoios(a: ApoiosPreset, b: ApoiosPreset): ApoiosPreset {
  return {
    contadorSempreVisivel: a.contadorSempreVisivel || b.contadorSempreVisivel,
    progressoEmDestaque: a.progressoEmDestaque || b.progressoEmDestaque,
    opcoesConcretas: a.opcoesConcretas || b.opcoesConcretas,
    respostasPorToque: a.respostasPorToque || b.respostasPorToque,
    espacamentoLeitura: a.espacamentoLeitura || b.espacamentoLeitura,
    textoInfantil: a.textoInfantil || b.textoInfantil,
    sugerirModoComAjuda: a.sugerirModoComAjuda || b.sugerirModoComAjuda,
  };
}

// ---------------------------------------------------------------- cálculo

export interface ResultadoPrefs {
  prefs: Prefs;
  apoios: ApoiosPreset;
  /** Presets que entraram na combinação (sempre começa por `padrao`). */
  presets: IdPreset[];
  /** Todas as condições marcadas em A09, com ou sem preset (só registro; nunca vai ao perfil por aqui). */
  condicoes: string[];
  /** Campos de `Prefs` que vieram de uma escolha explícita (A11, A12, A13) e não do preset. */
  explicitas: (keyof Prefs)[];
}

/** Condições marcadas em A09, sem "Prefiro não dizer" e sem "Não sei"/"Pular". */
export function condicoesMarcadas(respostas: Respostas): string[] {
  const r = respostas[ID_CONDICAO];
  if (!temRespostaDeVerdade(r)) return [];
  return (r?.valores ?? []).filter((v) => v !== VALOR_PREFIRO_NAO_DIZER);
}

/** Preset por faixa e condições, já combinado (valor mais apoiado de cada campo), sem preferências. */
export function presetCombinado(
  faixa: FaixaEtaria | null,
  condicoes: string[],
): Pick<ResultadoPrefs, 'prefs' | 'apoios' | 'presets'> {
  const ids: Exclude<IdPreset, 'padrao'>[] = [];
  if (faixa === 'crianca') ids.push('crianca');
  for (const c of condicoes) {
    const id = PRESET_DA_CONDICAO[c];
    if (id && !ids.includes(id)) ids.push(id);
  }
  let prefs = PREFS_PADRAO;
  let apoios = APOIOS_PADRAO;
  for (const id of ids) {
    const p = PRESETS[id];
    prefs = combinarPrefs(prefs, { ...PREFS_PADRAO, ...p.prefs });
    apoios = combinarApoios(apoios, { ...APOIOS_PADRAO, ...p.apoios });
  }
  return { prefs, apoios, presets: ['padrao', ...ids] };
}

/** Primeiro valor de uma resposta de verdade (ignora "Não sei" e "Pular"), ou `null`. */
function escolha(respostas: Respostas, id: string): string | null {
  const r = respostas[id];
  if (!temRespostaDeVerdade(r)) return null;
  return r?.valores[0] ?? null;
}

/**
 * Prefs iniciais da pessoa: preset da faixa (A04) e das condições (A09), combinados; depois as
 * preferências explícitas (A11 como prefere, A12 texto, A13 ritmo), que SEMPRE vencem o preset.
 *  - A11 `ler` / `ouvir` / `figuras` = `modoLeitura`. `ouvir` liga `ouvirAuto`; `ler` desliga; `figuras`
 *    mantém o que o preset deu.
 *  - A11 `ler` / `ouvir` desligam as figuras (`pictogramas: 'nenhuma'`); `figuras` liga todas (D19).
 *  - A12 `curto` / `completo` = `textoCurto` verdadeiro / falso.
 *  - A13 `com_pausas` = pausa do preset, ou `PAUSA_PADRAO` se o preset não deu; `tudo_bem` = sem pausa.
 *  - "Não sei", "Pular" e pergunta sem resposta não contam como preferência.
 * `faixa` explícita (ex.: do perfil já salvo) vale mais que A04.
 */
export function calcularPrefs(
  respostas: Respostas,
  opcoes: { faixa?: FaixaEtaria | null } = {},
): ResultadoPrefs {
  const faixa = faixaDoContexto({ respostas, faixa: opcoes.faixa ?? null });
  const condicoes = condicoesMarcadas(respostas);
  const base = presetCombinado(faixa, condicoes);
  const prefs: Prefs = { ...base.prefs };
  const explicitas: (keyof Prefs)[] = [];

  const como = escolha(respostas, ID_COMO_PREFERE);
  if (como === 'ler' || como === 'ouvir' || como === 'figuras') {
    prefs.modoLeitura = como;
    explicitas.push('modoLeitura');
    if (como === 'ouvir') prefs.ouvirAuto = true;
    if (como === 'ler') prefs.ouvirAuto = false;
    if (como !== 'figuras') explicitas.push('ouvirAuto');
    // D19: quem escolhe ler ou ouvir não vê mais figuras; quem escolhe figuras as vê em todo lugar.
    prefs.pictogramas = como === 'figuras' ? 'todas' : 'nenhuma';
    explicitas.push('pictogramas');
  }

  const texto = escolha(respostas, ID_TEXTO);
  if (texto === 'curto' || texto === 'completo') {
    prefs.textoCurto = texto === 'curto';
    explicitas.push('textoCurto');
  }

  const ritmo = escolha(respostas, ID_RITMO);
  if (ritmo === 'com_pausas') {
    prefs.pausaACada = base.prefs.pausaACada ?? PAUSA_PADRAO;
    explicitas.push('pausaACada');
  } else if (ritmo === 'tudo_bem') {
    prefs.pausaACada = null;
    explicitas.push('pausaACada');
  }

  return { prefs, apoios: base.apoios, presets: base.presets, condicoes, explicitas };
}

/**
 * Prefs de antes do preset (D19: A11–A13 vêm antes de A03, A04 e A09): só o padrão do motor e as
 * escolhas explícitas de A11, A12 e A13. Faixa e condições ainda não valem, mesmo que já haja
 * resposta delas (ex.: rascunho antigo) — o wizard só libera o preset depois de A09.
 */
export function calcularPrefsSemPreset(respostas: Respostas): ResultadoPrefs {
  const so: Respostas = {};
  for (const id of [ID_COMO_PREFERE, ID_TEXTO, ID_RITMO]) {
    const r = respostas[id];
    if (r) so[id] = r;
  }
  return calcularPrefs(so);
}
