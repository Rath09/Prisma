import { useEffect, useMemo, type ReactNode } from 'react';
import { ADAPTACAO_INICIAL, aplicarAdaptacao, type EstadoAdaptacao } from '../engine/adaptacao';
import type { Respostas } from '../engine/tipos';
import { ContextoPreferencias, atributosDeModo, prefsDaApresentacao } from './preferencias';

export interface PreferenciasApresentacaoProps {
  respostas: Respostas;
  /** true quando a pessoa já passou por A09 (o preset entra a partir daí). */
  presetLiberado: boolean;
  /** O que a camada 3 decidiu durante o uso (ex.: leitura automática aceita); vale por cima. */
  adaptacao?: EstadoAdaptacao;
  children: ReactNode;
}

/**
 * Calcula as preferências a partir das respostas e liga os modos na raiz (`<html>`) na hora:
 * marcar "Ouvir" em A11 já muda a tela, antes de apertar Continuar. Ao sair, a raiz volta ao padrão.
 */
export function PreferenciasApresentacao({
  respostas,
  presetLiberado,
  adaptacao = ADAPTACAO_INICIAL,
  children,
}: PreferenciasApresentacaoProps) {
  const resultado = useMemo(() => {
    const base = prefsDaApresentacao(respostas, presetLiberado);
    return { ...base, prefs: aplicarAdaptacao(base.prefs, adaptacao) };
  }, [respostas, presetLiberado, adaptacao]);

  useEffect(() => {
    const raiz = document.documentElement;
    const atributos = atributosDeModo(resultado.prefs);
    for (const [nome, valor] of Object.entries(atributos)) {
      if (valor === null) raiz.removeAttribute(nome);
      else raiz.setAttribute(nome, valor);
    }
    return () => {
      for (const nome of Object.keys(atributos)) raiz.removeAttribute(nome);
    };
  }, [resultado.prefs]);

  return (
    <ContextoPreferencias.Provider value={resultado}>{children}</ContextoPreferencias.Provider>
  );
}
