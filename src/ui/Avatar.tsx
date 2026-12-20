import type { CSSProperties } from 'react';
import {
  COR_DO_AVATAR,
  COR_DO_CORDAO,
  caminhoFigura,
  iniciaisDoNome,
  rotuloDoAvatar,
  type AvatarPerfil,
  type CordaoAvatar,
} from '../lib/avatar';
import './ui.css';

export interface AvatarProps {
  avatar: AvatarPerfil;
  nome?: string | null;
  /** Lado em pixels (o círculo é quadrado). Cabeçalho do perfil: 96; listas: 48 a 64. */
  tamanho?: number;
  /**
   * `true` quando o nome da pessoa está escrito logo ao lado (o título do perfil, a linha da
   * lista): o leitor de tela já ouviu o nome, então o círculo fica de fora e não repete.
   * Padrão `false`: o círculo vira uma imagem com o rótulo "Avatar de [nome]".
   */
  decorativo?: boolean;
}

/**
 * Avatar sem foto (D23): círculo da cor escolhida, com as iniciais do nome ou com um pictograma
 * (a figura escolhida, ou o de "pessoa" quando o nome não tem letra). Texto branco sobre todas as
 * cores (contraste de 5,3 a 13,6:1). Sem animação. Com `avatar.cordao`, desenha o cordão (D35); a
 * legenda escrita fica com quem mostra o avatar grande (o cabeçalho do perfil).
 */
export function Avatar({ avatar, nome = null, tamanho = 96, decorativo = false }: AvatarProps) {
  const iniciais = avatar.tipo === 'iniciais' ? iniciaisDoNome(nome) : '';
  const pictograma =
    avatar.tipo === 'figura'
      ? caminhoFigura(avatar.figura)
      : iniciais === ''
        ? '/pictogramas/pessoa.png'
        : null;
  const estilo = {
    '--avatar': `${tamanho / 16}rem`,
    '--avatar-cor': COR_DO_AVATAR[avatar.cor],
  } as CSSProperties;
  const acessibilidade = decorativo
    ? ({ 'aria-hidden': true } as const)
    : ({ role: 'img', 'aria-label': rotuloDoAvatar(nome) } as const);

  return (
    <span
      className="avatar"
      data-tipo={avatar.tipo}
      data-cor={avatar.cor}
      data-cordao={avatar.cordao}
      style={estilo}
      {...acessibilidade}
    >
      {pictograma ? <img className="avatar-figura" src={pictograma} alt="" /> : iniciais}
      {avatar.cordao && <Cordao cordao={avatar.cordao} />}
    </span>
  );
}

// Desenho do cordão (D35), em unidades de um quadro de 100 de largura: o círculo do avatar ocupa de
// 0 a 100; o quadro desce até 128 para caber o mosquetão pendurado embaixo.
const CENTRO = 50;
const RAIO_ALCA = 47; // a faixa fica sobre a borda do círculo (por dentro até 42,5; por fora até 51,5)
const ponto = (graus: number) => {
  const r = (graus * Math.PI) / 180;
  const x = CENTRO + RAIO_ALCA * Math.cos(r);
  const y = CENTRO + RAIO_ALCA * Math.sin(r);
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
};
const INICIO = ponto(200); // atrás do "pescoço", à esquerda
const FIM = ponto(-20); // e à direita
// Arco grande (220°) que passa por baixo do círculo: o colar.
const ALCA = `M${INICIO.x} ${INICIO.y} A${RAIO_ALCA} ${RAIO_ALCA} 0 1 0 ${FIM.x} ${FIM.y}`;
// Ponta que desce do meio do colar até o mosquetão.
const PONTA = `M${CENTRO} ${CENTRO + RAIO_ALCA} V107`;
const FLORES = [180, 145, 112, 68, 35, 0].map(ponto);

/**
 * Cordão no pescoço do avatar: a alça contorna o círculo por baixo, como um colar, e a ponta com o
 * mosquetão fica pendurada. Faixa da cor do cordão sobre um contorno (preto no tema normal, branco
 * no contraste alto: `--cor-preto`), então ela se destaca de qualquer fundo. O girassol é a faixa
 * verde com flores amarelas. Decorativo: o significado vai escrito na legenda, nunca só na cor.
 */
function Cordao({ cordao }: { cordao: CordaoAvatar }) {
  const cor = COR_DO_CORDAO[cordao];
  return (
    <svg
      className="avatar-cordao"
      data-cordao={cordao}
      viewBox="0 0 100 128"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" strokeLinecap="round">
        <path className="avatar-cordao-contorno" d={ALCA} strokeWidth={9} />
        <path className="avatar-cordao-contorno" d={PONTA} strokeWidth={9} />
        <path d={ALCA} stroke={cor} strokeWidth={6} />
        <path d={PONTA} stroke={cor} strokeWidth={6} />
      </g>
      {cordao === 'girassol' &&
        FLORES.map(({ x, y }) => (
          <g key={`${x}-${y}`} data-flor="">
            <circle cx={x} cy={y} r={3.2} fill="#ffcc1a" />
            <circle cx={x} cy={y} r={1.3} fill="#5a3500" />
          </g>
        ))}
      {/* Mosquetão: argola alongada com a trava de um lado. */}
      <rect
        className="avatar-cordao-contorno"
        x={44.5}
        y={104}
        width={11}
        height={19}
        rx={5.5}
        fill="none"
        strokeWidth={5.5}
      />
      <rect
        x={44.5}
        y={104}
        width={11}
        height={19}
        rx={5.5}
        fill="none"
        stroke="#c9ced6"
        strokeWidth={3}
      />
      <path className="avatar-cordao-contorno" d="M55.5 109 V118" strokeWidth={1.4} />
    </svg>
  );
}
