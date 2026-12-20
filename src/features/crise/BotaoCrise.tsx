import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { TEXTOS_INTERFACE } from '../../app/textos-interface';
import type { SecaoPerfil } from '../../engine/perfil';
import { BotaoOuvir } from '../../ui';
import { TEXTOS_AJUDA } from '../../ui/textos-ajuda';
import { agruparSecao } from '../perfil/grupos-secao';
import { textoParaOuvir } from '../perfil/formatar';
import { AvisoCrise } from '../questionario/AvisoCrise';
import { secaoDeCrise } from './secao-crise';
import { TEXTOS_CRISE, textoApoioCrise } from './textos-crise';
import '../perfil/perfil.css';
import '../perfil/secao.css';
import './crise.css';

export interface BotaoCriseProps {
  /** Seções que quem olha pode ver: o dono vê todas, o convidado só as liberadas (D32). */
  secoes: SecaoPerfil[];
  /** Nome da pessoa, para a frase de apoio. */
  nome: string | null;
  /**
   * Só o dono passa isto: o caminho do questionário. Sem resposta de crise, o botão continua lá e o
   * diálogo vira um convite para responder, com este link. Sem a prop (o convidado), nada aparece.
   */
  linkResponder?: string;
}

/**
 * Botão "Em caso de crise" (D33) para o encaixe `acaoCrise` do cartão de apresentação. Abre um
 * diálogo com as respostas da pessoa no módulo crise (K01 a K04, com o selo de origem da regra 3),
 * o aviso fixo da regra 7 e as ajudas CVV 188 / SAMU 192. Sem resposta de crise nas seções que
 * quem olha pode ver, não desenha nada (o convidado sem a seção liberada nem sabe que ela existe),
 * salvo para o dono (`linkResponder`), que vê o convite para responder.
 */
export function BotaoCrise({ secoes, nome, linkResponder }: BotaoCriseProps) {
  const secao = useMemo(() => secaoDeCrise(secoes), [secoes]);
  const [aberto, setAberto] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);

  const voltarFoco = useRef(false);

  const fechar = useCallback(() => {
    voltarFoco.current = true;
    setAberto(false);
  }, []);

  // O foco volta ao botão que abriu o diálogo. Só depois de o diálogo sair: enquanto ele está
  // aberto a página de trás é inerte e não aceitaria o foco.
  useEffect(() => {
    if (!aberto && voltarFoco.current) {
      voltarFoco.current = false;
      botao.current?.focus();
    }
  }, [aberto]);

  if (!secao && !linkResponder) return null;

  return (
    <>
      <button
        type="button"
        ref={botao}
        className="botao botao-secundario crise-botao"
        aria-haspopup="dialog"
        onClick={() => setAberto(true)}
      >
        <svg
          className="crise-botao-icone"
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M12 21s-7-4.6-7-10.2A4.1 4.1 0 0 1 9.1 6.7c1.2 0 2.2.6 2.9 1.6.7-1 1.7-1.6 2.9-1.6A4.1 4.1 0 0 1 19 10.8C19 16.4 12 21 12 21z" />
        </svg>
        {TEXTOS_CRISE.botao}
      </button>
      {aberto &&
        createPortal(
          <DialogoCrise
            secao={secao}
            nome={nome}
            linkResponder={linkResponder}
            aoFechar={fechar}
          />,
          document.body,
        )}
    </>
  );
}

const FOCAVEIS = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * Deixa a página de trás inerte (sem foco, sem clique, fora da leitura de tela) enquanto o diálogo
 * está aberto. Não é o `<dialog>` nativo, então nada disso vinha de graça: aqui cada irmão do
 * diálogo no `body` ganha `inert`, e o que já estava inerte antes continua assim ao fechar.
 */
function tornarFundoInerte(dialogo: HTMLElement): () => void {
  const marcados: Element[] = [];
  for (const irmao of Array.from(document.body.children)) {
    if (irmao === dialogo || irmao.tagName === 'SCRIPT' || irmao.hasAttribute('inert')) continue;
    irmao.setAttribute('inert', '');
    marcados.push(irmao);
  }
  return () => marcados.forEach((el) => el.removeAttribute('inert'));
}

/**
 * Depois de fechar por um toque no fundo, o mesmo toque ainda geraria um clique na página de trás
 * (o diálogo já saiu). Este escudo engole esse único clique e some sozinho: depois de meio segundo,
 * ou ao começar outro toque, o que vier primeiro.
 */
function engolirProximoClique() {
  const opcoes = { capture: true } as const;
  const soltar = () => {
    window.removeEventListener('click', engolir, opcoes);
    window.removeEventListener('pointerdown', soltar, opcoes);
    window.clearTimeout(prazo);
  };
  const engolir = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    soltar();
  };
  const prazo = window.setTimeout(soltar, 500);
  window.addEventListener('click', engolir, opcoes);
  window.addEventListener('pointerdown', soltar, opcoes);
}

function DialogoCrise({
  secao,
  nome,
  linkResponder,
  aoFechar,
}: {
  secao: SecaoPerfil | null;
  nome: string | null;
  linkResponder?: string;
  aoFechar: () => void;
}) {
  const tituloId = useId();
  const fundo = useRef<HTMLDivElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const agrupada = useMemo(() => (secao ? agruparSecao(secao) : null), [secao]);
  const apoio = textoApoioCrise(nome);
  const aOuvir = useMemo(
    () =>
      [
        `${TEXTOS_CRISE.titulo}.`,
        TEXTOS_INTERFACE.avisoCrise,
        TEXTOS_INTERFACE.avisoCriseApoio,
        secao ? textoParaOuvir(secao) : `${TEXTOS_CRISE.conviteTitulo}. ${TEXTOS_CRISE.convite}`,
      ].join(' '),
    [secao],
  );

  // Ao abrir, o foco vai para a caixa (o leitor de tela lê o título); o fundo não rola e fica inerte.
  useEffect(() => {
    caixa.current?.focus();
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const soltarFundo = fundo.current ? tornarFundoInerte(fundo.current) : () => undefined;
    return () => {
      document.body.style.overflow = anterior;
      soltarFundo();
    };
  }, []);

  // Teclado: Esc fecha; o Tab dá a volta só dentro da caixa (a página de trás fica inalcançável).
  useEffect(() => {
    function aoTeclar(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        aoFechar();
        return;
      }
      if (e.key !== 'Tab' || !caixa.current) return;
      const focaveis = Array.from(caixa.current.querySelectorAll<HTMLElement>(FOCAVEIS));
      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      if (!primeiro || !ultimo) return;
      const ativo = document.activeElement;
      if (e.shiftKey && (ativo === primeiro || ativo === caixa.current)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && ativo === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    }
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [aoFechar]);

  return (
    <div
      className="crise-fundo"
      role="presentation"
      ref={fundo}
      // Fecha no começo do toque, e só se ele começou no fundo: um toque que começa dentro da caixa
      // e termina fora (ao selecionar texto, ou ao arrastar a barra de rolagem) não fecha nada.
      onPointerDown={(e) => {
        if (e.target !== e.currentTarget) return;
        engolirProximoClique();
        aoFechar();
      }}
    >
      <div
        className="crise-caixa"
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        tabIndex={-1}
        ref={caixa}
      >
        <header className="crise-topo">
          <h2 id={tituloId} className="crise-titulo">
            {TEXTOS_CRISE.titulo}
          </h2>
          <button type="button" className="botao botao-secundario botao-menor" onClick={aoFechar}>
            {TEXTOS_CRISE.fechar}
          </button>
        </header>

        <div className="crise-intro">
          {agrupada && <p className="crise-apoio">{apoio}</p>}
          <BotaoOuvir
            texto={aOuvir}
            rotulo={TEXTOS_INTERFACE.ouvir}
            nomeAcessivel={TEXTOS_CRISE.ouvirNome}
          />
        </div>

        <AvisoCrise />

        {!agrupada && linkResponder && (
          <section className="crise-convite" aria-labelledby={`${tituloId}-convite`}>
            <h3 id={`${tituloId}-convite`} className="crise-convite-titulo">
              {TEXTOS_CRISE.conviteTitulo}
            </h3>
            <p>{TEXTOS_CRISE.convite}</p>
            <p>{TEXTOS_CRISE.conviteDica}</p>
            <Link className="botao botao-principal crise-convite-link" to={linkResponder}>
              {TEXTOS_CRISE.conviteLink}
            </Link>
          </section>
        )}

        {agrupada?.seloBase?.selo && (
          <p className="selo-perfil secao-perfil-selo" data-origem={agrupada.seloBase.origem}>
            {agrupada.seloBase.selo}
          </p>
        )}

        <ul className="itens-perfil">
          {agrupada?.itens.map((item) => (
            <li key={item.pergunta_id} className="item-perfil" data-pergunta={item.pergunta_id}>
              <h3 className="item-perfil-titulo">{item.titulo}</h3>
              <div className="grupos-resposta">
                {item.grupos.map((g) => (
                  // role="group" com o nome de quem respondeu: o leitor de tela sabe de quem é.
                  <div
                    key={g.chave}
                    className="grupo-resposta"
                    role="group"
                    aria-label={g.nomeGrupo}
                    data-origem={g.origem}
                  >
                    {g.mostrarSelo && <p className="selo-perfil">{g.selo}</p>}
                    {g.bolinhas.length > 0 && (
                      <ul className="bolhas bolhas-secao">
                        {g.bolinhas.map((texto, j) => (
                          <li key={j} className="bolha">
                            <span className="bolha-rotulo">{texto}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {g.paragrafo && <p className="texto-livre-perfil">{g.paragrafo}</p>}
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ul>

        <section className="crise-ajuda" aria-labelledby={`${tituloId}-ajuda`}>
          <h3 id={`${tituloId}-ajuda`} className="crise-ajuda-titulo">
            {TEXTOS_AJUDA.titulo}
          </h3>
          <ul className="crise-ajuda-lista">
            <li>
              <a className="crise-ajuda-link" href={`tel:${TEXTOS_AJUDA.cvv.numero}`}>
                {TEXTOS_AJUDA.cvv.ligar}
              </a>{' '}
              {TEXTOS_AJUDA.cvv.apoio}
            </li>
            <li>
              <a className="crise-ajuda-link" href={`tel:${TEXTOS_AJUDA.samu.numero}`}>
                {TEXTOS_AJUDA.samu.ligar}
              </a>{' '}
              {TEXTOS_AJUDA.samu.apoio}
            </li>
            <li>{TEXTOS_AJUDA.caps}</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
