import type { ReactNode } from 'react';
import { Mascote, type PoseMascote } from './Mascote';
import './balao.css';

export interface BalaoProps {
  /** Pose do esquilo que "fala" (arquivo `public/marca/mascote-<pose>.webp`). */
  pose: PoseMascote;
  /** Lado do esquilo em pixels. Pergunta e guias: 76; herói do Início: 116. */
  tamanho?: number;
  /** Onde o rabinho do balão aponta: no alto do esquilo (padrão) ou na base dele. */
  alinhar?: 'topo' | 'base';
  /** Texto alternativo do esquilo. Padrão vazio: ele é enfeite e o balão já traz o texto. */
  altMascote?: string;
  /** Classe extra na linha (esquilo + balão). */
  className?: string;
  /** O que o esquilo diz: título, frase, botão "Ouvir"... */
  children: ReactNode;
}

/**
 * Balão de fala ao lado do esquilo (direção A da S42). Só a moldura: o conteúdo é de quem usa, e o
 * esquilo é enfeite (alt vazio), então o leitor de tela lê só o que está dentro do balão.
 */
export function Balao({
  pose,
  tamanho = 76,
  alinhar = 'topo',
  altMascote,
  className,
  children,
}: BalaoProps) {
  const classes = ['balao-linha', alinhar === 'base' ? 'balao-linha-base' : '', className ?? '']
    .filter(Boolean)
    .join(' ');
  return (
    <div className={classes}>
      <Mascote pose={pose} tamanho={tamanho} alt={altMascote} />
      <div className="balao">{children}</div>
    </div>
  );
}
