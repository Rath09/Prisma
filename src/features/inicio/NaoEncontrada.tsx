import { Link } from 'react-router';
import { tituloDaPagina, useTituloDaPagina } from '../../app/useTituloDaPagina';
import { Mascote } from '../../ui';
import { TEXTOS_NAO_ENCONTRADA as T } from './textos-inicio';

export function NaoEncontrada() {
  useTituloDaPagina(tituloDaPagina(T.titulo));
  return (
    <>
      <div className="mascote-linha">
        <Mascote pose="pensativo" tamanho={96} />
        <div>
          <h1>{T.titulo}</h1>
          <p>{T.apoio}</p>
        </div>
      </div>
      <p>
        <Link className="botao botao-secundario" to="/">
          {T.voltar}
        </Link>
      </p>
    </>
  );
}
