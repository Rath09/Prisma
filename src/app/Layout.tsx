import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, Outlet, matchPath, useLocation, useNavigate } from 'react-router';
import { ID_TOPO_ACAO_PAGINA } from './AcaoNoTopo';
import { ChipAviso, ID_AVISOS_APP } from './Avisos';
import { BarraAdaptacao } from './BarraAdaptacao';
import { BarraInferior } from './BarraInferior';
import { ConfirmarSaida } from './ConfirmarSaida';
import { Navegacao, type NavegacaoControle } from './Navegacao';
import { itensDaBarra } from './barra-inferior';
import { APP_NAME } from './constantes';
import { SessaoProvider } from './SessaoProvider';
import { useSessao } from './sessao';
import { TEXTOS_CONFIRMAR_SAIDA } from './textos-saida';
import { useUltimoPerfil } from './ultimo-perfil';
import { TEXTOS_ENTRAR } from '../features/entrar/textos';
import { supabaseConfigurado } from '../lib/supabase';
import { RodapeAjuda } from '../ui/RodapeAjuda';
import '../features/entrar/entrar.css';
import './marca.css';

// Logo (D30): o nome inteiro na cor de texto do tema, com um traço laranja decorativo embaixo.
// O traço é só enfeite (aria-hidden); o link se lê pelo nome, sem ele.
function MarcaTexto({ nome }: { nome: string }) {
  return (
    <span className="marca-texto">
      {nome}
      <span className="marca-traco" aria-hidden="true" />
    </span>
  );
}

/**
 * Navegação da conta no topo (S39, S59): sempre na mesma linha da marca, na tela do convidado
 * (`/v/:token`) não aparece (só o logo). A lista e o botão "Menu" moram em `Navegacao`; aqui fica o
 * que é da sessão: sair (com a pergunta antes, no teste sem conta) e o último perfil aberto.
 */
function AcoesDaConta() {
  const { carregando, logado, anonimo, usuarioId, sair } = useSessao();
  const { pathname } = useLocation();
  const navegar = useNavigate();
  const [confirmando, setConfirmando] = useState(false);
  const navegacao = useRef<NavegacaoControle>(null);
  // Guarda a rota onde a saída falhou: o aviso vale só ali e some ao mudar de tela.
  const [erroEm, setErroEm] = useState<string | null>(null);
  const erroAoSair = erroEm === pathname;
  const ultimo = useUltimoPerfil(pathname, logado, usuarioId ?? null);
  if (!supabaseConfigurado || carregando) return null;
  if (matchPath({ path: '/v/:token' }, pathname)) return null;

  function sairAgora() {
    setConfirmando(false);
    setErroEm(null);
    sair().then(
      () => {
        ultimo.esquecer();
        navegar('/', { replace: true });
      },
      () => {
        // A pessoa continua dentro: avisa e devolve o foco ao "Sair" para tentar de novo.
        setErroEm(pathname);
        navegacao.current?.focarSaida();
      },
    );
  }
  const faixaAvisos = document.getElementById(ID_AVISOS_APP);
  const aviso = erroAoSair && <ChipAviso alerta>{TEXTOS_CONFIRMAR_SAIDA.erroAoSair}</ChipAviso>;
  return (
    <>
      <Navegacao
        logado={logado}
        idPerfil={ultimo.id}
        controle={navegacao}
        // Teste sem conta: sair apaga o teste (D20), então pergunta antes. Quem tem conta sai direto.
        aoSair={() => (anonimo ? setConfirmando(true) : sairAgora())}
      />
      {aviso && (faixaAvisos ? createPortal(aviso, faixaAvisos) : aviso)}
      {confirmando && (
        <ConfirmarSaida
          aoSair={sairAgora}
          aoContinuar={() => {
            setConfirmando(false);
            navegacao.current?.focarSaida();
          }}
        />
      )}
    </>
  );
}

/**
 * Faixa de avisos logo abaixo do topo (S39): um chip pequeno por aviso, lado a lado. Hoje: "Teste
 * sem conta" (o teste some se a pessoa sair, D20) e, no perfil de demonstração, "Demonstração"
 * (esse chip entra por portal, ver `AvisoDemonstracao`). Sem aviso, a faixa some.
 */
function FaixaAvisos() {
  const { anonimo } = useSessao();
  return (
    <div className="avisos" id={ID_AVISOS_APP}>
      {supabaseConfigurado && anonimo && <ChipAviso>{TEXTOS_ENTRAR.avisoTestando}</ChipAviso>}
    </div>
  );
}

/**
 * Ao trocar de rota (não na primeira carga), leva o foco ao `h1` da tela nova ou, sem `h1`, ao
 * conteúdo: quem usa teclado ou leitor de tela percebe que a página mudou (WCAG 2.4.3). Se a tela
 * já pôs o foco em algo dentro do conteúdo (wizard, /entrar, convidado), não mexe.
 */
function useFocoAoTrocarDeRota() {
  const { pathname } = useLocation();
  const anterior = useRef(pathname);
  useEffect(() => {
    if (anterior.current === pathname) return;
    anterior.current = pathname;
    const main = document.getElementById('conteudo');
    if (!main) return;
    const ativo = document.activeElement;
    if (ativo && ativo !== main && main.contains(ativo)) return;
    const alvo = main.querySelector<HTMLElement>('h1') ?? main;
    if (!alvo.hasAttribute('tabindex')) alvo.tabIndex = -1;
    alvo.focus();
  }, [pathname]);
}

/** A página inteira. Fica dentro do `SessaoProvider` para saber se a barra de baixo aparece. */
function Pagina() {
  const { logado } = useSessao();
  const { pathname } = useLocation();
  // Com a barra de baixo na tela, a página reserva espaço no fim (classe `com-barra-inferior`),
  // para a barra nunca cobrir o conteúdo nem os rodapés de ajuda.
  const comBarra = itensDaBarra(pathname, logado) !== null;
  return (
    <div className={comBarra ? 'pagina com-barra-inferior' : 'pagina'}>
      {/* Link para pular direto ao conteúdo: ajuda quem navega só pelo teclado. */}
      <a className="pular-para-conteudo" href="#conteudo">
        Pular para o conteúdo
      </a>
      {/* Barra de adaptação (D34): depois do "Pular", antes do topo; vale em todas as telas, inclusive /v/:token. */}
      <BarraAdaptacao />
      <header className="topo">
        <div className="topo-conteudo topo-com-acoes">
          <Link to="/" className="marca">
            <MarcaTexto nome={APP_NAME} />
          </Link>
          <div className="topo-direita">
            {/* Lugar da ação da tela (ex.: "Ver como" no perfil); vazio, não ocupa espaço. */}
            <div className="topo-acao-pagina" id={ID_TOPO_ACAO_PAGINA} />
            <AcoesDaConta />
          </div>
        </div>
      </header>
      <FaixaAvisos />
      <main id="conteudo" tabIndex={-1}>
        <Outlet />
      </main>
      <RodapeAjuda />
      <BarraInferior />
    </div>
  );
}

export function Layout() {
  // O título padrão (`APP_NAME`) vem do index.html; as telas usam `useTituloDaPagina` e
  // devolvem o padrão ao sair.
  useFocoAoTrocarDeRota();
  return (
    <SessaoProvider>
      <Pagina />
    </SessaoProvider>
  );
}
