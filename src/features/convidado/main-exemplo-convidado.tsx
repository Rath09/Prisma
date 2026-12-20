// Entrada SÓ DE DESENVOLVIMENTO para ver a tela do convidado sem mexer no routes.tsx:
//   npm run dev  ->  http://localhost:5173/exemplos/convidado.html
// Modos (na query):
//   ?perfil=theo|bruno   perfis fictícios em memória (padrão: theo)
//   &papel=professor     papel do acesso (padrão: professor)
//   &secoes=nucleo,escola   seções do acesso (padrão: nucleo)  [+ diagnostico libera a condição]
//                           [+ crise libera o botão "Em caso de crise", com respostas de exemplo]
//   &estado=inativo | erro | vazio | carregando (fica carregando para sempre)
//   ?token=...           usa a RPC `ver_perfil` de verdade (Supabase do .env.local), sem login
// Não entra no build de produção (o Vite só empacota o index.html).
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { Layout } from '../../app/Layout';
import { RESPOSTAS_BRUNO, RESPOSTAS_THEO } from '../../engine/fixtures';
import { comModuloCrise } from '../crise/respostas-exemplo';
import { QUESTIONARIO } from '../questionario/dados';
import { ConvidadoPagina } from './ConvidadoPagina';
import type { FonteConvidado } from './dados';
import { criarFonteMemoriaConvidado } from './fonte-memoria';
import '../../styles.css';

const params = new URLSearchParams(window.location.search);
const tokenReal = params.get('token');
const estado = params.get('estado');
const bruno = params.get('perfil') === 'bruno';
const secoes = (params.get('secoes') ?? 'nucleo').split(',').filter(Boolean);

const dia = 24 * 60 * 60 * 1000;
const revisoes = Object.fromEntries(
  secoes.map((s, i) => [s, new Date(Date.now() - (3 + i) * dia).toISOString()]),
);

const fonteMemoria: FonteConvidado = criarFonteMemoriaConvidado({
  questionario: QUESTIONARIO,
  // Com `crise` em `secoes`, o perfil ganha as respostas de crise (K01 a K04) de exemplo (S51).
  respostas:
    estado === 'vazio'
      ? []
      : comModuloCrise(bruno ? RESPOSTAS_BRUNO : RESPOSTAS_THEO, secoes.includes('crise')),
  nome: bruno ? 'Bruno' : 'Theo',
  papel: params.get('papel') ?? 'professor',
  secoes,
  revisoes,
  inativo: estado === 'inativo',
  falhar: estado === 'erro',
  atrasoMs: estado === 'carregando' ? 600_000 : undefined,
});

const router = createMemoryRouter(
  [
    {
      element: <Layout />,
      children: [
        {
          path: '/v/:token',
          // Com ?token= a página usa a fonte do app (a RPC de verdade); sem, a fonte em memória.
          element: tokenReal ? <ConvidadoPagina /> : <ConvidadoPagina fonte={fonteMemoria} />,
        },
      ],
    },
  ],
  { initialEntries: [`/v/${tokenReal ?? 'token-de-exemplo-com-mais-de-vinte-letras'}`] },
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
