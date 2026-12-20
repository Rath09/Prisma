import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { PreferenciasApresentacao } from '../../app/PreferenciasApresentacao';
import { prefsDaApresentacao, usePreferencias } from '../../app/preferencias';
import {
  TEXTOS_INTERFACE,
  textoProgresso,
  textoProgressoAbertura,
} from '../../app/textos-interface';
import { tituloDaPagina, useTituloDaPagina } from '../../app/useTituloDaPagina';
import {
  ADAPTACAO_INICIAL,
  aplicarAdaptacao,
  pararLeituraAutomatica,
  proximaSugestao,
  registrarOuvir,
  registrarTela,
  responderSugestao,
  type EstadoAdaptacao,
  type EventoTela,
} from '../../engine/adaptacao';
import {
  BLOCO_ESSENCIAL,
  BLOCO_MAIS_SOBRE_MIM,
  anteriorNoBloco,
  blocosDoQuestionario,
  contadorDoBloco,
  perguntasDoBloco,
  proximaNoBloco,
} from '../../engine/blocos';
import { avisoAprofundamento } from '../../engine/fluxo';
import { ID_NOME } from '../../engine/perfil';
import type { Pergunta, Questionario, Resposta, Respostas } from '../../engine/tipos';
import type { RascunhoPerfil, RepositorioPerfil } from '../../lib/repositorio';
import {
  Balao,
  BotaoOuvir,
  BotoesNavegacao,
  BotaoFalarNome,
  Escala3,
  GrupoOpcoes,
  Mascote,
  Progresso,
  type PoseMascote,
} from '../../ui';
import {
  ID_CONSENTIMENTO,
  ID_MEIO_AUTORIZACAO,
  SECAO_CRISE,
  VALOR_SEM_CONSENTIMENTO,
  anteriorNaEtapa,
  opcoesDaTela,
  opcoesTexto,
  origemDe,
  passouDeA09,
  perguntaInicial,
  presetLiberadoAoAbrir,
  perguntasDaEtapa,
  proximaNaEtapa,
  respostaNaTela,
  temConteudo,
  textosDaTela,
  type Etapa,
} from './tela';
import { useVozPtBr } from '../../ui/useVozPtBr';
import { TEXTOS_VISUAL } from '../perfil/textos-visual';
import { AvisoCrise } from './AvisoCrise';
import { SugestaoLeitura } from './SugestaoLeitura';
import { nomeMaisSobreMim, textoEstimativa, textoProgressoBloco } from './textos-blocos';
import './questionario.css';
import './blocos.css';

/** O que o fluxo precisa guardar quando o wizard sai de um bloco (para a tela seguinte não reler o banco). */
export interface EstadoAoSair {
  respostas: Respostas;
  perguntaAtual: string | null;
  adaptacao: EstadoAdaptacao;
}

export interface WizardProps {
  questionario: Questionario;
  etapa: Etapa;
  rascunho: RascunhoPerfil;
  repositorio: RepositorioPerfil;
  /** Fim da etapa de abertura (a página leva para o questionário). */
  aoTerminarAbertura?: () => void;
  /** Etapa "questionario": o bloco que este wizard percorre (essencial, mais_sobre_mim, um módulo...). */
  bloco?: string;
  /** Etapa "questionario": a pergunta em que abre; sem ela, a primeira sem resposta do bloco. */
  perguntaInicialId?: string | null;
  /** O bloco acabou (a última pergunta foi respondida, "Não sei" ou "Pular"). */
  aoTerminarBloco?: (estado: EstadoAoSair) => void;
  /** "Voltar" na primeira pergunta de um bloco opcional leva de volta à lista. */
  aoVoltarAoHub?: (estado: EstadoAoSair) => void;
}

type Tela = 'pergunta' | 'pausa' | 'fim' | 'parado';

/**
 * Wizard único da abertura e do questionário: 1 pergunta por tela, salvamento automático a cada
 * toque, Voltar sem perder nada. Quem decide a ordem é o motor (src/engine/fluxo.ts).
 */
export function Wizard({
  questionario: q,
  etapa,
  rascunho,
  repositorio,
  aoTerminarAbertura,
  bloco = BLOCO_ESSENCIAL,
  perguntaInicialId = null,
  aoTerminarBloco,
  aoVoltarAoHub,
}: WizardProps) {
  const [respostas, setRespostas] = useState<Respostas>(rascunho.respostas);
  const [idAtual, setIdAtual] = useState<string | null>(() => {
    if (etapa === 'abertura') {
      return perguntaInicial(q, etapa, rascunho.respostas, rascunho.perguntaAtual)?.id ?? null;
    }
    const doBloco = perguntasDoBloco(q, bloco, rascunho.respostas);
    const pedida = doBloco.find((p) => p.id === perguntaInicialId);
    return (
      pedida?.id ??
      doBloco.find((p) => rascunho.respostas[p.id] === undefined)?.id ??
      doBloco[0]?.id ??
      null
    );
  });
  // Estimativa "Leva uns N minutos" só na primeira vez que o essencial abre (nada respondido ainda).
  const [minutosEssencial] = useState<number | null>(() => {
    if (etapa !== 'questionario' || bloco !== BLOCO_ESSENCIAL) return null;
    const { essencial } = blocosDoQuestionario(q, rascunho.respostas);
    return essencial.respondidas === 0 ? essencial.minutos : null;
  });
  // Rascunho antigo (A09 já respondida, A11–A13 ainda não): o preset já vale desde a abertura.
  const [abriuComPreset] = useState(() => presetLiberadoAoAbrir(q, idAtual, rascunho.respostas));
  const presetLiberado = abriuComPreset || passouDeA09(q, idAtual);
  const [tela, setTela] = useState<Tela>(idAtual === null ? 'fim' : 'pergunta');
  const [erroSalvar, setErroSalvar] = useState(false);
  const [contaPausa, setContaPausa] = useState(0);
  const perfilId = rascunho.id;

  // Camada 3 (S20): o que a pessoa fez nas últimas telas e o que já decidimos com ela.
  const temVoz = useVozPtBr();
  const [historico, setHistorico] = useState<EventoTela[]>(() =>
    idAtual === null ? [] : registrarTela([], idAtual),
  );
  const [adaptacao, setAdaptacao] = useState<EstadoAdaptacao>(
    () => rascunho.adaptacao ?? ADAPTACAO_INICIAL,
  );
  const prefsBase = prefsDaApresentacao(respostas, presetLiberado).prefs;
  // A sugestão só existe no questionário (a abertura já pergunta como a pessoa prefere) e só com voz pt-BR.
  const oferecerLeitura =
    etapa === 'questionario' &&
    temVoz &&
    tela === 'pergunta' &&
    proximaSugestao(historico, aplicarAdaptacao(prefsBase, adaptacao), adaptacao) !== null;

  function decidirLeitura(novo: EstadoAdaptacao) {
    setAdaptacao(novo);
    repositorio.salvarAdaptacao(perfilId, novo).then(
      () => setErroSalvar(false),
      () => setErroSalvar(true),
    );
  }

  /** Troca de pergunta. Quem seguiu adiante sem responder à sugestão disse "agora não": ela não insiste. */
  function irPara(id: string) {
    if (oferecerLeitura) decidirLeitura(responderSugestao(adaptacao, false));
    setHistorico((h) => registrarTela(h, id));
    setIdAtual(id);
  }

  // Posição salva a cada troca de pergunta: recarregar a página volta aqui.
  useEffect(() => {
    if (idAtual === null) return;
    repositorio.salvarPosicao(perfilId, idAtual).then(
      () => setErroSalvar(false),
      () => setErroSalvar(true),
    );
  }, [repositorio, perfilId, idAtual]);

  function gravar(perguntaId: string, resposta: Resposta) {
    setRespostas((r) => ({ ...r, [perguntaId]: resposta }));
    repositorio.salvarResposta(perfilId, perguntaId, resposta).then(
      () => setErroSalvar(false),
      () => setErroSalvar(true),
    );
  }

  const pergunta = idAtual === null ? null : (q.perguntas.find((p) => p.id === idAtual) ?? null);

  function estadoAoSair(novas: Respostas, perguntaAtual: string | null): EstadoAoSair {
    return { respostas: novas, perguntaAtual, adaptacao };
  }

  function proximaDe(id: string, novas: Respostas): Pergunta | null {
    return etapa === 'abertura'
      ? proximaNaEtapa(q, etapa, id, novas)
      : proximaNoBloco(q, bloco, id, novas);
  }

  function anteriorDe(id: string): Pergunta | null {
    return etapa === 'abertura'
      ? anteriorNaEtapa(q, etapa, id, respostas)
      : anteriorNoBloco(q, bloco, id, respostas);
  }

  /** Primeira pergunta de um bloco opcional: "Voltar" leva à lista de blocos. */
  const voltaAoHub = etapa === 'questionario' && bloco !== BLOCO_ESSENCIAL && !!aoVoltarAoHub;

  function avancar(de: Pergunta, novas: Respostas) {
    const prox = proximaDe(de.id, novas);
    if (!prox) {
      if (etapa === 'abertura') aoTerminarAbertura?.();
      else if (aoTerminarBloco) aoTerminarBloco(estadoAoSair(novas, de.id));
      else setTela('fim');
      return;
    }
    irPara(prox.id);
    if (etapa === 'questionario' && de.conta_no_contador) {
      const n = contaPausa + 1;
      setContaPausa(n);
      const pausa = prefsDaApresentacao(novas, true).prefs.pausaACada;
      if (pausa && n % pausa === 0) {
        setTela('pausa');
        return;
      }
    }
    setTela('pergunta');
  }

  function responder(de: Pergunta, resposta: Resposta) {
    gravar(de.id, resposta);
    const novas = { ...respostas, [de.id]: resposta };
    if (de.id === ID_CONSENTIMENTO && resposta.valores[0] === VALOR_SEM_CONSENTIMENTO) {
      // "Agora não": encerra sem guardar nada (LGPD art. 14).
      repositorio.apagar(perfilId).catch(() => setErroSalvar(true));
      setTela('parado');
      return;
    }
    avancar(de, novas);
  }

  function voltar(de: Pergunta) {
    const ant = anteriorDe(de.id);
    if (ant) {
      irPara(ant.id);
      setTela('pergunta');
    } else if (voltaAoHub) {
      aoVoltarAoHub?.(estadoAoSair(respostas, de.id));
    }
  }

  return (
    <PreferenciasApresentacao
      respostas={respostas}
      presetLiberado={presetLiberado}
      adaptacao={adaptacao}
    >
      {tela === 'pergunta' && pergunta && (
        <TelaPergunta
          key={pergunta.id}
          questionario={q}
          etapa={etapa}
          bloco={bloco}
          estimativaMinutos={
            minutosEssencial !== null &&
            pergunta.id === perguntasDoBloco(q, bloco, respostas)[0]?.id
              ? minutosEssencial
              : null
          }
          pergunta={pergunta}
          respostas={respostas}
          erroSalvar={erroSalvar}
          presetLiberado={presetLiberado}
          podeVoltar={anteriorDe(pergunta.id) !== null || voltaAoHub}
          aoMudar={(r) => gravar(pergunta.id, r)}
          aoResponder={(r) => responder(pergunta, r)}
          aoVoltar={() => voltar(pergunta)}
          oferecerLeitura={oferecerLeitura}
          leituraSozinha={
            adaptacao.sugestaoLeitura === 'aceita' && adaptacao.leituraAutomatica === true
          }
          aoUsarOuvir={() => setHistorico((h) => registrarOuvir(h, pergunta.id))}
          aoAceitarLeitura={() => decidirLeitura(responderSugestao(adaptacao, true))}
          aoRecusarLeitura={() => decidirLeitura(responderSugestao(adaptacao, false))}
          aoPararLeitura={() => decidirLeitura(pararLeituraAutomatica(adaptacao))}
        />
      )}
      {tela === 'pausa' && (
        <TelaMensagem
          titulo={TEXTOS_INTERFACE.pausaTitulo}
          texto={TEXTOS_INTERFACE.pausaTexto}
          pose="relaxando"
          aoContinuar={() => setTela('pergunta')}
          podePararDepois
        />
      )}
      {tela === 'fim' && (
        <TelaMensagem
          titulo={TEXTOS_INTERFACE.fimTitulo}
          texto={TEXTOS_INTERFACE.fimTexto}
          pose="comemorando"
          aoVoltar={pergunta ? () => setTela('pergunta') : undefined}
          perfilParaVer={etapa === 'questionario' ? perfilId : undefined}
        />
      )}
      {tela === 'parado' && (
        <TelaMensagem
          titulo={TEXTOS_INTERFACE.paradoTitulo}
          texto={TEXTOS_INTERFACE.paradoTexto}
          pose="pensativo"
        />
      )}
    </PreferenciasApresentacao>
  );
}

// ---------------------------------------------------------------- tela de pergunta

interface TelaPerguntaProps {
  questionario: Questionario;
  etapa: Etapa;
  /** Bloco que o wizard percorre (o contador "X de N" conta só ele). */
  bloco: string;
  /** Essencial recém-aberto: "Leva uns N minutos. Dá para parar e voltar." */
  estimativaMinutos: number | null;
  pergunta: Pergunta;
  respostas: Respostas;
  erroSalvar: boolean;
  /** O preset (faixa e condições) já vale: sem ele, A11–A13 não vêm pré-marcadas. */
  presetLiberado: boolean;
  podeVoltar: boolean;
  /** Toque numa opção ou texto digitado: grava na hora (sem avançar). */
  aoMudar: (r: Resposta) => void;
  /** Continuar, Não sei ou Pular: grava e avança. */
  aoResponder: (r: Resposta) => void;
  aoVoltar: () => void;
  /** Camada 3: a sugestão "ler sozinho" está na tela? */
  oferecerLeitura: boolean;
  /** A pessoa aceitou e a leitura sozinha está ligada (aparece o botão para parar). */
  leituraSozinha: boolean;
  /** A pessoa tocou em "Ouvir" e a leitura começou. */
  aoUsarOuvir: () => void;
  aoAceitarLeitura: () => void;
  aoRecusarLeitura: () => void;
  aoPararLeitura: () => void;
}

function TelaPergunta({
  questionario: q,
  etapa,
  bloco,
  estimativaMinutos,
  pergunta,
  respostas,
  erroSalvar,
  presetLiberado,
  podeVoltar,
  aoMudar,
  aoResponder,
  aoVoltar,
  oferecerLeitura,
  leituraSozinha,
  aoUsarOuvir,
  aoAceitarLeitura,
  aoRecusarLeitura,
  aoPararLeitura,
}: TelaPerguntaProps) {
  const { prefs } = usePreferencias();
  const [aviso, setAviso] = useState<string | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const caixaAviso = useRef<HTMLDivElement>(null);
  const ids = useId();

  // Pergunta nova (a tela é recriada por `key`): o foco vai para o título.
  useEffect(() => {
    titulo.current?.focus();
  }, []);
  useEffect(() => {
    if (aviso) caixaAviso.current?.focus();
  }, [aviso]);

  useTituloDaPagina(tituloDaPagina(assuntoDaAba(q, etapa, bloco, pergunta, respostas)));

  const ot = opcoesTexto(respostas, prefs);
  const textos = textosDaTela(pergunta, ot);
  const opcoes = opcoesDaTela(pergunta, respostas, ot);
  const mostrada = respostaNaTela(pergunta, respostas[pergunta.id], prefs, presetLiberado);
  const podeNaoSei = pergunta.permite_nao_sei !== false;
  const podePular = pergunta.permite_pular !== false;
  const apoio =
    textos.apoio ?? (pergunta.id === ID_MEIO_AUTORIZACAO ? TEXTOS_INTERFACE.avisoSemNaoSei : null);
  const idApoio = apoio ? `${ids}-apoio` : undefined;

  function mudar(r: Resposta) {
    setAviso(null);
    aoMudar(r);
  }

  function continuar() {
    if (temConteudo(mostrada)) aoResponder(mostrada);
  }

  function semResposta() {
    if (podeNaoSei && podePular) setAviso(TEXTOS_INTERFACE.semResposta);
    else if (podeNaoSei) setAviso(TEXTOS_INTERFACE.semRespostaNaoSei);
    else if (podePular) setAviso(TEXTOS_INTERFACE.semRespostaPular);
    else setAviso(TEXTOS_INTERFACE.semRespostaObrigatoria);
  }

  // Grade de 2 colunas só quando a pergunta de fato mostra figuras (modo figuras, pictogramas ligados).
  const grade =
    prefs.modoLeitura === 'figuras' &&
    prefs.pictogramas !== 'nenhuma' &&
    opcoes.some((o) => !!o.pictograma);

  return (
    <div className="pergunta pergunta-app">
      {/* Cabeçalho fixo no alto: "Parar e continuar depois" (X) e a barra de progresso. */}
      <header className="pergunta-cabeca">
        <BotaoFechar />
        <ProgressoDaPergunta
          questionario={q}
          etapa={etapa}
          bloco={bloco}
          pergunta={pergunta}
          respostas={respostas}
        />
      </header>
      <div className="pergunta-corpo">
        {estimativaMinutos !== null && (
          <p className="bloco-estimativa">{textoEstimativa(estimativaMinutos)}</p>
        )}
        {/* O título da pergunta é a fala do esquilo pensativo; o "Ouvir" fica dentro do balão. */}
        <Balao pose="pensativo">
          <h1 className="pergunta-titulo" tabIndex={-1} ref={titulo} id={`${ids}-titulo`}>
            {textos.titulo}
          </h1>
          <BotaoOuvir texto={textos.titulo} lerAoAbrir={prefs.ouvirAuto} aoComecar={aoUsarOuvir} />
        </Balao>
        {apoio && (
          <p className="pergunta-apoio" id={idApoio}>
            {apoio}
          </p>
        )}
        <SugestaoLeitura
          oferecer={oferecerLeitura}
          leituraSozinha={leituraSozinha}
          aoAceitar={aoAceitarLeitura}
          aoRecusar={aoRecusarLeitura}
          aoParar={aoPararLeitura}
          aoFocarPergunta={() => titulo.current?.focus()}
        />

        {pergunta.secao === SECAO_CRISE && <AvisoCrise />}

        {aviso && (
          <div className="pergunta-aviso" role="alert" tabIndex={-1} ref={caixaAviso}>
            <span className="pergunta-aviso-icone" aria-hidden="true">
              !
            </span>
            <span>{aviso}</span>
          </div>
        )}

        {(pergunta.tipo === 'unica' || pergunta.tipo === 'multipla') && (
          <GrupoOpcoes
            tipo={pergunta.tipo}
            legenda={textos.titulo}
            opcoes={opcoes}
            valores={mostrada.valores}
            grade={grade}
            aoMudar={(valores) => mudar({ ...mostrada, valores })}
            descritoPor={idApoio}
          />
        )}
        {pergunta.tipo === 'escala3' && (
          <Escala3
            legenda={textos.titulo}
            opcoes={opcoes}
            valor={mostrada.valores[0] ?? null}
            aoMudar={(v) => mudar({ ...mostrada, valores: [v] })}
            descritoPor={idApoio}
          />
        )}
        {pergunta.tipo === 'texto_curto' && (
          <div className="campo-texto">
            {(pergunta.linhas ?? 1) > 1 ? (
              <textarea
                className="campo-texto-entrada campo-texto-area"
                rows={pergunta.linhas}
                aria-labelledby={`${ids}-titulo`}
                aria-describedby={idApoio}
                value={mostrada.texto_outro ?? ''}
                onChange={(e) => mudar({ valores: [], texto_outro: e.target.value })}
              />
            ) : (
              <input
                className="campo-texto-entrada"
                type="text"
                aria-labelledby={`${ids}-titulo`}
                aria-describedby={idApoio}
                value={mostrada.texto_outro ?? ''}
                onChange={(e) => mudar({ valores: [], texto_outro: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') (temConteudo(mostrada) ? continuar : semResposta)();
                }}
              />
            )}
            {pergunta.id === ID_NOME && (
              <BotaoFalarNome
                idApoio={`${ids}-falar-apoio`}
                aoTexto={(texto) => mudar({ valores: [], texto_outro: texto })}
              />
            )}
          </div>
        )}
        {pergunta.permite_outro && pergunta.tipo !== 'texto_curto' && (
          <label className="campo-texto">
            <span className="campo-texto-rotulo">{TEXTOS_INTERFACE.campoOutro}</span>
            <input
              className="campo-texto-entrada"
              type="text"
              value={mostrada.texto_outro ?? ''}
              onChange={(e) => mudar({ ...mostrada, texto_outro: e.target.value })}
            />
          </label>
        )}
        {/* Fora do rodapé fixo (S46): a frase não ocupa altura da faixa que acompanha a tela. */}
        <p className="pergunta-salvo" role="status">
          {erroSalvar ? TEXTOS_INTERFACE.naoSalvou : TEXTOS_INTERFACE.salvoSozinho}
        </p>
      </div>

      {/* Rodapé fixo embaixo: Voltar / Não sei / Pular e, embaixo, Continuar. */}
      <footer className="pergunta-rodape">
        <BotoesNavegacao
          podeVoltar={podeVoltar}
          podeNaoSei={podeNaoSei}
          podePular={podePular}
          aoVoltar={aoVoltar}
          aoNaoSei={() => aoResponder({ valores: [], nao_sei: true })}
          aoPular={() => aoResponder({ valores: [], pulou: true })}
          aoContinuar={continuar}
          escolhido={
            respostas[pergunta.id]?.nao_sei
              ? 'naoSei'
              : respostas[pergunta.id]?.pulou
                ? 'pular'
                : null
          }
          continuarSemResposta={!temConteudo(mostrada)}
          aoContinuarSemResposta={semResposta}
        />
      </footer>
    </div>
  );
}

/**
 * Saída clara para quem se sentir sobrecarregado: as respostas já estão salvas (salvamento
 * automático) e a posição também, então basta ir para "Meus perfis" com o aviso de que está tudo salvo.
 */
function usePararDepois() {
  const navegar = useNavigate();
  return () => navegar('/perfis', { state: { parado: true } });
}

/** "Parar e continuar depois" como X no cabeçalho da pergunta: só o desenho; o nome vem do texto. */
function BotaoFechar() {
  const parar = usePararDepois();
  return (
    <button
      type="button"
      className="pergunta-fechar"
      aria-label={TEXTOS_INTERFACE.pararDepois}
      onClick={parar}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      >
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
      {/* Texto visível para quem enxerga; o nome acessível inteiro é o aria-label (não duplica). */}
      <span className="pergunta-fechar-texto" aria-hidden="true">
        {TEXTOS_VISUAL.pausar}
      </span>
    </button>
  );
}

/** Mesma saída em botão com texto, para as telas de mensagem (pausa), que não têm cabeçalho. */
function BotaoPararDepois() {
  const parar = usePararDepois();
  return (
    <div className="pergunta-parar">
      <button type="button" className="botao botao-secundario" onClick={parar}>
        {TEXTOS_INTERFACE.pararDepois}
      </button>
    </div>
  );
}

/** Nome do bloco na tela: "Mais sobre mim" vem da interface; os módulos, do título da seção no JSON. */
function nomeDoBloco(q: Questionario, bloco: string, respostas: Respostas): string {
  if (bloco === BLOCO_MAIS_SOBRE_MIM) {
    return nomeMaisSobreMim(origemDe(respostas), respostas[ID_NOME]?.texto_outro?.trim() || null);
  }
  return q.secoes.find((s) => s.id === bloco)?.titulo ?? TEXTOS_INTERFACE.abaQuestionario;
}

/** Texto do contador do bloco: no essencial "Pergunta 3 de 8", nos outros "Trabalho: 2 de 4". */
function textoDoContador(
  q: Questionario,
  bloco: string,
  posicao: number,
  total: number,
  respostas: Respostas,
): string {
  return bloco === BLOCO_ESSENCIAL
    ? textoProgresso(posicao, total)
    : textoProgressoBloco(nomeDoBloco(q, bloco, respostas), posicao, total);
}

/** O assunto do título da aba: "Antes de começar", "Pergunta 3 de 8" ou "Trabalho: 2 de 4" (o mesmo da tela). */
function assuntoDaAba(
  q: Questionario,
  etapa: Etapa,
  bloco: string,
  pergunta: Pergunta,
  respostas: Respostas,
): string {
  if (etapa === 'abertura') return TEXTOS_INTERFACE.abaAbertura;
  const aviso = avisoAprofundamento(pergunta);
  if (aviso) return aviso;
  const c = contadorDoBloco(q, bloco, pergunta.id, respostas);
  return c.posicao === null
    ? TEXTOS_INTERFACE.abaQuestionario
    : textoDoContador(q, bloco, c.posicao, c.total, respostas);
}

function ProgressoDaPergunta({
  questionario: q,
  etapa,
  bloco,
  pergunta,
  respostas,
}: {
  questionario: Questionario;
  etapa: Etapa;
  bloco: string;
  pergunta: Pergunta;
  respostas: Respostas;
}) {
  if (etapa === 'abertura') {
    const lista = perguntasDaEtapa(q, 'abertura', respostas);
    const x = lista.findIndex((p) => p.id === pergunta.id) + 1;
    return (
      <Progresso
        posicao={null}
        total={null}
        textoSemNumero={textoProgressoAbertura(x, lista.length)}
        barraDe={{ posicao: x, total: lista.length }}
      />
    );
  }
  const c = contadorDoBloco(q, bloco, pergunta.id, respostas);
  const aviso = avisoAprofundamento(pergunta);
  if (aviso) {
    // Aprofundamento: a barra fica onde a pergunta de que ele parte a deixou.
    const mae = pergunta.aprofundamento_de
      ? contadorDoBloco(q, bloco, pergunta.aprofundamento_de, respostas).posicao
      : null;
    return (
      <Progresso
        posicao={null}
        total={null}
        textoSemNumero={aviso}
        barraDe={mae === null ? undefined : { posicao: mae, total: c.total }}
      />
    );
  }
  if (c.posicao === null) return <Progresso posicao={null} total={null} />;
  if (bloco === BLOCO_ESSENCIAL) return <Progresso posicao={c.posicao} total={c.total} />;
  return (
    <Progresso
      posicao={null}
      total={null}
      textoSemNumero={textoDoContador(q, bloco, c.posicao, c.total, respostas)}
      barraDe={{ posicao: c.posicao, total: c.total }}
    />
  );
}

// ---------------------------------------------------------------- pausa, fim, parado

function TelaMensagem({
  titulo,
  texto,
  pose,
  aoContinuar,
  aoVoltar,
  perfilParaVer,
  podePararDepois = false,
}: {
  titulo: string;
  texto: string;
  /** Pose do esquilo ao lado do título (D21). */
  pose?: PoseMascote;
  aoContinuar?: () => void;
  aoVoltar?: () => void;
  /** Mostra "Parar e continuar depois" (tela de pausa). */
  podePararDepois?: boolean;
  /** Fim do questionário: o caminho principal é abrir `/perfil/:id`. */
  perfilParaVer?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div className="pergunta">
      <div className="mascote-linha">
        {pose && <Mascote pose={pose} tamanho={120} />}
        <div>
          <h1 className="pergunta-titulo" tabIndex={-1} ref={ref}>
            {titulo}
          </h1>
          <p className="pergunta-apoio">{texto}</p>
        </div>
      </div>
      {aoContinuar ? (
        <BotoesNavegacao
          podeVoltar={false}
          podeNaoSei={false}
          podePular={false}
          aoVoltar={nada}
          aoNaoSei={nada}
          aoPular={nada}
          aoContinuar={aoContinuar}
        />
      ) : (
        <div className={perfilParaVer ? 'pergunta-acoes fim-acoes' : 'pergunta-acoes'}>
          {aoVoltar && (
            <button type="button" className="botao botao-secundario acao-voltar" onClick={aoVoltar}>
              <span aria-hidden="true">←</span> {TEXTOS_INTERFACE.voltar}
            </button>
          )}
          <Link
            className={perfilParaVer ? 'botao botao-secundario' : 'botao botao-principal'}
            to="/"
          >
            {TEXTOS_INTERFACE.irParaInicio}
          </Link>
          {perfilParaVer && (
            <Link className="botao botao-principal" to={`/perfil/${perfilParaVer}`}>
              {TEXTOS_INTERFACE.verMeuPerfil}
            </Link>
          )}
        </div>
      )}
      {podePararDepois && <BotaoPararDepois />}
    </div>
  );
}

function nada() {}
