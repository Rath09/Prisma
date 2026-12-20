import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { TEXTOS_DEMONSTRACAO } from '../features/demonstracao/textos';

/** Id do lugar, logo abaixo do topo, onde ficam os avisos do app (S39): um chip por aviso, lado a lado. */
export const ID_AVISOS_APP = 'avisos-app';

/**
 * Chip de aviso: pílula pequena com ícone ⓘ e texto curto, em vez de uma caixa grande. O ícone é
 * enfeite (`aria-hidden`): quem diz tudo é o texto, que tem 16 px e contraste de 8,3:1 ou mais.
 */
export function ChipAviso({
  children,
  alerta = false,
}: {
  children: ReactNode;
  /** Aviso de algo que acabou de dar errado: o leitor de tela lê na hora (`role="alert"`). */
  alerta?: boolean;
}) {
  return (
    <p className="chip-aviso" role={alerta ? 'alert' : 'note'}>
      <svg
        className="chip-aviso-icone"
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="12" cy="12" r="9.5" />
        <path d="M12 11v5.5" />
        <path d="M12 7.6v.1" />
      </svg>
      <span>{children}</span>
    </p>
  );
}

/**
 * "Demonstração · dados fictícios". Dentro do app, vai para a faixa de avisos do topo (a mesma do
 * "Teste sem conta"), para os dois ficarem juntos numa linha. Fora do app (testes, páginas de
 * exemplo) não há faixa: o chip aparece onde foi posto.
 */
export function AvisoDemonstracao() {
  const chip = <ChipAviso>{TEXTOS_DEMONSTRACAO.faixaPerfil}</ChipAviso>;
  const faixa = typeof document === 'undefined' ? null : document.getElementById(ID_AVISOS_APP);
  return faixa ? createPortal(chip, faixa) : <div className="avisos avisos-solto">{chip}</div>;
}
