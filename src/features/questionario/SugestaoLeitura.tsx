import { useEffect, useRef, useState } from 'react';
import { TEXTOS_INTERFACE } from '../../app/textos-interface';

export interface SugestaoLeituraProps {
  /** A sugestão está na tela, esperando "Sim, pode ler" ou "Agora não". */
  oferecer: boolean;
  /** A pessoa aceitou e a leitura sozinha está ligada: fica o botão para parar. */
  leituraSozinha: boolean;
  aoAceitar: () => void;
  aoRecusar: () => void;
  aoParar: () => void;
  /** Depois de "Agora não" ou "Parar", o foco volta para a pergunta (os botões saem da tela). */
  aoFocarPergunta: () => void;
}

/**
 * Camada 3 (S20): oferece ler as perguntas sozinho, sem impor. Dois botões claros, o texto vai numa
 * região `role="status"` (anunciada sem roubar o foco) e nada se move: sem animação.
 * A região de status existe desde o começo da tela, vazia, para o leitor de tela anunciar o texto
 * quando ele aparece.
 */
export function SugestaoLeitura({
  oferecer,
  leituraSozinha,
  aoAceitar,
  aoRecusar,
  aoParar,
  aoFocarPergunta,
}: SugestaoLeituraProps) {
  const [aviso, setAviso] = useState<string | null>(null);
  const botaoParar = useRef<HTMLButtonElement>(null);
  const focarParar = useRef(false);

  // Depois de aceitar, o foco fica no mesmo lugar da tela: no botão que agora para a leitura.
  useEffect(() => {
    if (leituraSozinha && focarParar.current) {
      focarParar.current = false;
      botaoParar.current?.focus();
    }
  }, [leituraSozinha]);

  function aceitar() {
    focarParar.current = true;
    setAviso(TEXTOS_INTERFACE.leituraSozinhaLigada);
    aoAceitar();
  }

  function recusar() {
    setAviso(null);
    aoRecusar();
    aoFocarPergunta();
  }

  function parar() {
    setAviso(TEXTOS_INTERFACE.leituraSozinhaDesligada);
    aoParar();
    aoFocarPergunta();
  }

  const texto = oferecer ? TEXTOS_INTERFACE.sugestaoLeituraPergunta : aviso;
  const visivel = oferecer || leituraSozinha || aviso !== null;

  return (
    <div className={visivel ? 'sugestao-leitura sugestao-leitura-ativa' : 'sugestao-leitura'}>
      <p role="status" className="sugestao-leitura-texto">
        {texto}
      </p>
      {oferecer && (
        <div className="sugestao-leitura-acoes">
          <button type="button" className="botao botao-principal" onClick={aceitar}>
            {TEXTOS_INTERFACE.sugestaoLeituraSim}
          </button>
          <button type="button" className="botao botao-secundario" onClick={recusar}>
            {TEXTOS_INTERFACE.sugestaoLeituraNao}
          </button>
        </div>
      )}
      {!oferecer && leituraSozinha && (
        <button type="button" className="botao botao-secundario" ref={botaoParar} onClick={parar}>
          {TEXTOS_INTERFACE.pararDeLerSozinho}
        </button>
      )}
    </div>
  );
}
