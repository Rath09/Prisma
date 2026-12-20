import { useEffect, useId, useRef } from 'react';
import { TEXTOS_CONFIRMAR_SAIDA } from './textos-saida';
import './confirmar-saida.css';

export interface ConfirmarSaidaProps {
  aoSair: () => void;
  aoContinuar: () => void;
}

/**
 * Janela de confirmação simples: foco em "Continuar aqui" (a escolha segura), Tab preso nos dois
 * botões, Esc fecha. O foco volta a quem abriu (a tela que chama cuida disso).
 */
export function ConfirmarSaida({ aoSair, aoContinuar }: ConfirmarSaidaProps) {
  const ids = useId();
  const continuar = useRef<HTMLButtonElement>(null);
  const sair = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    continuar.current?.focus();
  }, []);

  // Teclado: Esc desiste e o Tab dá a volta nos dois botões (a página de trás fica inalcançável).
  useEffect(() => {
    function aoTeclar(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        aoContinuar();
        return;
      }
      if (e.key !== 'Tab') return;
      const primeiro = sair.current;
      const ultimo = continuar.current;
      if (!primeiro || !ultimo) return;
      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    }
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [aoContinuar]);

  return (
    <div className="confirmar-fundo">
      <div
        className="confirmar-caixa"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${ids}-titulo`}
        aria-describedby={`${ids}-apoio`}
      >
        <h2 className="confirmar-titulo" id={`${ids}-titulo`}>
          {TEXTOS_CONFIRMAR_SAIDA.titulo}
        </h2>
        <p className="confirmar-apoio" id={`${ids}-apoio`}>
          {TEXTOS_CONFIRMAR_SAIDA.apoio}
        </p>
        <div className="confirmar-acoes">
          <button type="button" className="botao botao-secundario" ref={sair} onClick={aoSair}>
            {TEXTOS_CONFIRMAR_SAIDA.sair}
          </button>
          <button
            type="button"
            className="botao botao-principal"
            ref={continuar}
            onClick={aoContinuar}
          >
            {TEXTOS_CONFIRMAR_SAIDA.continuar}
          </button>
        </div>
      </div>
    </div>
  );
}
