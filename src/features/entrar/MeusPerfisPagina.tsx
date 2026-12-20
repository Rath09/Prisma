import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { tituloDaPagina, useTituloDaPagina } from '../../app/useTituloDaPagina';
import { lerAvatar } from '../../lib/avatar';
import { listarRascunhosLocais, type RascunhoGuardado } from '../../lib/repositorio';
import { getSupabase, supabaseConfigurado } from '../../lib/supabase';
import { Avatar, Carregando, useCarregando } from '../../ui';
import { legendaDoCordao } from '../avatar/textos-cordao';
import { TEXTOS_PERFIS as T } from './textos';
import './entrar.css';

interface LinhaPerfil {
  id: string;
  nome_exibicao: string;
  faixa_etaria: string;
  modo: string;
  criado_em: string;
  avatar: unknown;
}

type Estado = { tipo: 'carregando' } | { tipo: 'erro' } | { tipo: 'pronto'; perfis: LinhaPerfil[] };

function dataCurta(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR');
}

/** "Tudo salvo": aparece quando a pessoa chega aqui pelo botão "Parar e continuar depois" do wizard. */
function AvisoParado() {
  return (
    <div className="perfis-parado" role="status">
      <span aria-hidden="true">✓</span>
      <span>{T.paradoSalvo}</span>
    </div>
  );
}

/** Aberturas começadas neste aparelho (a abertura só vira perfil no banco quando termina). */
function RascunhosComecados({ rascunhos }: { rascunhos: RascunhoGuardado[] }) {
  if (rascunhos.length === 0) return null;
  return (
    <section aria-labelledby="perfis-comecou">
      <h2 id="perfis-comecou" className="perfis-nome">
        {T.comecouTitulo}
      </h2>
      <p>{T.comecouApoio}</p>
      <ul className="perfis-lista">
        {rascunhos.map((r) => (
          <li key={r.id} className="perfis-item">
            <p className="perfis-detalhe">
              {T.comecouEm} {r.atualizadoEm ? dataCurta(r.atualizadoEm) : '-'}
            </p>
            <Link className="botao botao-principal" to={`/perfil/novo?rascunho=${r.id}`}>
              {T.comecouContinuar}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** /perfis: lista simples dos perfis da pessoa logada (a RLS entrega só os dela). */
export function MeusPerfisPagina() {
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' });
  const [tentativa, setTentativa] = useState(0);
  const mostrarCarregando = useCarregando(supabaseConfigurado && estado.tipo === 'carregando');
  const veioDeParar = (useLocation().state as { parado?: boolean } | null)?.parado === true;
  // Só a abertura mais recente: quem abriu "Começar um perfil" várias vezes não vê uma pilha de iguais.
  const [rascunhos] = useState(() =>
    supabaseConfigurado ? listarRascunhosLocais().slice(0, 1) : [],
  );
  useTituloDaPagina(tituloDaPagina(T.titulo));

  useEffect(() => {
    if (!supabaseConfigurado) return;
    let vivo = true;
    getSupabase()
      .from('perfis')
      .select('id, nome_exibicao, faixa_etaria, modo, criado_em, avatar')
      .order('criado_em', { ascending: false })
      .then(({ data, error }) => {
        if (!vivo) return;
        setEstado(error ? { tipo: 'erro' } : { tipo: 'pronto', perfis: data as LinhaPerfil[] });
      });
    return () => {
      vivo = false;
    };
  }, [tentativa]);

  if (mostrarCarregando) return <Carregando />;

  if (!supabaseConfigurado) {
    return (
      <>
        <h1>{T.titulo}</h1>
        {veioDeParar && <AvisoParado />}
        <p>{T.vazioApoio}</p>
        <Link className="botao botao-principal" to="/perfil/novo">
          {T.comecar}
        </Link>
      </>
    );
  }

  const temPerfis = estado.tipo === 'pronto' && estado.perfis.length > 0;

  return (
    <div className="perfis">
      <header className="cabecalho-onda">
        <h1>{T.titulo}</h1>
        {temPerfis && <p className="cabecalho-onda-apoio">{T.apoio}</p>}
      </header>
      {veioDeParar && <AvisoParado />}
      <RascunhosComecados rascunhos={rascunhos} />
      {estado.tipo === 'erro' && (
        <>
          <div className="entrar-aviso" role="alert">
            <span aria-hidden="true">!</span>
            <span>{T.erro}</span>
          </div>
          <button
            type="button"
            className="botao botao-secundario"
            onClick={() => {
              setEstado({ tipo: 'carregando' });
              setTentativa((n) => n + 1);
            }}
          >
            {T.tentarDeNovo}
          </button>
        </>
      )}
      {estado.tipo === 'pronto' && estado.perfis.length === 0 && (
        <>
          <p className="destaque">{T.vazioTitulo}</p>
          <p>{T.vazioApoio}</p>
          <Link className="botao botao-principal" to="/perfil/novo">
            {T.comecar}
          </Link>
        </>
      )}
      {estado.tipo === 'pronto' && estado.perfis.length > 0 && (
        <>
          <ul className="perfis-lista" aria-label={T.titulo}>
            {estado.perfis.map((p) => {
              const avatar = lerAvatar(p.avatar);
              return (
                <li key={p.id} className="perfis-item perfis-item-linha">
                  {/* Lista de app: a linha toda é um link para o perfil. "Continuar respondendo"
                    fica dentro do perfil. */}
                  <Link className="perfil-linha" to={`/perfil/${p.id}`}>
                    <Avatar avatar={avatar} nome={p.nome_exibicao} tamanho={56} decorativo />
                    <span className="perfil-linha-texto">
                      <span className="perfis-nome">{p.nome_exibicao}</span>
                      <span className="perfis-detalhe">
                        {T.faixas[p.faixa_etaria] ?? p.faixa_etaria} · {T.criadoEm}{' '}
                        {dataCurta(p.criado_em)}
                      </span>
                      {p.modo !== 'pessoa' && (
                        <span className="perfis-detalhe">{T.modos[p.modo] ?? p.modo}</span>
                      )}
                      {/* O avatar é decorativo: a legenda escrita diz o cordão ao leitor de tela e a
                        quem não distingue a cor. */}
                      {avatar.cordao && (
                        <span className="perfis-detalhe">{legendaDoCordao(avatar.cordao)}</span>
                      )}
                    </span>
                    <svg
                      className="perfil-linha-seta"
                      viewBox="0 0 24 24"
                      width="24"
                      height="24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <path d="m9 5 7 7-7 7" />
                    </svg>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link className="botao botao-secundario" to="/perfil/novo">
            {T.comecarOutro}
          </Link>
        </>
      )}
    </div>
  );
}
