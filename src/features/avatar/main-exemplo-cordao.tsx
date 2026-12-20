// Entrada SÓ DE DESENVOLVIMENTO para ver o cordão no avatar (D35, S55b) sem banco e sem login:
//   npm run dev  ->  http://localhost:5173/exemplos/cordao.html?ver=grade
// Modos (na query):
//   ?ver=grade                 os 8 cordões (e "sem cordão") em 3 tamanhos, com a legenda
//   ?ver=dono&cordao=azul      perfil do dono (Theo) com o cordão escolhido
//   ?ver=convidado&cordao=azul tela do convidado (Theo, papel professor) com o cordão
//   ?ver=escolha[&perfil=bruno][&cordao=girassol]  tela de escolha (sugestão pela A09 dos seeds)
// Contraste alto: o botão da barra do alto, ou &contraste=alto na query. Dados só fictícios (Theo e Bruno). Não entra no build
// de produção (o Vite só empacota o index.html).
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createMemoryRouter, type RouteObject } from 'react-router';
import { Layout } from '../../app/Layout';
import { gravarAdaptacaoTela, lerAdaptacaoTela } from '../../app/adaptacao-tela';
import { RESPOSTAS_THEO } from '../../engine/fixtures';
import {
  CORDOES_AVATAR,
  comCordao,
  ehCordao,
  type AvatarPerfil,
  type CordaoAvatar,
} from '../../lib/avatar';
import { Avatar } from '../../ui';
import { ConvidadoPagina } from '../convidado/ConvidadoPagina';
import { criarFonteMemoriaConvidado } from '../convidado/fonte-memoria';
import { PerfilPagina } from '../perfil/PerfilPagina';
import { criarFonteFixtures, ID_THEO as ID_THEO_PERFIL } from '../perfil/fonte-fixtures';
import type { FontePerfilDono } from '../perfil/dados';
import { QUESTIONARIO } from '../questionario/dados';
import { AvatarPagina } from './AvatarPagina';
import { ID_BRUNO, ID_THEO, criarFonteAvatarFixtures } from './fonte-fixtures';
import { LegendaCordao } from './LegendaCordao';
import { TEXTOS_CORDAO } from './textos-cordao';
import '../../styles.css';
import './avatar.css';

const params = new URLSearchParams(window.location.search);
const ver = params.get('ver') ?? 'grade';
const pedido = params.get('cordao');
const cordao: CordaoAvatar | null = ehCordao(pedido) ? pedido : null;
const AVATAR_THEO: AvatarPerfil = { tipo: 'figura', figura: 'trem', cor: 'azul' };

// &contraste=alto (ou =normal): grava a escolha da barra antes de abrir, para a captura sem clique.
const contraste = params.get('contraste');
if (contraste === 'alto' || contraste === 'normal') {
  gravarAdaptacaoTela({ ...lerAdaptacaoTela(), contraste: contraste === 'alto' });
}

// Entrada de exemplo, não módulo: recarregar a página inteira ao editar é o esperado aqui.
// eslint-disable-next-line react-refresh/only-export-components
function Grade() {
  const exemplos: (CordaoAvatar | null)[] = [null, ...CORDOES_AVATAR];
  return (
    <div style={{ display: 'grid', gap: '1.5rem', padding: '1rem' }}>
      <h1 style={{ margin: 0 }}>Cordão no avatar (D35)</h1>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(9.5rem, 1fr))',
          gap: '1.25rem 1rem',
        }}
      >
        {exemplos.map((c, i) => (
          <div
            key={c ?? 'nenhum'}
            style={{ display: 'grid', justifyItems: 'center', gap: '0.5rem' }}
          >
            <Avatar
              avatar={comCordao(
                i % 2 ? AVATAR_THEO : { tipo: 'iniciais', cor: i % 3 ? 'roxo' : 'verde' },
                c,
              )}
              nome="Bruno"
              tamanho={96}
              decorativo
            />
            {c ? (
              <LegendaCordao cordao={c} />
            ) : (
              <p style={{ margin: 0 }}>{TEXTOS_CORDAO.semCordao}</p>
            )}
          </div>
        ))}
      </div>
      <h2 style={{ margin: 0 }}>Tamanhos de lista (48 e 64 px)</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'start' }}>
        {CORDOES_AVATAR.map((c) => (
          <Avatar
            key={`48-${c}`}
            avatar={{ tipo: 'iniciais', cor: 'grafite', cordao: c }}
            nome="Theo"
            tamanho={48}
            decorativo
          />
        ))}
        {CORDOES_AVATAR.map((c) => (
          <Avatar
            key={`64-${c}`}
            avatar={{ tipo: 'figura', figura: 'musica', cor: 'laranja', cordao: c }}
            tamanho={64}
            decorativo
          />
        ))}
      </div>
    </div>
  );
}

/** A fonte de fixtures do perfil, com o cordão pedido no avatar do Theo. */
function fontePerfilComCordao(): FontePerfilDono {
  const base = criarFonteFixtures();
  return {
    ...base,
    async carregar(id) {
      const dados = await base.carregar(id);
      return dados && { ...dados, avatar: comCordao(dados.avatar ?? AVATAR_THEO, cordao) };
    },
  };
}

function rotas(): { lista: RouteObject[]; inicio: string } {
  if (ver === 'dono') {
    return {
      lista: [{ path: '/perfil/:id', element: <PerfilPagina fonte={fontePerfilComCordao()} /> }],
      inicio: `/perfil/${ID_THEO_PERFIL}`,
    };
  }
  if (ver === 'convidado') {
    const fonte = criarFonteMemoriaConvidado({
      questionario: QUESTIONARIO,
      respostas: RESPOSTAS_THEO,
      nome: 'Theo',
      avatar: comCordao(AVATAR_THEO, cordao),
      papel: 'professor',
      secoes: ['nucleo'],
      revisoes: { nucleo: new Date(Date.now() - 3 * 86_400_000).toISOString() },
    });
    return {
      lista: [{ path: '/v/:token', element: <ConvidadoPagina fonte={fonte} /> }],
      inicio: '/v/token-de-exemplo-com-mais-de-vinte-letras',
    };
  }
  if (ver === 'escolha') {
    const bruno = params.get('perfil') === 'bruno';
    const { fonte } = criarFonteAvatarFixtures({
      avatarTheo: comCordao(AVATAR_THEO, cordao),
    });
    return {
      lista: [
        { path: '/perfil/:id/avatar', element: <AvatarPagina fonte={fonte} /> },
        { path: '/perfil/:id', element: <p>Salvo. (Na tela de verdade, volta ao perfil.)</p> },
      ],
      inicio: `/perfil/${bruno ? ID_BRUNO : ID_THEO}/avatar`,
    };
  }
  return { lista: [{ path: '/', element: <Grade /> }], inicio: '/' };
}

const { lista, inicio } = rotas();
const router = createMemoryRouter([{ element: <Layout />, children: lista }], {
  initialEntries: [inicio],
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
