import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { cancelarFala, falar } from '../../lib/fala';
import { useVozPtBr } from '../../ui/useVozPtBr';
import { FiguraFrase } from './FiguraFrase';
import { TEXTOS_COMUNICAR } from './textos-comunicar';

export interface FraseTelaCheiaProps {
  texto: string;
  /** Pictograma da frase (só no modo figuras, só nas frases prontas). */
  pictograma?: string;
  /** Fecha a tela cheia; quem abriu devolve o foco ao cartão. */
  aoFechar: () => void;
}

const FOCAVEIS = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * A frase em tela cheia, para mostrar a quem está perto, lida em voz alta ao abrir. Diálogo modal:
 * o foco vai para ele, o Tab dá a volta só aqui dentro, Esc fecha. Sem voz pt-BR, só mostra (o botão
 * "Ouvir de novo" some, como o "Ouvir" do resto do app).
 */
export function FraseTelaCheia({ texto, pictograma, aoFechar }: FraseTelaCheiaProps) {
  const fraseId = useId();
  const caixa = useRef<HTMLDivElement>(null);
  const temVoz = useVozPtBr();

  // Ao abrir: foco na caixa (o leitor de tela lê a frase), o fundo não rola e a frase é lida.
  // Ao fechar: a fala para. `falar` sem voz pt-BR devolve false e não faz nada.
  useEffect(() => {
    caixa.current?.focus();
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    falar(texto);
    return () => {
      document.body.style.overflow = anterior;
      cancelarFala();
    };
  }, [texto]);

  useEffect(() => {
    function aoTeclar(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        aoFechar();
        return;
      }
      if (e.key !== 'Tab' || !caixa.current) return;
      const focaveis = Array.from(caixa.current.querySelectorAll<HTMLElement>(FOCAVEIS));
      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      if (!primeiro || !ultimo) return;
      const ativo = document.activeElement;
      if (e.shiftKey && (ativo === primeiro || ativo === caixa.current)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && ativo === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    }
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [aoFechar]);

  return createPortal(
    <div
      className="comunicar-tela-cheia"
      role="dialog"
      aria-modal="true"
      aria-labelledby={fraseId}
      tabIndex={-1}
      ref={caixa}
    >
      <div className="comunicar-tela-cheia-frase">
        {pictograma && <FiguraFrase className="comunicar-tela-cheia-figura" src={pictograma} />}
        <p id={fraseId} className="comunicar-tela-cheia-texto">
          {texto}
        </p>
      </div>
      <div className="comunicar-tela-cheia-botoes">
        {temVoz && (
          <button type="button" className="botao botao-secundario" onClick={() => falar(texto)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
              <path d="M3 9v6h4l5 4V5L7 9H3z" />
              <path
                d="M15 8.5a5 5 0 0 1 0 7M17.5 6a8.5 8.5 0 0 1 0 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            {TEXTOS_COMUNICAR.falarDeNovo}
          </button>
        )}
        <button type="button" className="botao botao-principal" onClick={aoFechar}>
          {TEXTOS_COMUNICAR.fechar}
        </button>
      </div>
    </div>,
    document.body,
  );
}
