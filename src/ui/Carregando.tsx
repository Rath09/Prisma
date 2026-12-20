import { TEXTOS_INTERFACE } from '../app/textos-interface';
import { Mascote } from './Mascote';
import './ui.css';

/**
 * Carregando de tela inteira: o esquilo relaxando no meio da tela e o texto de sempre. Sem animação.
 * Para ficar pelo menos 2 s na tela, a tela que o usa chama `useCarregando(estaCarregando)` e só
 * mostra este componente enquanto o hook devolver `true`.
 */
export function Carregando() {
  return (
    <div className="carregando">
      <Mascote pose="relaxando" tamanho={160} />
      <p className="carregando-texto" role="status">
        {TEXTOS_INTERFACE.carregando}
      </p>
    </div>
  );
}
