import { TEXTOS_INTERFACE } from '../app/textos-interface';
import './ui.css';

export interface BotoesNavegacaoProps {
  /** false = sem tela anterior: o botão some e o lugar fica vazio (os outros não andam). */
  podeVoltar: boolean;
  /** false = a pergunta não permite "Não sei" (permite_nao_sei). */
  podeNaoSei: boolean;
  /** false = a pergunta não permite "Pular" (permite_pular) ou é tela de pausa. */
  podePular: boolean;
  aoVoltar: () => void;
  aoNaoSei: () => void;
  aoPular: () => void;
  aoContinuar: () => void;
  /** Continuar sem resposta: fica focável (aria-disabled) e, ao apertar, chama `aoContinuarSemResposta`. */
  continuarSemResposta?: boolean;
  aoContinuarSemResposta?: () => void;
  /** Rótulo do botão principal; padrão "Continuar". */
  rotuloContinuar?: string;
  /**
   * Qual dos dois já foi escolhido nesta pergunta ("Não sei" ou "Pular"), para marcar o botão ao
   * voltar à tela. Ausente = não marca nada e não põe `aria-pressed`; `null` = nenhum escolhido.
   */
  escolhido?: 'naoSei' | 'pular' | null;
}

/** Área fixa de navegação: Voltar, Não sei, Pular, Continuar, sempre nessa ordem e nos mesmos lugares. */
export function BotoesNavegacao({
  podeVoltar,
  podeNaoSei,
  podePular,
  aoVoltar,
  aoNaoSei,
  aoPular,
  aoContinuar,
  continuarSemResposta = false,
  aoContinuarSemResposta,
  rotuloContinuar,
  escolhido,
}: BotoesNavegacaoProps) {
  // `aria-pressed` só existe quando o app informa `escolhido` (mesmo que seja null).
  const pressionado = (qual: 'naoSei' | 'pular') =>
    escolhido === undefined ? undefined : escolhido === qual;
  const marca = (qual: 'naoSei' | 'pular') =>
    escolhido === qual && (
      <>
        <span aria-hidden="true">✓</span>{' '}
      </>
    );
  return (
    <div className="pergunta-acoes" role="group" aria-label={TEXTOS_INTERFACE.grupoAcoes}>
      {podeVoltar && (
        <button type="button" className="botao botao-secundario acao-voltar" onClick={aoVoltar}>
          <span aria-hidden="true">←</span> {TEXTOS_INTERFACE.voltar}
        </button>
      )}
      {podeNaoSei && (
        <button
          type="button"
          className="botao botao-secundario acao-nao-sei"
          aria-pressed={pressionado('naoSei')}
          onClick={aoNaoSei}
        >
          {marca('naoSei')}
          {TEXTOS_INTERFACE.naoSei}
        </button>
      )}
      {podePular && (
        <button
          type="button"
          className="botao botao-secundario acao-pular"
          aria-pressed={pressionado('pular')}
          onClick={aoPular}
        >
          {marca('pular')}
          {TEXTOS_INTERFACE.pular}
        </button>
      )}
      <button
        type="button"
        className="botao botao-principal"
        aria-disabled={continuarSemResposta ? 'true' : undefined}
        onClick={continuarSemResposta ? aoContinuarSemResposta : aoContinuar}
      >
        {rotuloContinuar ?? TEXTOS_INTERFACE.continuar}
      </button>
    </div>
  );
}
