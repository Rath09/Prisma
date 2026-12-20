import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './acao-no-topo.css';

/** Id do lugar, na barra do topo (entre a marca e as ações da conta), onde uma tela põe a ação dela (S44b). */
export const ID_TOPO_ACAO_PAGINA = 'topo-acao-pagina';

/**
 * Põe uma ação da tela (hoje, "Ver como" no perfil do dono) na barra do topo. O Layout reserva o
 * lugar; sem ele (teste, página de exemplo) a ação fica solta no começo da tela, que é onde o
 * teclado a encontraria de qualquer jeito.
 */
export function AcaoNoTopo({ children }: { children: ReactNode }) {
  const lugar =
    typeof document === 'undefined' ? null : document.getElementById(ID_TOPO_ACAO_PAGINA);
  return lugar ? (
    createPortal(children, lugar)
  ) : (
    <div className="acao-no-topo-solta">{children}</div>
  );
}
