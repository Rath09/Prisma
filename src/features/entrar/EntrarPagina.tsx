import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { TAMANHO_MINIMO_SENHA, TEXTO_TESTE_INDISPONIVEL, useSessao } from '../../app/sessao';
import { tituloDaPagina, useTituloDaPagina } from '../../app/useTituloDaPagina';
import { supabaseConfigurado } from '../../lib/supabase';
import { Mascote } from '../../ui';
import { TEXTOS_DEMONSTRACAO } from '../demonstracao/textos';
import { TEXTOS_ENTRAR as T } from './textos';
import './entrar.css';

type Modo = 'entrar' | 'criar';

/** /entrar: entrar ou criar conta com e-mail e senha (sem link mágico, sem esperar e-mail). */
export function EntrarPagina() {
  const { logado, entrar, entrarSemConta, criarConta } = useSessao();
  const navegar = useNavigate();
  const local = useLocation();
  const destino = (local.state as { de?: string } | null)?.de ?? '/perfis';
  const ids = useId();
  const [modo, setModo] = useState<Modo>('entrar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [verSenha, setVerSenha] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const idErro = erro ? `${ids}-erro` : undefined;
  const titulo = useRef<HTMLHeadingElement>(null);
  const caixaErro = useRef<HTMLDivElement>(null);

  useTituloDaPagina(tituloDaPagina(modo === 'entrar' ? T.tituloEntrar : T.tituloCriar));

  useEffect(() => {
    titulo.current?.focus();
  }, []);
  useEffect(() => {
    if (erro) caixaErro.current?.focus();
  }, [erro]);

  if (logado && !enviando) return <Navigate to={destino} replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    if (email.trim() === '') return setErro(T.faltaEmail);
    if (senha === '') return setErro(T.faltaSenha);
    if (modo === 'criar' && senha.length < TAMANHO_MINIMO_SENHA) return setErro(T.senhaCurta);
    setErro(null);
    setEnviando(true);
    try {
      await (modo === 'entrar' ? entrar(email, senha) : criarConta(email, senha));
      navegar(destino, { replace: true });
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : T.faltaSenha);
      setEnviando(false);
    }
  }

  async function testarSemConta() {
    if (enviando) return;
    setErro(null);
    setEnviando(true);
    try {
      await entrarSemConta();
      navegar(destino, { replace: true });
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : TEXTO_TESTE_INDISPONIVEL);
      setEnviando(false);
    }
  }

  function trocar(novo: Modo) {
    setModo(novo);
    setErro(null);
  }

  return (
    <div className="entrar">
      <div className="mascote-linha">
        <Mascote pose="bracos-cruzados" tamanho={96} />
        <div>
          <h1 tabIndex={-1} ref={titulo}>
            {modo === 'entrar' ? T.tituloEntrar : T.tituloCriar}
          </h1>
          <p className="entrar-apoio">{modo === 'entrar' ? T.apoioEntrar : T.apoioCriar}</p>
        </div>
      </div>

      <div className="entrar-abas" role="group" aria-label={T.grupoAbas}>
        <button
          type="button"
          className="botao botao-secundario"
          aria-pressed={modo === 'entrar'}
          onClick={() => trocar('entrar')}
        >
          {T.abaEntrar}
        </button>
        <button
          type="button"
          className="botao botao-secundario"
          aria-pressed={modo === 'criar'}
          onClick={() => trocar('criar')}
        >
          {T.abaCriar}
        </button>
      </div>

      {!supabaseConfigurado && (
        <div className="entrar-aviso" role="alert">
          <span aria-hidden="true">!</span>
          <span>{T.naoConfigurado}</span>
        </div>
      )}

      {erro && (
        <div className="entrar-aviso" id={`${ids}-erro`} role="alert" tabIndex={-1} ref={caixaErro}>
          <span aria-hidden="true">!</span>
          <span>{erro}</span>
        </div>
      )}

      <form onSubmit={enviar} noValidate>
        <label className="entrar-campo" htmlFor={`${ids}-email`}>
          <span className="entrar-rotulo">{T.email}</span>
        </label>
        <input
          id={`${ids}-email`}
          className="entrar-entrada"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          aria-invalid={erro ? true : undefined}
          aria-describedby={idErro}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label className="entrar-campo" htmlFor={`${ids}-senha`}>
          <span className="entrar-rotulo">{T.senha}</span>
        </label>
        {modo === 'criar' && (
          <p className="entrar-dica" id={`${ids}-dica`}>
            {T.dicaSenha}
          </p>
        )}
        <input
          id={`${ids}-senha`}
          className="entrar-entrada"
          type={verSenha ? 'text' : 'password'}
          name="senha"
          autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
          aria-invalid={erro ? true : undefined}
          aria-describedby={
            [modo === 'criar' ? `${ids}-dica` : null, idErro].filter(Boolean).join(' ') || undefined
          }
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />

        <label className="entrar-ver-senha">
          <input
            type="checkbox"
            checked={verSenha}
            onChange={(e) => setVerSenha(e.target.checked)}
          />
          <span>{T.mostrarSenha}</span>
        </label>

        <button
          type="submit"
          className="botao botao-principal entrar-enviar"
          aria-disabled={enviando}
        >
          {enviando ? T.enviando : modo === 'entrar' ? T.botaoEntrar : T.botaoCriar}
        </button>
      </form>

      <div className="entrar-teste">
        <button
          type="button"
          className="botao botao-secundario"
          aria-describedby={`${ids}-teste-apoio`}
          aria-disabled={enviando}
          onClick={testarSemConta}
        >
          {T.testarSemConta}
        </button>
        <p className="entrar-teste-apoio" id={`${ids}-teste-apoio`}>
          {T.testarApoio}
        </p>
        <Link className="botao botao-secundario entrar-demo" to="/demonstracao">
          {TEXTOS_DEMONSTRACAO.verDemonstracao}
        </Link>
      </div>
    </div>
  );
}
