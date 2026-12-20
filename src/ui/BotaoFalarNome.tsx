import { useEffect, useRef, useState } from 'react';
import { TEXTOS_INTERFACE } from '../app/textos-interface';
import { ouvirUmaVez, reconhecimentoSuportado } from '../lib/reconhecimento';
import './ui.css';

export interface BotaoFalarNomeProps {
  /** Recebe o que foi dito; a tela põe no campo e a pessoa pode corrigir. */
  aoTexto: (texto: string) => void;
  /** Liga o botão ao texto de apoio (aria-describedby fica no botão). */
  idApoio: string;
}

type Estado = 'parado' | 'ouvindo' | 'erro';

function IconeMicrofone() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
      <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3z" />
      <path
        d="M6 11a6 6 0 0 0 12 0M12 17v4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * "Falar o nome": usa o reconhecimento de fala do navegador, em pt-BR, um resultado só.
 * Some se o navegador não tem reconhecimento. O estado "ouvindo" é anunciado (aria-live).
 */
export function BotaoFalarNome({ aoTexto, idApoio }: BotaoFalarNomeProps) {
  const [suportado] = useState(reconhecimentoSuportado);
  const [estado, setEstado] = useState<Estado>('parado');
  const parar = useRef<(() => void) | null>(null);

  // Saiu da tela: para de ouvir.
  useEffect(() => () => parar.current?.(), []);

  if (!suportado) return null;

  function alternar() {
    if (estado === 'ouvindo') {
      parar.current?.();
      return;
    }
    setEstado('ouvindo');
    parar.current = ouvirUmaVez({
      aoTexto,
      aoTerminar: (erro) => {
        parar.current = null;
        setEstado(erro && erro !== 'aborted' && erro !== 'no-speech' ? 'erro' : 'parado');
      },
    });
    if (!parar.current) setEstado('erro');
  }

  return (
    <div className="falar-nome">
      <button
        type="button"
        className="botao botao-secundario falar-nome-botao"
        aria-describedby={idApoio}
        aria-label={
          estado === 'ouvindo' ? TEXTOS_INTERFACE.falarNomeParar : TEXTOS_INTERFACE.falarNomeRotulo
        }
        onClick={alternar}
      >
        <IconeMicrofone />
        {estado === 'ouvindo' ? TEXTOS_INTERFACE.falarNomeParar : TEXTOS_INTERFACE.falarNome}
      </button>
      <p className="falar-nome-apoio" id={idApoio}>
        {TEXTOS_INTERFACE.falarNomeApoio}
      </p>
      <p className="falar-nome-estado" role="status">
        {estado === 'ouvindo' && TEXTOS_INTERFACE.falarNomeOuvindo}
        {estado === 'erro' && TEXTOS_INTERFACE.falarNomeErro}
      </p>
    </div>
  );
}
