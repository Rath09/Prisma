import { createBrowserRouter, type RouteObject } from 'react-router';
import { Layout } from './Layout';
import { GuardaLogin } from './GuardaLogin';
import { Inicio } from '../features/inicio/Inicio';
import { NaoEncontrada } from '../features/inicio/NaoEncontrada';
import { EntrarPagina } from '../features/entrar/EntrarPagina';
import { MeusPerfisPagina } from '../features/entrar/MeusPerfisPagina';
import { AberturaPagina } from '../features/abertura/AberturaPagina';
import { QuestionarioPagina } from '../features/questionario/QuestionarioPagina';
import { PerfilPagina } from '../features/perfil';
import { DemonstracaoPagina } from '../features/demonstracao/DemonstracaoPagina';
import { CreditosPagina } from '../features/creditos/CreditosPagina';
import { AvatarPagina } from '../features/avatar';
import { CompartilharPagina } from '../features/compartilhar';
import { ConvidadoPagina } from '../features/convidado';
import { DicasPagina } from '../features/dicas';
import { ComunicarPagina } from '../features/comunicar';

// Rotas das próximas fases (ver docs/arquitetura.md §3) entram como filhas do Layout,
// para que todas as telas tenham os rodapés de ajuda e a sessão de login.
// `rotas` fica exportado para os testes montarem o mesmo app num roteador de memória.
// Rotas que precisam de conta ficam dentro de `GuardaLogin` (S10): as próximas de `/perfil/*`
// (perfil, resumo, compartilhar, dicas) entram aqui também. `/v/:token` e `/creditos` ficam fora.
export const rotas: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Inicio /> },
      { path: '/entrar', element: <EntrarPagina /> },
      { path: '/demonstracao', element: <DemonstracaoPagina /> },
      { path: '/creditos', element: <CreditosPagina /> },
      { path: '/v/:token', element: <ConvidadoPagina /> },
      {
        element: <GuardaLogin />,
        children: [
          { path: '/perfis', element: <MeusPerfisPagina /> },
          { path: '/perfil/novo', element: <AberturaPagina /> },
          { path: '/perfil/:id/questionario', element: <QuestionarioPagina /> },
          { path: '/perfil/:id', element: <PerfilPagina /> },
          { path: '/perfil/:id/avatar', element: <AvatarPagina /> },
          { path: '/perfil/:id/compartilhar', element: <CompartilharPagina /> },
          { path: '/perfil/:id/dicas', element: <DicasPagina /> },
          { path: '/perfil/:id/comunicar', element: <ComunicarPagina /> },
        ],
      },
      { path: '*', element: <NaoEncontrada /> },
    ],
  },
];

export const router = createBrowserRouter(rotas);
