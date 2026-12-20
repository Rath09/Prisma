import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { AcaoNoTopo } from '../../app/AcaoNoTopo';
import { AvisoDemonstracao } from '../../app/Avisos';
import { PreferenciasApresentacao } from '../../app/PreferenciasApresentacao';
import { TEXTOS_INTERFACE } from '../../app/textos-interface';
import { tituloDaPagina, useTituloDaPagina } from '../../app/useTituloDaPagina';
import { ID_SECAO_CONDICAO, montarPerfil, respostasAtuais } from '../../engine/perfil';
import { QUESTIONARIO } from '../questionario/dados';
import { BotaoCrise } from '../crise';
import { aprovadasPorSecao, type DicaListada, type FonteDicas } from '../dicas/dados';
import { DicasAprovadas } from '../dicas/DicasAprovadas';
import { fonteDicas as fonteDicasPadrao } from '../dicas/fonte';
import { textoLinkDicas } from '../dicas/textos-dicas';
import { TEXTOS_COMUNICAR } from '../comunicar/textos-comunicar';
import type { DadosPerfilDono, FontePerfilDono } from './dados';
import { fontePerfilDono } from './fonte';
import { formatarData } from './formatar';
import { AVATAR_PADRAO } from '../../lib/avatar';
import { Carregando, Mascote, useCarregando } from '../../ui';
import { CartaoApresentacao } from './CartaoApresentacao';
import { linhaDeContexto, souAssim } from './cabecalho';
import { CabecalhoPerfil } from './CabecalhoPerfil';
import { SecaoPerfil } from './SecaoPerfil';
import { secoesComRespostaNova } from './revisao';
import {
  TEXTOS_PERFIL,
  textoAprovadoEm,
  textoRevisadoEm,
  textoSecoesNovas,
  tituloDoPerfil,
} from './textos-perfil';
import { TEXTOS_VISUAL } from './textos-visual';
import './perfil.css';

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'erro' }
  | { tipo: 'nao-encontrado' }
  | { tipo: 'pronto'; dados: DadosPerfilDono };

export interface PerfilPaginaProps {
  /** De onde vêm os dados. Padrão: a fonte do app; testes e a página de exemplo passam a deles. */
  fonte?: FontePerfilDono;
  /** De onde vêm as dicas que funcionaram (S21b). Padrão: as RPCs do banco. */
  fonteDicas?: FonteDicas;
}

/** /perfil/:id — o perfil do dono: seções com selos de origem, revisão e os caminhos seguintes. */
export function PerfilPagina({
  fonte = fontePerfilDono,
  fonteDicas: dicas = fonteDicasPadrao,
}: PerfilPaginaProps) {
  const { id = '' } = useParams();
  // key: trocar de perfil recomeça do "carregando".
  return <CarregarPerfil key={id} id={id} fonte={fonte} fonteDicas={dicas} />;
}

function CarregarPerfil({
  id,
  fonte,
  fonteDicas,
}: {
  id: string;
  fonte: FontePerfilDono;
  fonteDicas: FonteDicas;
}) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' });
  const [tentativa, setTentativa] = useState(0);
  const mostrarCarregando = useCarregando(estado.tipo === 'carregando');

  useEffect(() => {
    let vivo = true;
    fonte.carregar(id).then(
      (dados) => vivo && setEstado(dados ? { tipo: 'pronto', dados } : { tipo: 'nao-encontrado' }),
      () => vivo && setEstado({ tipo: 'erro' }),
    );
    return () => {
      vivo = false;
    };
  }, [id, fonte, tentativa]);

  function tentarDeNovo() {
    setEstado({ tipo: 'carregando' });
    setTentativa((n) => n + 1);
  }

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
          <button type="button" className="botao botao-principal" onClick={tentarDeNovo}>
            {TEXTOS_PERFIL.tentarDeNovo}
          </button>
        </div>
      </div>
    );
  }
  return <PerfilDoDono id={id} dados={estado.dados} fonte={fonte} fonteDicas={fonteDicas} />;
}

function PerfilDoDono({
  id,
  dados,
  fonte,
  fonteDicas,
}: {
  id: string;
  dados: DadosPerfilDono;
  fonte: FontePerfilDono;
  fonteDicas: FonteDicas;
}) {
  const [aprovadoEm, setAprovadoEm] = useState<string | null>(dados.aprovadoEm);
  // Datas por seção que vieram do banco. Ao marcar "Está tudo certo" todas passam a valer a nova
  // data, então elas deixam de servir: o que a pessoa acabou de ver está revisado.
  const [revisoes, setRevisoes] = useState(dados.revisoes);
  const [revisouAgora, setRevisouAgora] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const avisoAprovado = useRef<HTMLParagraphElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const bloqueado = dados.modo === 'familia_sem_autorizacao';

  // Dicas que funcionaram (regra 10). Família sem autorização da pessoa não as vê (o banco também
  // recusa); qualquer falha aqui só deixa o perfil sem o link e sem as dicas, nunca quebra a tela.
  const [dicas, setDicas] = useState<DicaListada[]>([]);
  useEffect(() => {
    if (bloqueado) return;
    let vivo = true;
    fonteDicas.listar(id).then(
      (lista) => vivo && setDicas(lista),
      () => undefined,
    );
    return () => {
      vivo = false;
    };
  }, [id, fonteDicas, bloqueado]);
  const pendentes = dicas.filter((d) => d.status === 'pendente').length;
  const dicasAprovadas = useMemo(() => aprovadasPorSecao(dicas), [dicas]);

  // Montagem e preferências vêm do motor; a tela só desenha. Respostas estáveis: o modo da pessoa
  // (figuras, ouvir, fonte grande) não pisca a cada render.
  const perfil = useMemo(() => montarPerfil(QUESTIONARIO, dados.respostas), [dados.respostas]);
  const respostas = useMemo(() => respostasAtuais(dados.respostas), [dados.respostas]);

  const aprovar = useCallback(async () => {
    setSalvando(true);
    setFalhou(false);
    try {
      const r = await fonte.aprovar(
        id,
        perfil.secoes.map((s) => s.id),
      );
      setAprovadoEm(r.aprovadoEm);
      setRevisoes(undefined);
      setRevisouAgora(true);
    } catch {
      setFalhou(true);
    } finally {
      setSalvando(false);
    }
  }, [fonte, id, perfil]);

  // O botão some ao aprovar: leva o foco para o aviso, para quem usa só o teclado não ficar perdido.
  useEffect(() => {
    if (aprovadoEm && aprovadoEm !== dados.aprovadoEm) avisoAprovado.current?.focus();
  }, [aprovadoEm, dados.aprovadoEm]);

  // A faixa de ações fica grudada logo acima da barra de abas do celular, e essa barra muda de altura
  // (fonte grande, zoom, "Meus perfis" em 2 linhas): mede a barra e passa a altura para o CSS.
  const temBarra = perfil.secoes.length > 0 || !bloqueado;
  useEffect(() => {
    const faixa = barra.current;
    if (!faixa) return;
    const abas = document.querySelector<HTMLElement>('.barra-inferior');
    const medir = () =>
      faixa.style.setProperty('--barra-inferior-altura', `${abas?.offsetHeight ?? 0}px`);
    medir();
    window.addEventListener('resize', medir);
    const observador =
      abas && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null;
    if (abas) observador?.observe(abas);
    return () => {
      window.removeEventListener('resize', medir);
      observador?.disconnect();
    };
  }, [temBarra]);

  // Seção que ganhou resposta depois de revisada reabre o "Está tudo certo".
  const secoesNovas = useMemo(
    () => (revisouAgora ? [] : secoesComRespostaNova(perfil.secoes, revisoes, aprovadoEm)),
    [revisouAgora, perfil.secoes, revisoes, aprovadoEm],
  );
  const titulosNovos = perfil.secoes.filter((s) => secoesNovas.includes(s.id)).map((s) => s.titulo);
  const revisaoCompleta = aprovadoEm !== null && secoesNovas.length === 0;

  useTituloDaPagina(tituloDaPagina(tituloDoPerfil(perfil.nome)));

  const dataAprovado = aprovadoEm ? formatarData(aprovadoEm) : '';

  return (
    <PreferenciasApresentacao respostas={respostas} presetLiberado>
      <div className="perfil-pagina">
        {dados.demonstracao && <AvisoDemonstracao />}
        {/* "Ver como" mora na barra do topo (S44b); só quem pode compartilhar vê as prévias. */}
        {!bloqueado && (
          <AcaoNoTopo>
            <Link className="topo-acao topo-acao-ver-como" to={`/perfil/${id}/compartilhar`}>
              <svg
                className="topo-acao-icone"
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span className="topo-acao-texto">
                {TEXTOS_PERFIL.verComo}
                <span className="so-leitor">{TEXTOS_PERFIL.verComoApoio}</span>
              </span>
            </Link>
          </AcaoNoTopo>
        )}
        <CabecalhoPerfil
          nome={perfil.nome}
          tituloSemNome={TEXTOS_PERFIL.tituloSemNome}
          avatar={dados.avatar ?? AVATAR_PADRAO}
          contexto={linhaDeContexto(QUESTIONARIO, respostas)}
          souAssim={souAssim(perfil.secoes)}
        >
          <p className="perfil-chip-revisao">
            <svg
              className="perfil-chip-icone"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              {dataAprovado ? (
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              ) : (
                <>
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </>
              )}
            </svg>
            {dataAprovado ? textoRevisadoEm(dataAprovado) : TEXTOS_PERFIL.semRevisao}
          </p>

          {bloqueado && <p className="perfil-bloqueio">{TEXTOS_PERFIL.compartilharBloqueado}</p>}
        </CabecalhoPerfil>

        {secoesNovas.length > 0 && (
          <div className="perfil-novas">
            <p>{TEXTOS_PERFIL.tudoCertoNovasTexto}</p>
            <p>{textoSecoesNovas(titulosNovos)}</p>
          </div>
        )}

        {/* Cartão curto (S49, D32): a pessoa em poucas linhas, logo abaixo do cabeçalho, com o botão
            "Em caso de crise" (S51, D33) se há resposta de crise. Os botões do dono vêm logo abaixo. */}
        <CartaoApresentacao
          secoes={perfil.secoes}
          nome={perfil.nome}
          acaoCrise={
            <BotaoCrise
              secoes={perfil.secoes}
              nome={perfil.nome}
              linkResponder={`/perfil/${id}/questionario`}
            />
          }
        />

        <div
          className="perfil-links perfil-links-cartao"
          role="group"
          aria-label={TEXTOS_PERFIL.acoes}
        >
          <Link className="perfil-trocar-avatar" to={`/perfil/${id}/avatar`}>
            {TEXTOS_PERFIL.trocarAvatar}
          </Link>
          <Link className="botao botao-secundario botao-menor" to={`/perfil/${id}/questionario`}>
            {TEXTOS_PERFIL.continuar}
          </Link>
          {/* "Comunicar agora" (S54b, D34): ferramenta só do dono, a frase de apoio vai ao leitor. */}
          <Link
            className="botao botao-secundario botao-menor"
            to={`/perfil/${id}/comunicar`}
            aria-describedby="perfil-link-comunicar-apoio"
          >
            {TEXTOS_COMUNICAR.linkNoPerfil}
          </Link>
          <span className="so-leitor" id="perfil-link-comunicar-apoio">
            {TEXTOS_COMUNICAR.descricaoLinkNoPerfil}
          </span>
          {dicas.some((d) => d.status === 'pendente' || d.status === 'aprovada') && (
            <Link className="botao botao-secundario botao-menor" to={`/perfil/${id}/dicas`}>
              {textoLinkDicas(pendentes)}
            </Link>
          )}
        </div>

        <p className="perfil-apoio">{TEXTOS_PERFIL.apoio}</p>

        {perfil.secoes.length === 0 ? (
          <section className="perfil-vazio">
            <h2 className="perfil-vazio-titulo">{TEXTOS_PERFIL.vazioTitulo}</h2>
            <p>{TEXTOS_PERFIL.vazioTexto}</p>
          </section>
        ) : (
          perfil.secoes.map((secao) => (
            <SecaoPerfil
              key={secao.id}
              secao={secao}
              revisadoEm={revisoes?.[secao.id] ?? aprovadoEm}
              nota={secao.id === ID_SECAO_CONDICAO ? TEXTOS_PERFIL.condicaoNota : undefined}
            >
              <DicasAprovadas dicas={dicasAprovadas[secao.id] ?? []} />
            </SecaoPerfil>
          ))
        )}

        {/* Faixa fixa acima das abas (S44b): fica no fim da página, então no fim da rolagem ela ocupa
            o próprio lugar e nunca cobre uma seção. */}
        {temBarra && (
          <div
            className="perfil-barra-acoes"
            ref={barra}
            role="group"
            aria-label={TEXTOS_VISUAL.barraNome}
          >
            <div className="perfil-barra-fala">
              <Mascote pose="joinha" tamanho={48} />
              {revisaoCompleta ? (
                <p ref={avisoAprovado} tabIndex={-1} className="perfil-aprovado" role="status">
                  {textoAprovadoEm(dataAprovado)}
                </p>
              ) : (
                <p className="perfil-barra-pergunta">{TEXTOS_PERFIL.tudoCertoTitulo}</p>
              )}
            </div>
            {falhou && (
              <p className="perfil-erro" role="alert">
                {TEXTOS_PERFIL.naoMarcou}
              </p>
            )}
            <div className="perfil-barra-botoes">
              {perfil.secoes.length > 0 && !revisaoCompleta && (
                <>
                  <button
                    type="button"
                    className="botao botao-secundario"
                    aria-describedby="perfil-barra-apoio"
                    onClick={() => {
                      // aria-disabled (e não disabled): o botão mantém o foco enquanto salva
                      if (!salvando) void aprovar();
                    }}
                    aria-disabled={salvando}
                  >
                    {salvando ? TEXTOS_PERFIL.salvando : TEXTOS_PERFIL.tudoCerto}
                  </button>
                  <span className="so-leitor" id="perfil-barra-apoio">
                    {TEXTOS_PERFIL.tudoCertoTexto}
                  </span>
                </>
              )}
              {!bloqueado && (
                <Link className="botao botao-principal" to={`/perfil/${id}/compartilhar`}>
                  <svg
                    className="perfil-barra-icone"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <circle cx="18" cy="5" r="2.5" />
                    <circle cx="6" cy="12" r="2.5" />
                    <circle cx="18" cy="19" r="2.5" />
                    <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
                  </svg>
                  {TEXTOS_PERFIL.compartilhar}
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </PreferenciasApresentacao>
  );
}
