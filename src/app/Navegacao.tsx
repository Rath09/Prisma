import { useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { TEXTOS_NAVEGACAO } from './textos-navegacao';
import './navegacao.css';

/** O que a tela que usa a navegação pode pedir a ela. */
export interface NavegacaoControle {
  /** Devolve o foco ao "Sair" (ou ao "Menu", se a lista está recolhida no celular). */
  focarSaida(): void;
}

export interface NavegacaoProps {
  logado: boolean;
  /** Último perfil aberto pelo dono; sem ele, "Meu perfil" e "Comunicar agora" não aparecem. */
  idPerfil: string | null;
  /** O botão "Sair" só avisa; quem sabe sair (e confirmar, no teste sem conta) é o Layout. */
  aoSair: () => void;
  controle?: Ref<NavegacaoControle>;
}

/** Desenho de linha, só enfeite: o texto de cada botão diz tudo. */
function Icone({ nome }: { nome: 'entrar' | 'sair' | 'menu' }) {
  return (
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
      {nome === 'menu' && <path d="M4 7h16M4 12h16M4 17h16" />}
      {nome === 'sair' && (
        <>
          <path d="M9.5 4.5h-3a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h3" />
          <path d="M15 8l4 4-4 4M19 12H9.5" />
        </>
      )}
      {nome === 'entrar' && (
        <>
          <path d="M14.5 4.5h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3" />
          <path d="M10 8l-4 4 4 4M6 12h10.5" />
        </>
      )}
    </svg>
  );
}

/**
 * Navegação do topo (S59), ao lado do logo. Deslogado: só "Entrar". Logado: "Meus perfis",
 * "Meu perfil" e "Comunicar agora" (os dois últimos só com um perfil já aberto) e "Sair". Na tela
 * larga os itens ficam em linha; no celular (até 640 px, em CSS) viram a lista de um botão "Menu".
 * Esc fecha a lista e devolve o foco ao botão.
 */
export function Navegacao({ logado, idPerfil, aoSair, controle }: NavegacaoProps) {
  const { pathname } = useLocation();
  // A lista vale só para a tela em que foi aberta: trocou de tela, ela fecha (o foco já vai para o
  // título da tela nova, ver o Layout).
  const [abertoEm, setAbertoEm] = useState<string | null>(null);
  const aberto = abertoEm === pathname;
  const setAberto = (valor: boolean) => setAbertoEm(valor ? pathname : null);
  // Tocar num item fecha a lista, também no link da página em que já se está (o endereço não muda,
  // então só o fechamento por troca de tela não bastaria).
  const fechar = () => setAbertoEm(null);
  const idLista = useId();
  const raiz = useRef<HTMLElement>(null);
  const botaoMenu = useRef<HTMLButtonElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const botaoSair = useRef<HTMLButtonElement>(null);

  useImperativeHandle(controle, () => ({
    focarSaida() {
      const recolhida = lista.current && getComputedStyle(lista.current).display === 'none';
      (recolhida ? botaoMenu.current : botaoSair.current)?.focus();
    },
  }));

  // Com a lista aberta: Esc fecha e devolve o foco ao botão; um toque fora também fecha.
  useEffect(() => {
    if (!aberto) return;
    function aoTeclar(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      setAbertoEm(null);
      botaoMenu.current?.focus();
    }
    function aoTocarFora(e: PointerEvent) {
      if (e.target instanceof Node && !raiz.current?.contains(e.target)) setAbertoEm(null);
    }
    document.addEventListener('keydown', aoTeclar);
    document.addEventListener('pointerdown', aoTocarFora);
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.removeEventListener('pointerdown', aoTocarFora);
    };
  }, [aberto]);

  if (!logado) {
    return (
      <nav className="nav-topo" aria-label={TEXTOS_NAVEGACAO.nome} ref={raiz}>
        <Link
          className="topo-acao topo-acao-destaque"
          to="/entrar"
          aria-current={pathname === '/entrar' ? 'page' : undefined}
        >
          <Icone nome="entrar" />
          <span>{TEXTOS_NAVEGACAO.entrar}</span>
        </Link>
      </nav>
    );
  }

  return (
    <nav className="nav-topo" aria-label={TEXTOS_NAVEGACAO.nome} ref={raiz}>
      <button
        type="button"
        className="topo-acao nav-topo-botao"
        ref={botaoMenu}
        aria-expanded={aberto}
        aria-controls={idLista}
        onClick={() => setAberto(!aberto)}
      >
        <Icone nome="menu" />
        <span>{TEXTOS_NAVEGACAO.menu}</span>
      </button>
      <ul className="nav-topo-lista" id={idLista} ref={lista} data-aberto={aberto ? '' : undefined}>
        <li>
          <NavLink className="nav-topo-link" to="/perfis" end onClick={fechar}>
            {TEXTOS_NAVEGACAO.meusPerfis}
          </NavLink>
        </li>
        {idPerfil && (
          <>
            <li>
              <NavLink className="nav-topo-link" to={`/perfil/${idPerfil}`} end onClick={fechar}>
                {TEXTOS_NAVEGACAO.meuPerfil}
              </NavLink>
            </li>
            <li>
              <NavLink
                className="nav-topo-link"
                to={`/perfil/${idPerfil}/comunicar`}
                end
                onClick={fechar}
              >
                {TEXTOS_NAVEGACAO.comunicar}
              </NavLink>
            </li>
          </>
        )}
        <li>
          <button
            type="button"
            className="nav-topo-link"
            ref={botaoSair}
            onClick={() => {
              setAberto(false);
              aoSair();
            }}
          >
            <Icone nome="sair" />
            <span>{TEXTOS_NAVEGACAO.sair}</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
