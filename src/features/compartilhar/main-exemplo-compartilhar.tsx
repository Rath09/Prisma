// Entrada SÓ DE DESENVOLVIMENTO para ver a tela de compartilhar sem login e sem mexer no routes.tsx:
//   npm run dev  ->  http://localhost:5173/exemplos/compartilhar.html?perfil=theo
//   ?perfil=bruno | theo   e   &estado=bloqueado | sem-permissao | vazio | erro-lista
//   &tela=perfil  abre o perfil do dono (para ver o botão Compartilhar, ou o bloqueio)
// Usa os perfis fictícios Theo e Bruno e uma fonte em memória (nada vai para o banco). Não entra no
// build de produção (o Vite só empacota o index.html).
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { Layout } from '../../app/Layout';
import { ID_BRUNO, ID_THEO, criarFonteFixtures } from '../perfil/fonte-fixtures';
import type { FontePerfilDono } from '../perfil/dados';
import { PerfilPagina } from '../perfil';
import { CompartilharPagina } from './CompartilharPagina';
import type { AcessoListado } from './dados';
import { criarFonteMemoria } from './fonte-memoria';
import '../../styles.css';

const params = new URLSearchParams(window.location.search);
const id = params.get('perfil') === 'bruno' ? ID_BRUNO : ID_THEO;
const estado = params.get('estado');

const base = criarFonteFixtures();
const fontePerfil: FontePerfilDono = {
  ...base,
  async carregar(perfilId) {
    const dados = await base.carregar(perfilId);
    if (dados && estado === 'bloqueado') return { ...dados, modo: 'familia_sem_autorizacao' };
    return dados;
  },
};

const dia = 24 * 60 * 60 * 1000;
const agora = Date.now();
const iso = (deslocamento: number) => new Date(agora + deslocamento * dia).toISOString();
const acessos: AcessoListado[] =
  estado === 'vazio'
    ? []
    : [
        {
          id: 'exemplo-1',
          papel: 'trabalho',
          rotulo: null,
          secoes: ['nucleo', 'trabalho'],
          criadoEm: iso(-3),
          expiraEm: iso(4),
          revogadoEm: null,
          ultimoVistoEm: iso(-1),
          vezesVisto: 2,
        },
        {
          id: 'exemplo-2',
          papel: 'professor',
          rotulo: null,
          secoes: ['nucleo', 'escola', 'crise'],
          criadoEm: iso(-10),
          expiraEm: iso(20),
          revogadoEm: iso(-8),
          ultimoVistoEm: iso(-9),
          vezesVisto: 1,
        },
      ];

const fonte = criarFonteMemoria({
  acessos,
  semPermissaoParaListar: estado === 'sem-permissao',
  falharAoListar: estado === 'erro-lista',
});

const router = createMemoryRouter(
  [
    {
      element: <Layout />,
      children: [
        { path: '/perfil/:id', element: <PerfilPagina fonte={fontePerfil} /> },
        {
          path: '/perfil/:id/compartilhar',
          element: (
            <CompartilharPagina
              fontePerfil={fontePerfil}
              fonte={fonte}
              origem="https://exemplo.test"
            />
          ),
        },
      ],
    },
  ],
  {
    initialEntries: [
      params.get('tela') === 'perfil' ? `/perfil/${id}` : `/perfil/${id}/compartilhar`,
    ],
  },
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
