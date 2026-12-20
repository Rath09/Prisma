import './ui.css';

/** As poses do esquilo em `public/marca/` (geradas por `scripts/recortar-mascote.py`). */
export type PoseMascote =
  'bracos-cruzados' | 'notebook' | 'joinha' | 'pensativo' | 'comemorando' | 'relaxando';

export interface MascoteProps {
  pose: PoseMascote;
  /** Lado em pixels (a imagem é quadrada). Telas: 76 a 140; "carregando": 160. */
  tamanho?: number;
  /**
   * Texto alternativo. Padrão vazio: o esquilo é enfeite ao lado de um texto que já diz tudo.
   * Só preencha quando a imagem sozinha leva um significado que o texto em volta não leva.
   */
  alt?: string;
}

/** O esquilo da equipe, em círculo. Sem animação. */
export function Mascote({ pose, tamanho = 120, alt = '' }: MascoteProps) {
  return (
    <img
      className="mascote"
      src={`/marca/mascote-${pose}.webp`}
      alt={alt}
      width={tamanho}
      height={tamanho}
    />
  );
}
