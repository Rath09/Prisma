import { useId, useState } from 'react';
import './ui.css';

export interface OpcaoProps {
  /** 'radio' (única) ou 'checkbox' (múltipla). */
  tipo: 'radio' | 'checkbox';
  /** Rádios do mesmo grupo dividem o `nome`. */
  nome: string;
  valor: string;
  rotulo: string;
  marcada: boolean;
  /** Chamado com o valor e o novo estado (rádio só chama com true). */
  aoMudar: (valor: string, marcada: boolean) => void;
  /** Caminho do pictograma; se a imagem não carregar, só a figura some. */
  pictograma?: string;
}

/**
 * Rádio ou caixa nativos desenhados como cartão (docs/design/tela-pergunta.md). O `input` é de
 * verdade: setas, espaço e leitor de tela vêm do navegador. O pictograma é enfeite (alt vazio).
 */
export function Opcao({ tipo, nome, valor, rotulo, marcada, aoMudar, pictograma }: OpcaoProps) {
  const id = useId();
  // Guarda de qual caminho a imagem falhou: trocar de pergunta (outro caminho) tenta de novo.
  const [falhou, setFalhou] = useState<string | null>(null);
  const mostraFigura = pictograma !== undefined && pictograma !== '' && falhou !== pictograma;

  return (
    <div className="opcao">
      <input
        className="opcao-entrada"
        type={tipo}
        name={nome}
        id={id}
        value={valor}
        checked={marcada}
        onChange={(e) => aoMudar(valor, e.target.checked)}
      />
      <label
        className={mostraFigura ? 'opcao-cartao' : 'opcao-cartao opcao-cartao-sem-figura'}
        htmlFor={id}
      >
        <span className="opcao-marca" aria-hidden="true" />
        {mostraFigura && (
          <span className="opcao-figura" aria-hidden="true">
            <img src={pictograma} alt="" onError={() => setFalhou(pictograma)} />
          </span>
        )}
        <span className="opcao-texto">{rotulo}</span>
      </label>
    </div>
  );
}
