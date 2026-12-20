import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useParams } from 'react-router';
import { ID_SECAO_CONDICAO } from '../../engine/perfil';
import { tituloDaPagina, useTituloDaPagina } from '../../app/useTituloDaPagina';
import { Balao, Carregando, Mascote, useCarregando } from '../../ui';
import { BotaoCrise, secaoDeCrise } from '../crise';
import { CartaoApresentacao } from '../perfil/CartaoApresentacao';
import { souAssim } from '../perfil/cabecalho';
import { CabecalhoPerfil } from '../perfil/CabecalhoPerfil';
import { DicasAprovadas } from '../dicas/DicasAprovadas';
import { SugerirDica } from '../dicas/SugerirDica';
import { formatarData } from '../perfil/formatar';
import { SecaoPerfil } from '../perfil/SecaoPerfil';
import { TEXTOS_VISUAL } from '../perfil/textos-visual';
import { QUESTIONARIO } from '../questionario/dados';
import type { FonteConvidado, RetornoVerPerfil } from './dados';
import { fonteConvidado } from './fonte';
import { montarPerfilDoConvidado } from './montar';
import { TEXTOS_CONVIDADO, assuntoDaAba, nomeDoPapel, textoApresentacao } from './textos-convidado';
import './convidado.css';

type Estado =
  { tipo: 'carregando' } | { tipo: 'erro' } | { tipo: 'pronto'; retorno: RetornoVerPerfil };

export interface ConvidadoPaginaProps {
  /** De onde vêm os dados. Padrão: a RPC `ver_perfil`; testes e a página de exemplo passam a deles. */
  fonte?: FonteConvidado;
}

/**
 * /v/:token — o que o convidado (sem conta) vê: só as seções que o acesso libera, com os selos de
 * origem, a data de revisão e os rodapés de ajuda (que vêm do Layout). A única chamada ao banco é a
 * RPC `ver_perfil`. Link inativo ou inválido: "Este link não está mais ativo", sem dizer o motivo.
 */
export function ConvidadoPagina({ fonte = fonteConvidado }: ConvidadoPaginaProps) {
  const { token = '' } = useParams();
  // key: outro link recomeça do "carregando".
  return <CarregarConvidado key={token} token={token} fonte={fonte} />;
}

/** O link tem o token na URL: nada de buscador guardar a página nem de mandar o endereço adiante. */
function useProtegerLink() {
  useEffect(() => {
    const pares: [string, string][] = [
      ['robots', 'noindex, nofollow'],
      ['referrer', 'no-referrer'],
    ];
    const metas = pares.map(([name, content]) => {
      const meta = document.createElement('meta');
      meta.name = name;
      meta.content = content;
      document.head.appendChild(meta);
      return meta;
    });
    return () => metas.forEach((m) => m.remove());
  }, []);
}

function CarregarConvidado({ token, fonte }: { token: string; fonte: FonteConvidado }) {
  useProtegerLink();
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' });
  const [tentativa, setTentativa] = useState(0);
  const mostrarCarregando = useCarregando(estado.tipo === 'carregando');
  // Cada chamada a `ver_perfil` conta como uma visualização no banco. Guardar a promessa por
  // tentativa evita contar duas vezes quando o React (modo de desenvolvimento) monta o efeito de novo.
  const pedido = useRef<{ chave: string; promessa: Promise<RetornoVerPerfil> } | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const chave = `${token}#${tentativa}`;
    if (pedido.current?.chave !== chave) {
      pedido.current = { chave, promessa: fonte.verPerfil(token) };
    }
    let vivo = true;
    pedido.current.promessa.then(
      (retorno) => vivo && setEstado({ tipo: 'pronto', retorno }),
      () => vivo && setEstado({ tipo: 'erro' }),
    );
    return () => {
      vivo = false;
    };
  }, [token, fonte, tentativa]);

  // Depois de "Tentar de novo" o botão some: o foco vai para o título, para o teclado não se perder.
  useEffect(() => {
    if (tentativa > 0 && estado.tipo !== 'carregando') titulo.current?.focus();
  }, [tentativa, estado.tipo]);

  const perfil = useMemo(
    () => (estado.tipo === 'pronto' ? montarPerfilDoConvidado(QUESTIONARIO, estado.retorno) : null),
    [estado],
  );

  const aindaCarregando = mostrarCarregando || estado.tipo === 'carregando';
  const situacao = aindaCarregando
    ? 'carregando'
    : estado.tipo === 'erro'
      ? 'erro'
      : perfil
        ? 'ativo'
        : 'inativo';
  useTituloDaPagina(tituloDaPagina(assuntoDaAba(situacao, perfil?.nome ?? null)));

  if (aindaCarregando) return <Carregando />;

  if (estado.tipo === 'erro') {
    return (
      <div className="convidado-pagina">
        <div className="mascote-linha">
          <Mascote pose="pensativo" tamanho={96} />
          <div>
            <h1 className="convidado-titulo" ref={titulo} tabIndex={-1}>
              {TEXTOS_CONVIDADO.erroTitulo}
            </h1>
            <p className="convidado-apoio" role="alert">
              {TEXTOS_CONVIDADO.erroTexto}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="botao botao-principal"
          onClick={() => {
            setEstado({ tipo: 'carregando' });
            setTentativa((n) => n + 1);
          }}
        >
          {TEXTOS_CONVIDADO.tentarDeNovo}
        </button>
      </div>
    );
  }

  if (!perfil) {
    return (
      <div className="convidado-pagina">
        <div className="mascote-linha">
          <Mascote pose="pensativo" tamanho={96} />
          <div>
            <h1 className="convidado-titulo" ref={titulo} tabIndex={-1}>
              {TEXTOS_CONVIDADO.inativoTitulo}
            </h1>
            <p className="convidado-apoio">{TEXTOS_CONVIDADO.inativoTexto}</p>
          </div>
        </div>
      </div>
    );
  }

  const revisao = perfil.ultimaRevisao ? formatarData(perfil.ultimaRevisao) : '';

  return (
    <div className="convidado-pagina">
      <CabecalhoPerfil
        nome={perfil.nome}
        tituloSemNome={TEXTOS_CONVIDADO.tituloSemNome}
        avatar={perfil.avatar}
        souAssim={souAssim(perfil.secoes)}
        tituloRef={titulo}
        contexto={
          revisao ? (
            <>
              <span>{TEXTOS_CONVIDADO.ultimaRevisao}</span>:{' '}
              <time dateTime={perfil.ultimaRevisao ?? undefined}>{revisao}</time>
            </>
          ) : null
        }
      >
        {/* "Liberado para [papel]": selo escuro (texto + forma, nunca só cor). */}
        <dl className="convidado-fatos">
          <div className="convidado-fato">
            <dt>{TEXTOS_CONVIDADO.liberadoPara}</dt>
            <dd className="convidado-papel">{nomeDoPapel(perfil.papel)}</dd>
          </div>
        </dl>
        <p className="convidado-apresentacao">{textoApresentacao(perfil.nome)}</p>
      </CabecalhoPerfil>

      {/* Cartão curto (D32): só com as seções liberadas; sem o núcleo liberado, não aparece. O botão
          "Em caso de crise" (S51, D33) só existe se a seção `crise` veio liberada e tem resposta. */}
      <CartaoApresentacao
        secoes={perfil.secoes}
        nome={perfil.nome}
        acaoCrise={
          secaoDeCrise(perfil.secoes) ? (
            <BotaoCrise secoes={perfil.secoes} nome={perfil.nome} />
          ) : undefined
        }
      />

      <section className="convidado-como" aria-labelledby="convidado-como-titulo">
        <Balao pose="relaxando">
          <h2 id="convidado-como-titulo" className="convidado-como-titulo">
            {TEXTOS_CONVIDADO.comoLerTitulo}
          </h2>
          <p className="convidado-como-texto">{TEXTOS_CONVIDADO.comoLerPartes}</p>
        </Balao>
        {/* Legenda dos selos: a forma (círculo ou losango) e o texto dizem a origem, nunca só a cor. */}
        <ul className="convidado-legenda">
          <li data-origem="pessoa">{TEXTOS_VISUAL.legendaSemSelo}</li>
          <li data-origem="pessoa">{TEXTOS_VISUAL.legendaComApoio}</li>
          <li data-origem="familia">{TEXTOS_VISUAL.legendaFamiliaDiz}</li>
        </ul>
        <p className="convidado-como-parar">{TEXTOS_CONVIDADO.comoLerParar}</p>
      </section>

      {perfil.secoes.length === 0 ? (
        <section className="convidado-vazio">
          <h2 className="convidado-vazio-titulo">{TEXTOS_CONVIDADO.vazioTitulo}</h2>
          <p>{TEXTOS_CONVIDADO.vazioTexto}</p>
        </section>
      ) : (
        <PerfilCompleto>
          {perfil.secoes.map((secao) => (
            <SecaoPerfil
              key={secao.id}
              secao={secao}
              revisadoEm={perfil.revisoes[secao.id]}
              nota={secao.id === ID_SECAO_CONDICAO ? TEXTOS_CONVIDADO.condicaoNota : undefined}
            >
              <DicasAprovadas dicas={perfil.dicas[secao.id] ?? []} />
              {/* A condição não é lugar de estratégia: a dica vai nas outras seções. */}
              {secao.id !== ID_SECAO_CONDICAO && (
                <SugerirDica
                  tituloDaSecao={secao.titulo}
                  enviar={(texto) => fonte.sugerirDica(token, secao.id, texto)}
                />
              )}
            </SecaoPerfil>
          ))}
        </PerfilCompleto>
      )}
    </div>
  );
}

/**
 * "Ver perfil completo": as seções inteiras ficam recolhidas atrás de um botão (aria-expanded),
 * fechado por padrão. O conteúdo continua montado, só escondido (`hidden`): quem já escreveu uma
 * dica não perde o texto ao fechar, e o teclado e o leitor de tela pulam o que está escondido.
 */
function PerfilCompleto({ children }: { children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const painel = useId();
  return (
    <div className="convidado-completo">
      <button
        type="button"
        className="botao botao-secundario convidado-completo-botao"
        aria-expanded={aberto}
        aria-controls={painel}
        onClick={() => setAberto((a) => !a)}
      >
        <svg
          className="convidado-completo-seta"
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
        {TEXTOS_CONVIDADO.perfilCompleto}
      </button>
      <div id={painel} className="convidado-completo-painel" hidden={!aberto}>
        {children}
      </div>
    </div>
  );
}
