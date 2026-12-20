import { Link } from 'react-router';
import { TEXTOS_AJUDA } from './textos-ajuda';
import './ui.css';

// Rodapés obrigatórios em todas as telas (regras 7 e 8 do CLAUDE.md).
// O link para /creditos (figuras ARASAAC e privacidade) fica aqui para estar em toda tela.
export function RodapeAjuda() {
  return (
    <footer className="rodape">
      <section className="rodape-ajuda" aria-labelledby="titulo-ajuda">
        <h2 id="titulo-ajuda">{TEXTOS_AJUDA.titulo}</h2>
        <ul>
          <li>
            <a href={`tel:${TEXTOS_AJUDA.cvv.numero}`}>{TEXTOS_AJUDA.cvv.ligar}</a>{' '}
            {TEXTOS_AJUDA.cvv.apoio}
          </li>
          <li>
            <a href={`tel:${TEXTOS_AJUDA.samu.numero}`}>{TEXTOS_AJUDA.samu.ligar}</a>{' '}
            {TEXTOS_AJUDA.samu.apoio}
          </li>
          <li>{TEXTOS_AJUDA.caps}</li>
        </ul>
      </section>
      <p className="rodape-aviso">
        Isto não é prontuário. As informações são escritas pela própria pessoa ou pela família e não
        substituem avaliação de profissional de saúde.
      </p>
      <p className="rodape-creditos">
        <Link to="/creditos">Créditos e privacidade</Link>
      </p>
    </footer>
  );
}
