import { NavLink, useLocation } from 'react-router';
import { itensDaBarra, type IconeBarra } from './barra-inferior';
import { useSessao } from './sessao';
import { TEXTOS_BARRA } from './textos-barra';
import './barra-inferior.css';

/** Ícones simples, desenhados à mão, só enfeite: o texto de cada item diz tudo (`aria-hidden`). */
function Icone({ nome }: { nome: IconeBarra }) {
  const comum = {
    className: 'barra-icone',
    viewBox: '0 0 24 24',
    width: 24,
    height: 24,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
  };
  switch (nome) {
    case 'inicio':
      return (
        <svg {...comum}>
          <path d="M3 11.5 12 4l9 7.5" />
          <path d="M5.5 10v9.5h13V10" />
        </svg>
      );
    case 'perfis':
      return (
        <svg {...comum}>
          <rect x="4" y="3.5" width="16" height="17" rx="3" />
          <path d="M8.5 9h7M8.5 13h7M8.5 17h4" />
        </svg>
      );
    case 'perfil':
      return (
        <svg {...comum}>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
        </svg>
      );
    case 'compartilhar':
      return (
        <svg {...comum}>
          <circle cx="6.5" cy="12" r="2.5" />
          <circle cx="17.5" cy="6.5" r="2.5" />
          <circle cx="17.5" cy="17.5" r="2.5" />
          <path d="m8.7 10.8 6.6-3.1M8.7 13.2l6.6 3.1" />
        </svg>
      );
  }
}

/**
 * Barra fixa embaixo no celular (D26): ícone e texto sempre. Só aparece com sessão aberta e fora do
 * convidado e do questionário (ver `itensDaBarra`); o CSS a esconde em tela larga, onde a navegação
 * do topo basta. Sem "Sair": um toque sem querer apagaria o teste de quem está sem conta.
 */
export function BarraInferior() {
  const { logado } = useSessao();
  const { pathname } = useLocation();
  const itens = itensDaBarra(pathname, logado);
  if (!itens) return null;

  return (
    <nav className="barra-inferior" aria-label={TEXTOS_BARRA.nome}>
      <ul className="barra-lista">
        {itens.map((item) => (
          <li key={item.chave} className="barra-item">
            {/* `end`: só a rota exata fica como "página atual" (aria-current="page"). */}
            <NavLink to={item.para} end className="barra-link">
              <Icone nome={item.chave} />
              <span className="barra-texto">{item.texto}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
