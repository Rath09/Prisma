import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { APP_NAME } from '../../app/constantes';
import { useSessao } from '../../app/sessao';
import { TEXTOS_INTERFACE } from '../../app/textos-interface';
import { TEXTOS_DEMONSTRACAO } from '../demonstracao/textos';
import { TEXTOS_PERFIS } from '../entrar/textos';
import { supabaseConfigurado } from '../../lib/supabase';
import { Balao } from '../../ui';
import './inicio.css';

/** Ícones das três vantagens: desenho de linha, só enfeite (a frase ao lado diz tudo). */
function IconeVantagem({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function Inicio() {
  const { logado } = useSessao();
  return (
    <>
      {/* Herói creme (direção A, S44a): o esquilo fala num balão; título, frase de apoio e botões embaixo. */}
      <section className="heroi" aria-labelledby="inicio-titulo">
        <Balao pose="notebook" tamanho={116} alinhar="base">
          <p>{TEXTOS_INTERFACE.inicioBalao}</p>
        </Balao>
        <h1 id="inicio-titulo">{APP_NAME}</h1>
        <p className="destaque">{TEXTOS_INTERFACE.inicioApoio}</p>
        <div className="inicio-acoes">
          <Link className="botao botao-principal" to="/perfil/novo">
            Começar
          </Link>
          {supabaseConfigurado && !logado && (
            <Link className="botao botao-secundario" to="/entrar">
              {TEXTOS_PERFIS.entrar}
            </Link>
          )}
          {supabaseConfigurado && logado && (
            <Link className="botao botao-secundario" to="/perfis">
              {TEXTOS_PERFIS.meusPerfis}
            </Link>
          )}
          {supabaseConfigurado && (
            <Link className="botao botao-secundario" to="/demonstracao">
              {TEXTOS_DEMONSTRACAO.verDemonstracao}
            </Link>
          )}
        </div>
      </section>
      <ul className="lista-beneficios">
        <li className="beneficio">
          <span className="beneficio-bola">
            <IconeVantagem>
              <path d="M3 9v6h4l5 4V5L7 9H3z" />
              <path d="M15 8.5a5 5 0 0 1 0 7M17.5 6a8.5 8.5 0 0 1 0 12" />
            </IconeVantagem>
          </span>
          {TEXTOS_INTERFACE.inicioVantagemLeitura}
        </li>
        <li className="beneficio">
          <span className="beneficio-bola">
            <IconeVantagem>
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
              <circle cx="12" cy="12" r="3" />
            </IconeVantagem>
          </span>
          {TEXTOS_INTERFACE.inicioVantagemQuemVe}
        </li>
        <li className="beneficio">
          <span className="beneficio-bola">
            <IconeVantagem>
              <rect x="5" y="11" width="14" height="9" rx="2.5" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </IconeVantagem>
          </span>
          {TEXTOS_INTERFACE.inicioVantagemRevogar}
        </li>
      </ul>
    </>
  );
}
