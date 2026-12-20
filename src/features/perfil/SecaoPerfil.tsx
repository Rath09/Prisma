import { useId, type ReactNode } from 'react';
import type { SecaoPerfil as SecaoMontada } from '../../engine/perfil';
import { BotaoOuvir } from '../../ui';
import { AvisoCrise } from '../questionario/AvisoCrise';
import { SECAO_CRISE } from '../questionario/tela';
import { formatarData, textoParaOuvir } from './formatar';
import { agruparSecao } from './grupos-secao';
import { IconeSecao } from './IconeSecao';
import { TEXTOS_PERFIL, nomeOuvirSecao, textoRevisadoEm } from './textos-perfil';
import './perfil.css';
import './secao.css';

export interface SecaoPerfilProps {
  /** Seção já montada pelo motor (`montarPerfil`): a tela não busca nem calcula nada. */
  secao: SecaoMontada;
  /** Data de revisão (ISO 8601). Sem ela, a linha de revisão não aparece. */
  revisadoEm?: string | null;
  /** Aviso curto sob o título (ex.: por que a seção da condição está aqui). */
  nota?: string;
  /** Esconde o botão "Ouvir esta seção" (ex.: prévia lado a lado). Padrão: aparece. */
  semOuvir?: boolean;
  /** Conteúdo extra no fim da seção (ex.: "Dica que funcionou", S21b). */
  children?: ReactNode;
}

/**
 * Uma seção do perfil: título, data de revisão, o selo de quem respondeu (uma vez, sob o título; a
 * pessoa sozinha não tem selo) e, para cada item, as respostas em bolinhas. Respostas de outra
 * origem (ex.: "A família diz") ficam em
 * grupo próprio, com o selo delas, ao lado ou abaixo; nunca fundidas nem apagando as da pessoa
 * (regra 3, D26).
 * Reaproveitada na tela do dono (S11), na prévia "Ver como" (S12) e na tela do convidado (S13).
 * O estilo só usa variáveis de src/styles.css, então os modos de apresentação valem sozinhos.
 */
export function SecaoPerfil({
  secao,
  revisadoEm,
  nota,
  semOuvir = false,
  children,
}: SecaoPerfilProps) {
  const tituloId = useId();
  const data = revisadoEm ? formatarData(revisadoEm) : '';
  const agrupada = agruparSecao(secao);

  return (
    <section className="secao-perfil" aria-labelledby={tituloId} data-secao={secao.id}>
      <header className="secao-perfil-topo">
        <h2 id={tituloId} className="secao-perfil-titulo">
          <IconeSecao id={secao.id} />
          <span>{secao.titulo}</span>
        </h2>
        {data && (
          <p className="secao-perfil-revisao">
            <time dateTime={revisadoEm ?? undefined}>{textoRevisadoEm(data)}</time>
          </p>
        )}
        {nota && <p className="secao-perfil-nota">{nota}</p>}
        {!semOuvir && (
          <BotaoOuvir
            texto={textoParaOuvir(secao)}
            rotulo={TEXTOS_PERFIL.ouvirSecao}
            nomeAcessivel={nomeOuvirSecao(secao.titulo)}
          />
        )}
      </header>

      {agrupada.seloBase?.selo && (
        <p className="selo-perfil secao-perfil-selo" data-origem={agrupada.seloBase.origem}>
          {agrupada.seloBase.selo}
        </p>
      )}

      {secao.id === SECAO_CRISE && <AvisoCrise />}

      <ul className="itens-perfil">
        {agrupada.itens.map((item) => (
          <li key={item.pergunta_id} className="item-perfil" data-pergunta={item.pergunta_id}>
            <h3 className="item-perfil-titulo">{item.titulo}</h3>
            <div className="grupos-resposta">
              {item.grupos.map((g) => (
                // role="group" com o nome de quem respondeu ("Resposta de [nome]" ou o selo da
                // família): o leitor de tela sabe de quem é cada resposta, mesmo sem selo visível.
                <div
                  key={g.chave}
                  className="grupo-resposta"
                  role="group"
                  aria-label={g.nomeGrupo}
                  data-origem={g.origem}
                >
                  {g.mostrarSelo && <p className="selo-perfil">{g.selo}</p>}
                  {g.bolinhas.length > 0 && (
                    <ul className="bolhas bolhas-secao">
                      {g.bolinhas.map((texto, j) => (
                        <li key={j} className="bolha">
                          <span className="bolha-rotulo">{texto}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {g.paragrafo && <p className="texto-livre-perfil">{g.paragrafo}</p>}
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>

      {children}
    </section>
  );
}
