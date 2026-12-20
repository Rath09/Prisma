import { createContext, useContext } from 'react';
import {
  APOIOS_PADRAO,
  PREFS_PADRAO,
  calcularPrefs,
  calcularPrefsSemPreset,
  type ResultadoPrefs,
} from '../engine/presets';
import type { Prefs, Respostas } from '../engine/tipos';

// Preferências de apresentação (camadas 1 e 2) e os atributos de modo que a S05 lê na raiz.
// O cálculo é do motor (presets.ts); aqui só a cola com o React.

/** Resultado sem preset nenhum (antes da pessoa passar por A09). */
export const SEM_PRESET: ResultadoPrefs = {
  prefs: PREFS_PADRAO,
  apoios: APOIOS_PADRAO,
  presets: ['padrao'],
  condicoes: [],
  explicitas: [],
};

/**
 * Preferências em uso. Antes do fim de A09 (`presetLiberado` falso) vale o padrão: o preset da
 * faixa e das condições só entra depois que a pessoa passou por A09. Escolhas de A11–A13 sempre
 * vencem, também antes de A09 (D19: A11 vem logo no começo e "Ler" ou "Ouvir" tira as figuras na hora).
 */
export function prefsDaApresentacao(respostas: Respostas, presetLiberado: boolean): ResultadoPrefs {
  return presetLiberado ? calcularPrefs(respostas) : calcularPrefsSemPreset(respostas);
}

/** Atributos que src/styles.css entende (docs/design/tela-pergunta.md, "Modos"). */
export function atributosDeModo(
  prefs: Prefs,
): Record<'data-fonte' | 'data-figuras' | 'data-leitura', string | null> {
  return {
    'data-fonte': prefs.fonte === 'grande' ? 'grande' : null,
    'data-figuras': prefs.pictogramas,
    'data-leitura': prefs.modoLeitura,
  };
}

export const ContextoPreferencias = createContext<ResultadoPrefs>(SEM_PRESET);

/** Preferências da tela atual (padrão fora de um `PreferenciasApresentacao`). */
export function usePreferencias(): ResultadoPrefs {
  return useContext(ContextoPreferencias);
}
