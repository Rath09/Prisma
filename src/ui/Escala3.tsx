import { GrupoOpcoes } from './GrupoOpcoes';
import type { OpcaoUi } from './tipos-ui';

export interface Escala3Props {
  legenda: string;
  /** Três opções, da menor para a maior (ex.: pouco, médio, muito). Outra quantidade também funciona. */
  opcoes: readonly OpcaoUi[];
  /** Valor marcado ou null. */
  valor: string | null;
  aoMudar: (valor: string) => void;
  descritoPor?: string;
}

/** Escala de três pontos: rádios em cartões lado a lado, figura em cima e texto embaixo. */
export function Escala3({ legenda, opcoes, valor, aoMudar, descritoPor }: Escala3Props) {
  return (
    <GrupoOpcoes
      escala
      tipo="unica"
      legenda={legenda}
      opcoes={opcoes}
      valores={valor === null ? [] : [valor]}
      aoMudar={(vs) => {
        const escolhido = vs[0];
        if (escolhido !== undefined) aoMudar(escolhido);
      }}
      descritoPor={descritoPor}
    />
  );
}
