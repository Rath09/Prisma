import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { PreferenciasApresentacao } from '../../app/PreferenciasApresentacao';
import { TEXTOS_INTERFACE } from '../../app/textos-interface';
import { tituloDaPagina, useTituloDaPagina } from '../../app/useTituloDaPagina';
import {
  ID_SECAO_CONDICAO,
  TITULO_SECAO_CONDICAO,
  montarPerfil,
  respostasAtuais,
} from '../../engine/perfil';
import type { PapelVisualizacao } from '../../engine/tipos';
import type { DadosPerfilDono, FontePerfilDono } from '../perfil/dados';
import { fontePerfilDono } from '../perfil/fonte';
import { formatarData } from '../perfil/formatar';
import { SecaoPerfil } from '../perfil/SecaoPerfil';
import { TEXTOS_PERFIL } from '../perfil/textos-perfil';
import { Carregando, Mascote, useCarregando } from '../../ui';
import { QUESTIONARIO } from '../questionario/dados';
import {
  DIAS_DE_VALIDADE,
  ErroSemPermissao,
  PAPEIS,
  SECAO_DIAGNOSTICO_NO_BANCO,
  type AcessoListado,
  type DiasDeValidade,
  type FonteCompartilhar,
} from './dados';
import { fonteCompartilhar } from './fonte';
import {
  expiraEmDias,
  linkDoAcesso,
  montarPrevia,
  papelConhecido,
  secaoParaBanco,
  secoesPreMarcadas,
  situacaoDoAcesso,
} from './regras';
import {
  NOMES_DOS_PAPEIS,
  TEXTOS_COMPARTILHAR,
  rotuloRevogando,
  rotuloRevogar,
  textoCriadoEm,
  textoDias,
  textoExpirouEm,
  textoParaPapel,
  textoPartes,
  textoRevogadoEm,
  textoValeAte,
  textoVerComo,
  textoVistoPor,
  tituloCompartilhar,
} from './textos-compartilhar';
import '../perfil/perfil.css';
import './compartilhar.css';

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'erro' }
  | { tipo: 'nao-encontrado' }
  | { tipo: 'pronto'; dados: DadosPerfilDono };

export interface CompartilharPaginaProps {
  /** De onde vem o perfil. Padrão: a fonte do app; testes e a página de exemplo passam a deles. */
  fontePerfil?: FontePerfilDono;
  /** De onde vêm os acessos (links). Padrão: as RPCs do banco. */
  fonte?: FonteCompartilhar;
  /** Endereço do site, para montar o link. Padrão: o do navegador. */
  origem?: string;
}

/** /perfil/:id/compartilhar — escolher o papel, as partes, a validade; prévia; criar e revogar links. */
export function CompartilharPagina({
  fontePerfil = fontePerfilDono,
  fonte = fonteCompartilhar,
  origem,
}: CompartilharPaginaProps) {
  const { id = '' } = useParams();
  useTituloDaPagina(tituloDaPagina(TEXTOS_COMPARTILHAR.tituloAba));
  // key: trocar de perfil recomeça do "carregando".
  return (
    <CarregarPerfil key={id} id={id} fontePerfil={fontePerfil} fonte={fonte} origem={origem} />
  );
}

function CarregarPerfil({
  id,
  fontePerfil,
  fonte,
  origem,
}: {
  id: string;
  fontePerfil: FontePerfilDono;
  fonte: FonteCompartilhar;
  origem?: string;
}) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' });
  const [tentativa, setTentativa] = useState(0);
  const mostrarCarregando = useCarregando(estado.tipo === 'carregando');

  useEffect(() => {
    let vivo = true;
    fontePerfil.carregar(id).then(
      (dados) => vivo && setEstado(dados ? { tipo: 'pronto', dados } : { tipo: 'nao-encontrado' }),
      () => vivo && setEstado({ tipo: 'erro' }),
    );
    return () => {
      vivo = false;
    };
  }, [id, fontePerfil, tentativa]);

  if (mostrarCarregando || estado.tipo === 'carregando') return <Carregando />;
  if (estado.tipo === 'nao-encontrado') {
    return (
      <div className="perfil-pagina">
        <div className="mascote-linha">
          <Mascote pose="pensativo" tamanho={96} />
          <div>
            <h1 className="perfil-titulo">{TEXTOS_INTERFACE.perfilNaoEncontrado}</h1>
            <p className="perfil-apoio">{TEXTOS_INTERFACE.perfilNaoEncontradoApoio}</p>
          </div>
        </div>
        <div className="perfil-acoes">
          <Link className="botao botao-principal" to="/perfil/novo">
            {TEXTOS_INTERFACE.comecarNovo}
          </Link>
        </div>
      </div>
    );
  }
  if (estado.tipo === 'erro') {
    return (
      <div className="perfil-pagina">
        <div className="mascote-linha">
          <Mascote pose="pensativo" tamanho={96} />
          <div>
            <h1 className="perfil-titulo">{TEXTOS_PERFIL.erroTitulo}</h1>
            <p className="perfil-apoio" role="alert">
              {TEXTOS_PERFIL.erroTexto}
            </p>
          </div>
        </div>
        <div className="perfil-acoes">
          <button
            type="button"
            className="botao botao-principal"
            onClick={() => {
              setEstado({ tipo: 'carregando' });
              setTentativa((n) => n + 1);
            }}
          >
            {TEXTOS_COMPARTILHAR.tentarDeNovo}
          </button>
        </div>
      </div>
    );
  }
  return <Compartilhar id={id} dados={estado.dados} fonte={fonte} origem={origem} />;
}

function Compartilhar({
  id,
  dados,
  fonte,
  origem,
}: {
  id: string;
  dados: DadosPerfilDono;
  fonte: FonteCompartilhar;
  origem?: string;
}) {
  const perfil = useMemo(() => montarPerfil(QUESTIONARIO, dados.respostas), [dados.respostas]);
  const respostas = useMemo(() => respostasAtuais(dados.respostas), [dados.respostas]);

  const [papel, setPapel] = useState<PapelVisualizacao | null>(null);
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set());
  const [dias, setDias] = useState<DiasDeValidade>(DIAS_DE_VALIDADE[0]);
  const [previaAberta, setPreviaAberta] = useState(false);
  const [criacao, setCriacao] = useState<
    | { tipo: 'parado' }
    | { tipo: 'criando' }
    | { tipo: 'erro'; semPermissao: boolean }
    | { tipo: 'criado'; link: string; papel: PapelVisualizacao; acessoId: string }
  >({ tipo: 'parado' });
  const [recarregar, setRecarregar] = useState(0);
  // Ids dos links que a pessoa já parou de compartilhar nesta tela: o painel "Link criado" avisa.
  const [revogados, setRevogados] = useState<ReadonlySet<string>>(new Set());
  // `listar_acessos` recusou (42501): quem não pode ver os links também não pode criar.
  const [semPermissaoParaListar, setSemPermissaoParaListar] = useState(false);

  const tituloCriado = useRef<HTMLHeadingElement>(null);
  const campoLink = useRef<HTMLInputElement>(null);
  const [copia, setCopia] = useState<'nada' | 'ok' | 'falhou'>('nada');

  const bloqueado = dados.modo === 'familia_sem_autorizacao';
  const titulo = tituloCompartilhar(perfil.nome);

  const marcarRevogado = useCallback(
    (acessoId: string) => setRevogados((atual) => new Set(atual).add(acessoId)),
    [],
  );
  const marcarSemPermissao = useCallback(() => setSemPermissaoParaListar(true), []);

  function escolherPapel(novo: PapelVisualizacao) {
    setPapel(novo);
    setMarcadas(new Set(secoesPreMarcadas(perfil, novo)));
    setCriacao({ tipo: 'parado' });
  }

  function alternarSecao(secaoId: string) {
    setMarcadas((atual) => {
      const novo = new Set(atual);
      if (novo.has(secaoId)) novo.delete(secaoId);
      else novo.add(secaoId);
      return novo;
    });
  }

  const previa = useMemo(
    () => (papel ? montarPrevia(perfil, marcadas, QUESTIONARIO) : []),
    [papel, perfil, marcadas],
  );

  async function criar() {
    if (!papel || marcadas.size === 0 || criacao.tipo === 'criando') return;
    setCriacao({ tipo: 'criando' });
    setCopia('nada');
    try {
      const { token, acessoId } = await fonte.criarAcesso({
        perfilId: id,
        papel,
        // na ordem do perfil, não na ordem dos cliques
        secoes: perfil.secoes.filter((s) => marcadas.has(s.id)).map((s) => secaoParaBanco(s.id)),
        expiraEm: expiraEmDias(dias),
      });
      const base = origem ?? window.location.origin;
      setCriacao({ tipo: 'criado', link: linkDoAcesso(token, base), papel, acessoId });
      setRecarregar((n) => n + 1);
    } catch (e) {
      setCriacao({ tipo: 'erro', semPermissao: e instanceof ErroSemPermissao });
    }
  }

  // O formulário some quando o link nasce: o foco vai para o aviso, para quem usa só o teclado.
  useEffect(() => {
    if (criacao.tipo === 'criado') tituloCriado.current?.focus();
  }, [criacao.tipo]);

  async function copiar(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopia('ok');
    } catch {
      campoLink.current?.select();
      setCopia('falhou');
    }
  }

  return (
    <PreferenciasApresentacao respostas={respostas} presetLiberado>
      <div className="perfil-pagina compartilhar-pagina">
        <header className="cabecalho-onda">
          <h1 className="perfil-titulo">{titulo}</h1>
        </header>

        {bloqueado ? (
          <section aria-labelledby="compartilhar-bloqueado">
            <h2 id="compartilhar-bloqueado" className="compartilhar-subtitulo">
              {TEXTOS_COMPARTILHAR.bloqueadoTitulo}
            </h2>
            <p className="perfil-bloqueio">{TEXTOS_COMPARTILHAR.bloqueadoTexto}</p>
            <div className="perfil-acoes">
              <Link className="botao botao-principal" to={`/perfil/${id}`}>
                {TEXTOS_COMPARTILHAR.voltarAoPerfil}
              </Link>
            </div>
          </section>
        ) : (
          <>
            <p className="perfil-apoio">{TEXTOS_COMPARTILHAR.apoio}</p>

            {criacao.tipo === 'criado' ? (
              <LinkCriado
                link={criacao.link}
                papel={criacao.papel}
                revogado={revogados.has(criacao.acessoId)}
                copia={copia}
                tituloRef={tituloCriado}
                campoRef={campoLink}
                onCopiar={() => void copiar(criacao.link)}
                onOutro={() => {
                  setCriacao({ tipo: 'parado' });
                  setPapel(null);
                  setMarcadas(new Set());
                  setPreviaAberta(false);
                }}
              />
            ) : semPermissaoParaListar ? (
              <p className="compartilhar-aviso">{TEXTOS_COMPARTILHAR.semPermissaoCriar}</p>
            ) : (
              <form
                className="compartilhar-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void criar();
                }}
              >
                <fieldset className="compartilhar-grupo">
                  <legend className="compartilhar-subtitulo">
                    {TEXTOS_COMPARTILHAR.quemTitulo}
                  </legend>
                  <div className="compartilhar-opcoes">
                    {PAPEIS.map((p) => (
                      <label key={p} className="compartilhar-opcao">
                        <input
                          type="radio"
                          name="papel"
                          value={p}
                          checked={papel === p}
                          onChange={() => escolherPapel(p)}
                        />
                        <span className="compartilhar-opcao-nome">{NOMES_DOS_PAPEIS[p]}</span>
                        <span className="compartilhar-opcao-apoio">
                          {QUESTIONARIO.papeis_visualizacao[p]}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {papel && (
                  <>
                    <fieldset className="compartilhar-grupo">
                      <legend className="compartilhar-subtitulo">
                        {TEXTOS_COMPARTILHAR.parteTitulo}
                      </legend>
                      {perfil.secoes.length === 0 ? (
                        <p className="compartilhar-aviso">{TEXTOS_COMPARTILHAR.perfilVazio}</p>
                      ) : (
                        <>
                          <p className="compartilhar-apoio">{TEXTOS_COMPARTILHAR.parteApoio}</p>
                          <div className="compartilhar-opcoes">
                            {perfil.secoes.map((s) => {
                              const avisoId = `aviso-${s.id}`;
                              const ehCondicao = s.id === ID_SECAO_CONDICAO;
                              return (
                                <label key={s.id} className="compartilhar-opcao">
                                  <input
                                    type="checkbox"
                                    name="secao"
                                    value={s.id}
                                    checked={marcadas.has(s.id)}
                                    onChange={() => alternarSecao(s.id)}
                                    aria-describedby={ehCondicao ? avisoId : undefined}
                                  />
                                  <span className="compartilhar-opcao-nome">{s.titulo}</span>
                                  {ehCondicao && (
                                    <span id={avisoId} className="compartilhar-opcao-apoio">
                                      {TEXTOS_COMPARTILHAR.parteCondicaoAviso}
                                    </span>
                                  )}
                                </label>
                              );
                            })}
                          </div>
                          {marcadas.size === 0 && (
                            <p className="compartilhar-aviso" role="status">
                              {TEXTOS_COMPARTILHAR.semPartes}
                            </p>
                          )}
                        </>
                      )}
                    </fieldset>

                    <fieldset className="compartilhar-grupo">
                      <legend className="compartilhar-subtitulo">
                        {TEXTOS_COMPARTILHAR.validadeTitulo}
                      </legend>
                      <div className="compartilhar-opcoes compartilhar-opcoes-linha">
                        {DIAS_DE_VALIDADE.map((d) => {
                          const rotulo = textoDias(d);
                          return (
                            <label key={d} className="compartilhar-opcao">
                              <input
                                type="radio"
                                name="validade"
                                value={d}
                                checked={dias === d}
                                onChange={() => setDias(d)}
                              />
                              <span className="compartilhar-opcao-nome">{rotulo}</span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>

                    <div className="perfil-acoes">
                      <button
                        type="button"
                        className="botao botao-secundario"
                        aria-expanded={previaAberta}
                        aria-controls="compartilhar-previa"
                        onClick={() => setPreviaAberta((a) => !a)}
                      >
                        {previaAberta
                          ? TEXTOS_COMPARTILHAR.previaFechar
                          : textoVerComo(NOMES_DOS_PAPEIS[papel])}
                      </button>
                      <button
                        type="submit"
                        className="botao botao-principal"
                        aria-disabled={marcadas.size === 0 || criacao.tipo === 'criando'}
                      >
                        {criacao.tipo === 'criando'
                          ? TEXTOS_COMPARTILHAR.criando
                          : TEXTOS_COMPARTILHAR.criarLink}
                      </button>
                    </div>

                    {criacao.tipo === 'erro' && (
                      <p className="perfil-erro" role="alert">
                        {criacao.semPermissao
                          ? TEXTOS_COMPARTILHAR.semPermissaoCriar
                          : TEXTOS_COMPARTILHAR.erroCriar}
                      </p>
                    )}

                    <div id="compartilhar-previa" hidden={!previaAberta}>
                      {previaAberta && (
                        <Previa
                          nome={perfil.nome}
                          papel={papel}
                          secoes={previa}
                          vazia={marcadas.size === 0}
                          revisoes={dados.revisoes}
                        />
                      )}
                    </div>
                  </>
                )}
              </form>
            )}

            <ListaDeAcessos
              id={id}
              fonte={fonte}
              recarregar={recarregar}
              onRevogado={marcarRevogado}
              onSemPermissao={marcarSemPermissao}
            />
          </>
        )}
      </div>
    </PreferenciasApresentacao>
  );
}

function Previa({
  nome,
  papel,
  secoes,
  vazia,
  revisoes,
}: {
  nome: string | null;
  papel: PapelVisualizacao;
  secoes: ReturnType<typeof montarPrevia>;
  vazia: boolean;
  revisoes?: Record<string, string>;
}) {
  const tituloId = useId();
  return (
    <section className="compartilhar-previa" aria-labelledby={tituloId}>
      <h2 id={tituloId} className="compartilhar-subtitulo">
        {TEXTOS_COMPARTILHAR.previaTitulo}: {NOMES_DOS_PAPEIS[papel].toLocaleLowerCase('pt-BR')}
      </h2>
      <p className="compartilhar-apoio">{TEXTOS_COMPARTILHAR.previaApoio}</p>
      {vazia || secoes.length === 0 ? (
        <p className="compartilhar-aviso">{TEXTOS_COMPARTILHAR.previaVazia}</p>
      ) : (
        <>
          {nome && <p className="compartilhar-previa-nome">{nome}</p>}
          {secoes.map((s) => (
            <SecaoPerfil key={s.id} secao={s} revisadoEm={revisoes?.[s.id]} semOuvir />
          ))}
        </>
      )}
    </section>
  );
}

function LinkCriado({
  link,
  papel,
  revogado,
  copia,
  tituloRef,
  campoRef,
  onCopiar,
  onOutro,
}: {
  link: string;
  papel: PapelVisualizacao;
  /** A pessoa já parou de compartilhar este link: não faz sentido copiar nem enviar. */
  revogado: boolean;
  copia: 'nada' | 'ok' | 'falhou';
  tituloRef: React.RefObject<HTMLHeadingElement | null>;
  campoRef: React.RefObject<HTMLInputElement | null>;
  onCopiar: () => void;
  onOutro: () => void;
}) {
  const campoId = useId();
  return (
    <section className="compartilhar-criado" aria-labelledby="compartilhar-criado-titulo">
      <div className="mascote-linha">
        <Mascote pose="joinha" tamanho={96} />
        <h2
          id="compartilhar-criado-titulo"
          ref={tituloRef}
          tabIndex={-1}
          className="compartilhar-subtitulo"
        >
          {TEXTOS_COMPARTILHAR.linkCriadoTitulo}:{' '}
          {NOMES_DOS_PAPEIS[papel].toLocaleLowerCase('pt-BR')}
        </h2>
      </div>
      {revogado ? (
        <>
          <p className="compartilhar-aviso">{TEXTOS_COMPARTILHAR.linkCriadoRevogado}</p>
          <div className="perfil-acoes">
            <button type="button" className="botao botao-principal" onClick={onOutro}>
              {TEXTOS_COMPARTILHAR.criarOutro}
            </button>
          </div>
        </>
      ) : (
        <>
          <p>{TEXTOS_COMPARTILHAR.linkCriadoTexto}</p>
          <label htmlFor={campoId} className="compartilhar-campo-rotulo">
            {TEXTOS_COMPARTILHAR.linkCampo}
          </label>
          <input
            id={campoId}
            ref={campoRef}
            className="compartilhar-campo"
            type="text"
            readOnly
            value={link}
            onFocus={(e) => e.currentTarget.select()}
          />
          <div className="perfil-acoes">
            <button type="button" className="botao botao-principal" onClick={onCopiar}>
              {TEXTOS_COMPARTILHAR.copiar}
            </button>
            <button type="button" className="botao botao-secundario" onClick={onOutro}>
              {TEXTOS_COMPARTILHAR.criarOutro}
            </button>
          </div>
          <p className="compartilhar-copia" role="status">
            {copia === 'ok' && TEXTOS_COMPARTILHAR.copiado}
            {copia === 'falhou' && TEXTOS_COMPARTILHAR.naoCopiou}
          </p>
        </>
      )}
    </section>
  );
}

type EstadoLista =
  | { tipo: 'carregando' }
  | { tipo: 'sem-permissao' }
  | { tipo: 'erro' }
  | { tipo: 'pronto'; acessos: AcessoListado[] };

const TITULOS_DAS_SECOES: Record<string, string> = {
  ...Object.fromEntries(QUESTIONARIO.secoes.map((s) => [s.id, s.titulo])),
  [SECAO_DIAGNOSTICO_NO_BANCO]: TITULO_SECAO_CONDICAO,
};

function nomeDoPapel(papel: string): string {
  const conhecido = papelConhecido(papel);
  return conhecido ? NOMES_DOS_PAPEIS[conhecido] : papel;
}

function ListaDeAcessos({
  id,
  fonte,
  recarregar,
  onRevogado,
  onSemPermissao,
}: {
  id: string;
  fonte: FonteCompartilhar;
  recarregar: number;
  /** Avisa a tela quando um link foi mesmo revogado (o painel "Link criado" depende disso). */
  onRevogado: (acessoId: string) => void;
  /** Avisa a tela quando o banco recusou a lista por falta de permissão. */
  onSemPermissao: () => void;
}) {
  const [estado, setEstado] = useState<EstadoLista>({ tipo: 'carregando' });
  const [tentativa, setTentativa] = useState(0);
  const [revogando, setRevogando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<'nada' | 'revogado' | 'falhou'>('nada');
  const avisoRef = useRef<HTMLParagraphElement>(null);
  const tituloId = useId();

  useEffect(() => {
    let vivo = true;
    fonte.listarAcessos(id).then(
      (acessos) => vivo && setEstado({ tipo: 'pronto', acessos }),
      (e: unknown) => {
        if (!vivo) return;
        if (e instanceof ErroSemPermissao) {
          setEstado({ tipo: 'sem-permissao' });
          onSemPermissao();
        } else {
          setEstado({ tipo: 'erro' });
        }
      },
    );
    return () => {
      vivo = false;
    };
  }, [id, fonte, recarregar, tentativa, onSemPermissao]);

  const revogar = useCallback(
    async (acessoId: string) => {
      setRevogando(acessoId);
      setAviso('nada');
      try {
        await fonte.revogarAcesso(acessoId);
        setAviso('revogado');
        onRevogado(acessoId);
        setTentativa((n) => n + 1);
      } catch {
        setAviso('falhou');
      } finally {
        setRevogando(null);
      }
    },
    [fonte, onRevogado],
  );

  // O botão "Parar de compartilhar" some da linha; o foco vai para o aviso.
  useEffect(() => {
    if (aviso !== 'nada') avisoRef.current?.focus();
  }, [aviso]);

  return (
    <section className="compartilhar-lista" aria-labelledby={tituloId}>
      <h2 id={tituloId} className="compartilhar-subtitulo">
        {TEXTOS_COMPARTILHAR.listaTitulo}
      </h2>
      <p ref={avisoRef} tabIndex={-1} className="compartilhar-copia" role="status">
        {aviso === 'revogado' && TEXTOS_COMPARTILHAR.revogado}
        {aviso === 'falhou' && TEXTOS_COMPARTILHAR.naoRevogou}
      </p>

      {estado.tipo === 'carregando' && (
        <p className="compartilhar-apoio" role="status">
          {TEXTOS_COMPARTILHAR.listaCarregando}
        </p>
      )}
      {estado.tipo === 'sem-permissao' && (
        <p className="compartilhar-apoio">{TEXTOS_COMPARTILHAR.listaSemPermissao}</p>
      )}
      {estado.tipo === 'erro' && (
        <>
          <p className="perfil-erro" role="alert">
            {TEXTOS_COMPARTILHAR.listaErro}
          </p>
          <button
            type="button"
            className="botao botao-secundario"
            onClick={() => {
              setEstado({ tipo: 'carregando' });
              setTentativa((n) => n + 1);
            }}
          >
            {TEXTOS_COMPARTILHAR.tentarDeNovo}
          </button>
        </>
      )}
      {estado.tipo === 'pronto' &&
        (estado.acessos.length === 0 ? (
          <p className="compartilhar-apoio">{TEXTOS_COMPARTILHAR.listaVazia}</p>
        ) : (
          <ul className="compartilhar-acessos">
            {estado.acessos.map((a) => (
              <LinhaDeAcesso
                key={a.id}
                acesso={a}
                ocupado={revogando === a.id}
                onRevogar={() => void revogar(a.id)}
              />
            ))}
          </ul>
        ))}
    </section>
  );
}

function LinhaDeAcesso({
  acesso: a,
  ocupado,
  onRevogar,
}: {
  acesso: AcessoListado;
  ocupado: boolean;
  onRevogar: () => void;
}) {
  const situacao = situacaoDoAcesso(a);
  const papel = nomeDoPapel(a.papel);
  const criado = formatarData(a.criadoEm);
  const titulos = a.secoes.map((s) => TITULOS_DAS_SECOES[s] ?? s);

  let estadoTexto: string;
  if (situacao === 'revogado') estadoTexto = textoRevogadoEm(formatarData(a.revogadoEm ?? ''));
  else if (situacao === 'expirado') estadoTexto = textoExpirouEm(formatarData(a.expiraEm));
  else estadoTexto = textoValeAte(formatarData(a.expiraEm));

  return (
    <li className="compartilhar-acesso" data-situacao={situacao}>
      <p className="compartilhar-acesso-papel">{textoParaPapel(papel)}</p>
      <p className="compartilhar-acesso-linha">{textoPartes(titulos)}</p>
      <p className="compartilhar-acesso-linha">
        {textoCriadoEm(criado)}. {estadoTexto}.
      </p>
      <p className="compartilhar-acesso-linha compartilhar-acesso-visto">
        {a.ultimoVistoEm
          ? textoVistoPor(papel, formatarData(a.ultimoVistoEm), a.vezesVisto)
          : TEXTOS_COMPARTILHAR.nuncaVisto}
      </p>
      {situacao === 'ativo' && (
        <button
          type="button"
          className="botao botao-secundario"
          aria-label={ocupado ? rotuloRevogando(papel, criado) : rotuloRevogar(papel, criado)}
          aria-disabled={ocupado}
          onClick={() => {
            if (!ocupado) onRevogar();
          }}
        >
          {ocupado ? TEXTOS_COMPARTILHAR.revogando : TEXTOS_COMPARTILHAR.revogar}
        </button>
      )}
    </li>
  );
}
