// Entrada SÓ DE DESENVOLVIMENTO para ver a tela do perfil sem mexer no routes.tsx:
//   npm run dev  ->  http://localhost:5173/exemplos/perfil.html?perfil=bruno   (ou theo)
// Usa os perfis fictícios Theo e Bruno. Não entra no build de produção (o Vite só empacota o index.html).
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { Layout } from '../../app/Layout';
import { RESPOSTAS_BRUNO, RESPOSTAS_THEO } from '../../engine/fixtures';
import { comModuloCrise } from '../crise/respostas-exemplo';
import { ID_BRUNO, ID_THEO, criarFonteFixtures } from './fonte-fixtures';
import { PerfilPagina } from './PerfilPagina';
import '../../styles.css';

const params = new URLSearchParams(window.location.search);
const id = params.get('perfil') === 'theo' ? ID_THEO : ID_BRUNO;
// Sem `&crise=1` o dono não tem respostas de crise e o botão abre o convite (S15b).
// Com `&crise=1` o perfil ganha as respostas de crise (K01 a K04) de exemplo e o botão "Em caso de crise" (S51).
const comCrise = params.get('crise') === '1';
const fonte = criarFonteFixtures(
  comCrise
    ? {
        respostas: {
          [ID_THEO]: comModuloCrise(RESPOSTAS_THEO),
          [ID_BRUNO]: comModuloCrise(RESPOSTAS_BRUNO),
        },
      }
    : {},
);

const router = createMemoryRouter(
  [
    {
      element: <Layout />,
      children: [{ path: '/perfil/:id', element: <PerfilPagina fonte={fonte} /> }],
    },
  ],
  { initialEntries: [`/perfil/${id}`] },
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
