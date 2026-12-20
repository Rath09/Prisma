import type { CSSProperties } from 'react';
import { COR_DO_CORDAO, type CordaoAvatar } from '../../lib/avatar';
import { legendaDoCordao } from './textos-cordao';

/** Faixa verde com bolinhas amarelas: a amostra do girassol. */
const AMOSTRA_GIRASSOL = `radial-gradient(circle, #ffcc1a 0 34%, transparent 38%) 0 50% / 0.42rem 100% repeat-x, ${COR_DO_CORDAO.girassol}`;

/**
 * Legenda escrita do cordão (D35): "Cordão azul: autismo". Vai perto do avatar onde ele aparece
 * grande. A amostra de cor é enfeite (aria-hidden); o texto carrega o significado.
 */
export function LegendaCordao({ cordao }: { cordao: CordaoAvatar }) {
  const estilo = {
    '--cordao-cor': cordao === 'girassol' ? AMOSTRA_GIRASSOL : COR_DO_CORDAO[cordao],
  } as CSSProperties;
  return (
    <p className="cordao-legenda" data-cordao={cordao}>
      <span className="cordao-legenda-amostra" style={estilo} aria-hidden="true" />
      {legendaDoCordao(cordao)}
    </p>
  );
}
