import type { ReactNode, Ref } from 'react';
import { Avatar } from '../../ui';
import type { AvatarPerfil } from '../../lib/avatar';
import { LegendaCordao } from '../avatar/LegendaCordao';
import type { SouAssim } from './cabecalho';
import { TEXTOS_PERFIL } from './textos-perfil';
import './perfil.css';

export interface CabecalhoPerfilProps {
  nome: string | null;
  /** Título quando o perfil ainda não tem nome. */
  tituloSemNome: string;
  avatar: AvatarPerfil;
  /** Linha sob o nome (idade e quem montou no perfil do dono; "Última revisão" no convidado). Sem diagnóstico (regra 4). */
  contexto?: ReactNode;
  /** Frase "Sou assim:" que a pessoa escreveu. Sem ela, o bloco não aparece. */
  souAssim?: SouAssim | null;
  /** Para a tela mandar o foco ao título (ex.: depois de "Tentar de novo"). */
  tituloRef?: Ref<HTMLHeadingElement>;
  /** O que fica no fim do cabeçalho, sob o avatar e o nome: chip de revisão, links, "Liberado para". */
  children?: ReactNode;
}

/**
 * Cabeçalho compacto (S44b, proposta A da S42): bloco pêssego com o avatar ao lado do nome e do
 * contexto, e o que a tela quiser embaixo. O "Sou assim:" é um cartão próprio logo abaixo. Usado no
 * perfil do dono e na tela do convidado, para os dois terem a mesma cara.
 *
 * O <h1> é o nome. Na tela aparece só "Theo"; o leitor de tela ouve "Perfil de Theo" (a parte
 * "Perfil de " é só para ele), que também é o título que o app já usava. O avatar é decorativo
 * porque o nome está logo ao lado.
 */
export function CabecalhoPerfil({
  nome,
  tituloSemNome,
  avatar,
  contexto,
  souAssim,
  tituloRef,
  children,
}: CabecalhoPerfilProps) {
  return (
    <div className="apresentacao">
      <div className="apresentacao-cabeca">
        <Avatar avatar={avatar} nome={nome} tamanho={84} decorativo />
        <div className="apresentacao-identidade">
          <h1 className="apresentacao-nome" ref={tituloRef} tabIndex={-1}>
            {nome ? (
              <>
                <span className="so-leitor">{TEXTOS_PERFIL.perfilDe}</span> {nome}
              </>
            ) : (
              tituloSemNome
            )}
          </h1>
          {contexto && <p className="apresentacao-contexto">{contexto}</p>}
          {/* D35: o cordão que a pessoa escolheu vem com a legenda escrita ao lado (regra 4: escolher conta como marcar). */}
          {avatar.cordao && <LegendaCordao cordao={avatar.cordao} />}
        </div>
        {children && <div className="apresentacao-extra">{children}</div>}
      </div>
      {souAssim && (
        // role="group" com a origem ("Resposta de [nome]"), como cada grupo de resposta da seção: o
        // leitor de tela sabe de quem é a frase mesmo quando a pessoa sozinha não tem selo visível.
        <div className="sou-assim" role="group" aria-label={souAssim.nomeGrupo}>
          <p className="sou-assim-rotulo">{TEXTOS_PERFIL.souAssim}</p>
          <p className="sou-assim-texto">
            <q>{souAssim.texto}</q>
          </p>
          {souAssim.selo && <p className="selo-perfil">{souAssim.selo}</p>}
        </div>
      )}
    </div>
  );
}
