import { useMemo, type ReactNode } from 'react';
import type { SecaoPerfil } from '../../engine/perfil';
import { QUESTIONARIO } from '../questionario/dados';
import { BolhasAjuda } from './BolhasAjuda';
import { blocosDoCartao, type IdBlocoDoCartao } from './cabecalho';
import { TEXTOS_PERFIL } from './textos-perfil';
import './perfil.css';

const ICONES: Record<IdBlocoDoCartao, string> = {
  comunico: '/pictogramas/conversar.png',
  ajuda: '/pictogramas/ajuda.png',
  evite: '/pictogramas/proibido.png',
};

export interface CartaoApresentacaoProps {
  /** Seções que quem olha pode ver: o dono vê todas, o convidado só as liberadas (D32). */
  secoes: SecaoPerfil[];
  /** Nome da pessoa, para as respostas da família ("Como Theo se comunica..."). */
  nome: string | null;
  /**
   * Lugar do botão "Em caso de crise" (S51, D33). Fica no fim do cartão, só se vier preenchido;
   * a S49 não implementa o botão, só deixa o encaixe.
   */
  acaoCrise?: ReactNode;
}

/**
 * Cartão curto no topo do perfil (D32): quem recebe entende a pessoa em menos de 1 minuto. Três
 * blocos, nesta ordem, cada um só se tiver resposta: "Como me comunico", "O que me ajuda", "Evite".
 * Tudo vem das respostas já dadas, com o selo de origem (regra 3). Sem nenhum bloco (por exemplo,
 * o convidado sem a seção núcleo liberada), não desenha nada, a não ser que haja `acaoCrise`.
 */
export function CartaoApresentacao({ secoes, nome, acaoCrise }: CartaoApresentacaoProps) {
  const blocos = useMemo(() => blocosDoCartao(QUESTIONARIO, secoes, nome), [secoes, nome]);
  if (blocos.length === 0 && !acaoCrise) return null;

  return (
    <div className="cartao cartao-apresentacao" data-cartao="apresentacao">
      {blocos.map((bloco) => (
        <BolhasAjuda
          key={bloco.id}
          bloco={bloco.id}
          titulo={TEXTOS_PERFIL.cartaoBlocos[bloco.id]}
          icone={ICONES[bloco.id]}
          grupos={bloco.grupos}
        />
      ))}
      {acaoCrise && <div className="cartao-apresentacao-crise">{acaoCrise}</div>}
    </div>
  );
}
