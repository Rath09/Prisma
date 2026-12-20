import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { TEXTO_TESTE_INDISPONIVEL, useSessao } from '../../app/sessao';
import { tituloDaPagina, useTituloDaPagina } from '../../app/useTituloDaPagina';
import { getSupabase, supabaseConfigurado } from '../../lib/supabase';
import { TEXTOS_ENTRAR } from '../entrar/textos';
import { Carregando, Mascote, useCarregando } from '../../ui';
import { TEXTOS_DEMONSTRACAO as T, type PersonaDemo } from './textos';
import '../entrar/entrar.css';
import './demonstracao.css';

interface Erro {
  texto: string;
  limite: boolean;
}

/**
 * /demonstracao (D22): escolhe Bruno ou Theo, entra sem conta se ainda não houver sessão, pede ao
 * banco uma cópia do perfil fictício (RPC `criar_demo`) e abre o perfil. Com sessão (anônima ou com
 * conta), não faz login de novo.
 */
export function DemonstracaoPagina() {
  const { carregando, logado, entrarSemConta } = useSessao();
  const navegar = useNavigate();
  const [criando, setCriando] = useState(false);
  const [erro, setErro] = useState<Erro | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const caixaErro = useRef<HTMLDivElement>(null);
  const mostrarCarregando = useCarregando(supabaseConfigurado && (carregando || criando));

  useTituloDaPagina(tituloDaPagina(T.titulo));

  useEffect(() => {
    if (!mostrarCarregando) titulo.current?.focus();
  }, [mostrarCarregando]);
  useEffect(() => {
    if (erro) caixaErro.current?.focus();
  }, [erro]);

  async function abrir(persona: PersonaDemo) {
    if (criando) return;
    setErro(null);
    setCriando(true);
    try {
      if (!logado) {
        try {
          await entrarSemConta();
        } catch (falha) {
          setErro({
            texto: falha instanceof Error ? falha.message : TEXTO_TESTE_INDISPONIVEL,
            limite: false,
          });
          setCriando(false);
          return;
        }
      }
      const { data, error } = await getSupabase().rpc('criar_demo', { persona });
      if (error || !data) {
        const limite = error?.hint === 'limite_demo';
        setErro({ texto: limite ? T.erroLimite : T.erroGenerico, limite });
        setCriando(false);
        return;
      }
      navegar(`/perfil/${data}`, { replace: true });
    } catch {
      setErro({ texto: T.erroGenerico, limite: false });
      setCriando(false);
    }
  }

  if (mostrarCarregando) return <Carregando />;

  const cartoes: {
    persona: PersonaDemo;
    textos: { nome: string; linha: string; botao: string };
  }[] = [
    { persona: 'bruno', textos: T.bruno },
    { persona: 'theo', textos: T.theo },
  ];

  return (
    <div className="demonstracao">
      <div className="mascote-linha">
        <Mascote pose="joinha" tamanho={96} />
        <div>
          <h1 tabIndex={-1} ref={titulo}>
            {T.titulo}
          </h1>
          <p className="entrar-apoio">{T.apoio}</p>
        </div>
      </div>

      <p className="demonstracao-aviso">{T.avisoFicticio}</p>

      {!supabaseConfigurado && (
        <div className="entrar-aviso" role="alert">
          <span aria-hidden="true">!</span>
          <span>{TEXTOS_ENTRAR.naoConfigurado}</span>
        </div>
      )}

      {erro && (
        <div className="entrar-aviso" role="alert" tabIndex={-1} ref={caixaErro}>
          <span aria-hidden="true">!</span>
          <span>{erro.texto}</span>
        </div>
      )}
      {erro?.limite && (
        <div className="demonstracao-acoes">
          <Link className="botao botao-principal" to="/perfis">
            {T.irParaMeusPerfis}
          </Link>
        </div>
      )}

      <ul className="perfis-lista" aria-label={T.grupo}>
        {cartoes.map(({ persona, textos }) => (
          <li key={persona} className="perfis-item demonstracao-item">
            <div>
              <h2 className="perfis-nome">{textos.nome}</h2>
              <p className="perfis-detalhe">{textos.linha}</p>
            </div>
            <button
              type="button"
              className="botao botao-principal"
              aria-disabled={!supabaseConfigurado}
              onClick={() => {
                if (supabaseConfigurado) void abrir(persona);
              }}
            >
              {textos.botao}
            </button>
          </li>
        ))}
      </ul>

      <Link className="botao botao-secundario" to="/">
        {T.voltar}
      </Link>
    </div>
  );
}
