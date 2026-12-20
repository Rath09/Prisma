import { TEXTOS_INTERFACE } from '../../app/textos-interface';
import './questionario.css';

/**
 * Aviso fixo da seção de crise (regra 7): "não use contenção física, ameaças ou castigo".
 * O mesmo bloco aparece no questionário (quem responde) e no perfil (quem lê, dono ou convidado).
 */
export function AvisoCrise() {
  return (
    <div className="aviso-crise" role="note">
      <span className="aviso-crise-icone" aria-hidden="true">
        !
      </span>
      <div>
        <p className="aviso-crise-principal">{TEXTOS_INTERFACE.avisoCrise}</p>
        <p>{TEXTOS_INTERFACE.avisoCriseApoio}</p>
      </div>
    </div>
  );
}
