import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { PreferenciasApresentacao } from '../../app/PreferenciasApresentacao';
import { TEXTOS_INTERFACE } from '../../app/textos-interface';
import { tituloDaPagina, useTituloDaPagina } from '../../app/useTituloDaPagina';
import { TITULO_SECAO_CONDICAO, montarPerfil, respostasAtuais } from '../../engine/perfil';
import { Carregando, Mascote, useCarregando } from '../../ui';
import { ErroSemPermissao } from '../compartilhar/dados';
import type { DadosPerfilDono, FontePerfilDono } from '../perfil/dados';
import { fontePerfilDono } from '../perfil/fonte';
import { formatarData } from '../perfil/formatar';
import { TEXTOS_PERFIL } from '../perfil/textos-perfil';
import { QUESTIONARIO } from '../questionario/dados';
import { secaoDaTela, type DicaListada, type FonteDicas } from './dados';
import { fonteDicas } from './fonte';
import {
  TEXTOS_DICAS,
  nomeDecisao,
  textoDaSecao,
  textoSugeridaPor,
  tituloDicasDoDono,
} from './textos-dicas';
import '../perfil/perfil.css';
import './dicas.css';

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'erro' }
  | { tipo: 'nao-encontrado' }
  | { tipo: 'pronto'; dados: DadosPerfilDono };

export interface DicasPaginaProps {
  /** De onde vem o perfil. Padrão: a fonte do app; testes e a página de exemplo passam a deles. */
  fontePerfil?: FontePerfilDono;
  /** De onde vêm as dicas. Padrão: as RPCs do banco. */
  fonte?: FonteDicas;
}

/**
 * /perfil/:id/dicas — as dicas que chegaram pelos links (regra 10): as pendentes para aprovar ou
 * recusar e as aprovadas, que podem ser tiradas do perfil. Quem não pode gerir o perfil (família sem
 * autorização da pessoa) recebe uma mensagem, não a lista. Sem lembrete, meta ou gráfico.
 */
export function DicasPagina({
  fontePerfil = fontePerfilDono,
  fonte = fonteDicas,
}: DicasPaginaProps) {
  const { id = '' } = useParams();
  useTituloDaPagina(tituloDaPagina(TEXTOS_DICAS.tituloAba));
  // key: trocar de perfil recomeça do "carregando".
  return <CarregarPerfil key={id} id={id} fontePerfil={fontePerfil} fonte={fonte} />;
}

function CarregarPerfil({
  id,
  fontePerfil,
  fonte,
}: {
  id: string;
  fontePerfil: FontePerfilDono;
  fonte: FonteDicas;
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
            {TEXTOS_DICAS.tentarDeNovo}
          </button>
        </div>
      </div>
    );
  }
  return <Dicas id={id} dados={estado.dados} fonte={fonte} />;
}

const TITULOS_DAS_SECOES: Record<string, string> = {
  ...Object.fromEntries(QUESTIONARIO.secoes.map((s) => [s.id, s.titulo])),
  condicao: TITULO_SECAO_CONDICAO,
};

function tituloDaSecao(secaoNoBanco: string): string {
  const id = secaoDaTela(secaoNoBanco);
  return TITULOS_DAS_SECOES[id] ?? id;
}

type EstadoLista =
  | { tipo: 'carregando' }
  | { tipo: 'sem-permissao' }
  | { tipo: 'erro' }
  | { tipo: 'pronto'; dicas: DicaListada[] };

type Aviso = 'nada' | 'aprovou' | 'recusou' | 'tirou' | 'falhou' | 'sem-permissao';

function Dicas({ id, dados, fonte }: { id: string; dados: DadosPerfilDono; fonte: FonteDicas }) {
  const perfil = useMemo(() => montarPerfil(QUESTIONARIO, dados.respostas), [dados.respostas]);
  const respostas = useMemo(() => respostasAtuais(dados.respostas), [dados.respostas]);
  // Família sem autorização da pessoa não vê nem decide dicas (regra 1): nem pergunta ao banco.
  const bloqueado = dados.modo === 'familia_sem_autorizacao';

  const [estado, setEstado] = useState<EstadoLista>(
    bloqueado ? { tipo: 'sem-permissao' } : { tipo: 'carregando' },
  );
  const [tentativa, setTentativa] = useState(0);
  const [ocupada, setOcupada] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso>('nada');
  const avisoOk = useRef<HTMLParagraphElement>(null);
  const avisoErro = useRef<HTMLParagraphElement>(null);
  const pendentesId = useId();
  const aprovadasId = useId();

  useEffect(() => {
    if (bloqueado) return;
    let vivo = true;
    fonte.listar(id).then(
      (dicas) => vivo && setEstado({ tipo: 'pronto', dicas }),
      (e: unknown) =>
        vivo && setEstado({ tipo: e instanceof ErroSemPermissao ? 'sem-permissao' : 'erro' }),
    );
    return () => {
      vivo = false;
    };
  }, [id, fonte, tentativa, bloqueado]);

  // O botão que a pessoa apertou sai da lista: o foco vai para o aviso, para o teclado não se perder.
  useEffect(() => {
    if (aviso === 'nada') return;
    (aviso === 'falhou' || aviso === 'sem-permissao' ? avisoErro : avisoOk).current?.focus();
  }, [aviso]);

  async function decidir(dica: DicaListada, aprovar: boolean) {
    if (ocupada) return;
    setOcupada(dica.id);
    setAviso('nada');
    try {
      const status = await fonte.decidir(dica.id, aprovar);
      setEstado((atual) =>
        atual.tipo === 'pronto'
          ? {
              tipo: 'pronto',
              dicas: atual.dicas.map((d) => (d.id === dica.id ? { ...d, status } : d)),
            }
          : atual,
      );
      setAviso(aprovar ? 'aprovou' : dica.status === 'aprovada' ? 'tirou' : 'recusou');
    } catch (e) {
      setAviso(e instanceof ErroSemPermissao ? 'sem-permissao' : 'falhou');
    } finally {
      setOcupada(null);
    }
  }

  const pendentes =
    estado.tipo === 'pronto' ? estado.dicas.filter((d) => d.status === 'pendente') : [];
  const aprovadas =
    estado.tipo === 'pronto' ? estado.dicas.filter((d) => d.status === 'aprovada') : [];

  return (
    <PreferenciasApresentacao respostas={respostas} presetLiberado>
      <div className="perfil-pagina dicas-pagina">
        <header className="cabecalho-onda">
          <h1 className="perfil-titulo">{tituloDicasDoDono(perfil.nome)}</h1>
        </header>

        <p className="perfil-apoio">{TEXTOS_DICAS.apoio}</p>

        <p ref={avisoOk} tabIndex={-1} className="dicas-aviso" role="status">
          {aviso === 'aprovou' && TEXTOS_DICAS.aprovou}
          {aviso === 'recusou' && TEXTOS_DICAS.recusou}
          {aviso === 'tirou' && TEXTOS_DICAS.tirou}
        </p>
        {(aviso === 'falhou' || aviso === 'sem-permissao') && (
          <p ref={avisoErro} tabIndex={-1} className="dicas-aviso dicas-aviso-erro" role="alert">
            {aviso === 'falhou' ? TEXTOS_DICAS.naoSalvou : TEXTOS_DICAS.semPermissao}
          </p>
        )}

        {estado.tipo === 'carregando' && (
          <p className="perfil-apoio" role="status">
            {TEXTOS_DICAS.carregando}
          </p>
        )}

        {estado.tipo === 'sem-permissao' && (
          <p className="perfil-bloqueio">{TEXTOS_DICAS.semPermissao}</p>
        )}

        {estado.tipo === 'erro' && (
          <div>
            <p className="perfil-erro" role="alert">
              {TEXTOS_DICAS.erroTitulo} {TEXTOS_DICAS.erroTexto}
            </p>
            <button
              type="button"
              className="botao botao-secundario"
              onClick={() => {
                setEstado({ tipo: 'carregando' });
                setTentativa((n) => n + 1);
              }}
            >
              {TEXTOS_DICAS.tentarDeNovo}
            </button>
          </div>
        )}

        {estado.tipo === 'pronto' && (
          <>
            <section className="dicas-bloco" aria-labelledby={pendentesId}>
              <h2 id={pendentesId} className="dicas-subtitulo">
                {TEXTOS_DICAS.pendentesTitulo}
              </h2>
              {pendentes.length === 0 ? (
                <p className="perfil-apoio">{TEXTOS_DICAS.pendentesVazio}</p>
              ) : (
                <ul className="dicas-lista">
                  {pendentes.map((d) => (
                    <LinhaDeDica key={d.id} dica={d} ocupada={ocupada === d.id}>
                      <button
                        type="button"
                        className="botao botao-principal"
                        aria-label={nomeDecisao(TEXTOS_DICAS.aprovar, d.texto)}
                        aria-disabled={ocupada !== null}
                        onClick={() => void decidir(d, true)}
                      >
                        {ocupada === d.id ? TEXTOS_DICAS.salvando : TEXTOS_DICAS.aprovar}
                      </button>
                      <button
                        type="button"
                        className="botao botao-secundario"
                        aria-label={nomeDecisao(TEXTOS_DICAS.recusar, d.texto)}
                        aria-disabled={ocupada !== null}
                        onClick={() => void decidir(d, false)}
                      >
                        {TEXTOS_DICAS.recusar}
                      </button>
                    </LinhaDeDica>
                  ))}
                </ul>
              )}
            </section>

            <section className="dicas-bloco" aria-labelledby={aprovadasId}>
              <h2 id={aprovadasId} className="dicas-subtitulo">
                {TEXTOS_DICAS.aprovadasTitulo}
              </h2>
              {aprovadas.length === 0 ? (
                <p className="perfil-apoio">{TEXTOS_DICAS.aprovadasVazio}</p>
              ) : (
                <ul className="dicas-lista">
                  {aprovadas.map((d) => (
                    <LinhaDeDica key={d.id} dica={d} ocupada={ocupada === d.id}>
                      <button
                        type="button"
                        className="botao botao-secundario"
                        aria-label={nomeDecisao(TEXTOS_DICAS.tirar, d.texto)}
                        aria-disabled={ocupada !== null}
                        onClick={() => void decidir(d, false)}
                      >
                        {ocupada === d.id ? TEXTOS_DICAS.salvando : TEXTOS_DICAS.tirar}
                      </button>
                    </LinhaDeDica>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        <div className="perfil-acoes">
          <Link className="botao botao-secundario" to={`/perfil/${id}`}>
            {TEXTOS_DICAS.voltarAoPerfil}
          </Link>
        </div>
      </div>
    </PreferenciasApresentacao>
  );
}

function LinhaDeDica({
  dica,
  ocupada,
  children,
}: {
  dica: DicaListada;
  ocupada: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="dicas-item" data-ocupada={ocupada || undefined}>
      <p className="dicas-item-texto">{dica.texto}</p>
      <p className="dicas-item-linha">{textoDaSecao(tituloDaSecao(dica.secaoId))}</p>
      <p className="dicas-item-linha">
        {textoSugeridaPor(dica.papel, formatarData(dica.criadoEm))}
      </p>
      <div className="dicas-item-acoes">{children}</div>
    </li>
  );
}
