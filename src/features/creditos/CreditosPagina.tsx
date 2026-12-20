import { useState } from 'react';
import { Link } from 'react-router';
import { tituloDaPagina, useTituloDaPagina } from '../../app/useTituloDaPagina';
import { TEXTOS_CREDITOS as T, URL_ARASAAC, URL_LICENCA } from './textos-creditos';
import './creditos.css';

/**
 * /creditos: licença das figuras ARASAAC (CC BY-NC-SA) e política de privacidade simples.
 * Pública (sem login) e já com os rodapés de ajuda, porque fica dentro do Layout.
 */
export function CreditosPagina() {
  // Mascote da equipe (D4): só aparece se public/marca/soft-skillo.png existir. Sem o arquivo,
  // o servidor devolve o index.html (não é imagem) e o `onError` mantém a figura escondida.
  const [mascote, setMascote] = useState(false);
  useTituloDaPagina(tituloDaPagina(T.titulo));

  return (
    <article className="creditos">
      <img
        className="creditos-mascote"
        src="/marca/soft-skillo.png"
        alt={T.mascoteAlt}
        hidden={!mascote}
        onLoad={() => setMascote(true)}
        onError={() => setMascote(false)}
      />
      <h1>{T.titulo}</h1>
      <p className="destaque">{T.abertura}</p>

      <section aria-labelledby="creditos-figuras">
        <h2 id="creditos-figuras">{T.figurasTitulo}</h2>
        <p>{T.figurasIntro}</p>
        <ul>
          {T.figurasItens.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p>{T.figurasUso}</p>
        <p>{T.figurasRegra}</p>
        <ul className="creditos-links">
          <li>
            <a href={URL_ARASAAC} target="_blank" rel="noopener noreferrer">
              {T.linkArasaac}
            </a>
          </li>
          <li>
            <a href={URL_LICENCA} target="_blank" rel="noopener noreferrer">
              {T.linkLicenca}
            </a>
          </li>
        </ul>
      </section>

      <section aria-labelledby="creditos-equipe">
        <h2 id="creditos-equipe">{T.equipeTitulo}</h2>
        <p>{T.equipe}</p>
      </section>

      <section aria-labelledby="creditos-privacidade">
        <h2 id="creditos-privacidade">{T.privacidadeTitulo}</h2>
        <p>{T.privacidadeIntro}</p>
        {T.privacidadeBlocos.map((b) => (
          <div key={b.titulo} className="creditos-bloco">
            <h3>{b.titulo}</h3>
            <ul>
              {b.itens.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        ))}
        <p className="creditos-aviso">{T.privacidadeAviso}</p>
      </section>

      <p>
        <Link className="botao botao-secundario" to="/">
          {T.voltar}
        </Link>
      </p>
    </article>
  );
}
