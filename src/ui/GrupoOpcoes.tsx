import { useId } from 'react';
import { Opcao } from './Opcao';
import { alternarSelecao } from './selecao';
import type { OpcaoUi } from './tipos-ui';
import './ui.css';
import './opcoes-grade.css';

export interface GrupoOpcoesProps {
  /** Texto da pergunta, lido pelo leitor de tela como legenda do grupo (fica invisível). */
  legenda: string;
  opcoes: readonly OpcaoUi[];
  /** 'unica' = rádios; 'multipla' = caixas, com suporte a opção exclusiva. */
  tipo: 'unica' | 'multipla';
  /** Valores marcados (unica: no máximo um). */
  valores: readonly string[];
  aoMudar: (valores: string[]) => void;
  /** Três cartões lado a lado (Escala3). */
  escala?: boolean;
  /**
   * Grade de 2 colunas, figura em cima e texto embaixo. Só para quem mostra pictogramas (modo
   * figuras): sem figura o grupo continua em lista. Quem decide é o app, que conhece as preferências.
   */
  grade?: boolean;
  /** id do texto de apoio ou do aviso que explica o grupo. */
  descritoPor?: string;
}

/** Grupo de opções: `fieldset` + `legend`, com a regra de exclusiva da múltipla escolha. */
export function GrupoOpcoes({
  legenda,
  opcoes,
  tipo,
  valores,
  aoMudar,
  escala = false,
  grade = false,
  descritoPor,
}: GrupoOpcoesProps) {
  const nome = useId();

  function mudou(valor: string, marcada: boolean) {
    if (tipo === 'unica') {
      if (marcada) aoMudar([valor]);
      return;
    }
    aoMudar(alternarSelecao(opcoes, valores, valor, marcada));
  }

  return (
    <fieldset
      className={escala ? 'opcoes opcoes-escala' : grade ? 'opcoes opcoes-grade' : 'opcoes'}
      aria-describedby={descritoPor}
    >
      <legend className="so-leitor">{legenda}</legend>
      {opcoes.map((o) => (
        <Opcao
          key={o.valor}
          tipo={tipo === 'unica' ? 'radio' : 'checkbox'}
          nome={nome}
          valor={o.valor}
          rotulo={o.rotulo}
          pictograma={o.pictograma}
          marcada={valores.includes(o.valor)}
          aoMudar={mudou}
        />
      ))}
    </fieldset>
  );
}
