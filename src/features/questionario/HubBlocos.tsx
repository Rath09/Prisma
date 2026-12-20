import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { BLOCO_MAIS_SOBRE_MIM, blocosDoQuestionario, type InfoBloco } from '../../engine/blocos';
import { ID_NOME } from '../../engine/perfil';
import type { Questionario, Respostas } from '../../engine/tipos';
import { tituloDaPagina, useTituloDaPagina } from '../../app/useTituloDaPagina';
import { Mascote } from '../../ui';
import { origemDe } from './tela';
import { TEXTOS_BLOCOS, nomeMaisSobreMim, resumoDoBloco, tituloDoHub } from './textos-blocos';
import './questionario.css';
import './blocos.css';

export interface HubBlocosProps {
  questionario: Questionario;
  respostas: Respostas;
  perfilId: string;
  /** "Responder agora" (ou "Continuar", "Rever") num bloco. */
  aoAbrir: (blocoId: string) => void;
}

/**
 * "Seu perfil já está pronto" (D28): depois do essencial o perfil já existe; aqui a pessoa escolhe,
 * sem pressa, se quer contar mais. "Depois" é só não abrir o bloco: nada se perde.
 */
export function HubBlocos({ questionario: q, respostas, perfilId, aoAbrir }: HubBlocosProps) {
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titulo.current?.focus();
  }, []);
  useTituloDaPagina(tituloDaPagina(TEXTOS_BLOCOS.abaHub));

  const origem = origemDe(respostas);
  const nome = respostas[ID_NOME]?.texto_outro?.trim() || null;
  const { opcionais } = blocosDoQuestionario(q, respostas);

  function nomeDe(b: InfoBloco): string {
    return b.id === BLOCO_MAIS_SOBRE_MIM ? nomeMaisSobreMim(origem, nome) : (b.tituloSecao ?? b.id);
  }

  return (
    <div className="pergunta hub">
      <div className="mascote-linha">
        <Mascote pose="comemorando" tamanho={120} />
        <div>
          <h1 className="pergunta-titulo" tabIndex={-1} ref={titulo}>
            {tituloDoHub(origem, nome)}
          </h1>
          <p className="pergunta-apoio">{TEXTOS_BLOCOS.hubApoio}</p>
        </div>
      </div>

      <div className="hub-principal">
        <Link className="botao botao-principal" to={`/perfil/${perfilId}`}>
          {TEXTOS_BLOCOS.verMeuPerfil}
        </Link>
      </div>

      <section aria-labelledby="hub-lista-titulo">
        <h2 className="hub-lista-titulo" id="hub-lista-titulo">
          {TEXTOS_BLOCOS.hubListaTitulo}
        </h2>
        <ul className="hub-lista">
          {opcionais.map((b) => {
            const nomeBloco = nomeDe(b);
            const rotuloBotao =
              b.estado === 'feito'
                ? TEXTOS_BLOCOS.reverBloco
                : b.estado === 'em_andamento'
                  ? TEXTOS_BLOCOS.continuarBloco
                  : TEXTOS_BLOCOS.responderAgora;
            return (
              <li className="hub-bloco" key={b.id} data-estado={b.estado}>
                <div className="hub-bloco-texto">
                  <h3 className="hub-bloco-nome">{nomeBloco}</h3>
                  <p className="hub-bloco-detalhe">{resumoDoBloco(b.total, b.minutos)}</p>
                  {b.estado === 'feito' && (
                    <p className="hub-bloco-feito">
                      <span aria-hidden="true">✓</span> {TEXTOS_BLOCOS.feito}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  className="botao botao-secundario"
                  aria-label={`${rotuloBotao}: ${nomeBloco}`}
                  onClick={() => aoAbrir(b.id)}
                >
                  {rotuloBotao}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="pergunta-acoes">
        <Link className="botao botao-secundario" to="/">
          {TEXTOS_BLOCOS.irParaInicio}
        </Link>
      </div>
    </div>
  );
}
