// Entrada SÓ DE DESENVOLVIMENTO para ver a página de exemplo sem mexer no routes.tsx:
//   npm run dev  ->  http://localhost:5173/exemplos/componentes.html
// Não entra no build de produção (o Vite só empacota o index.html).
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { Layout } from '../../app/Layout';
import { ExemploComponentes } from './ExemploComponentes';
import '../../styles.css';

const router = createMemoryRouter([
  { element: <Layout />, children: [{ path: '/', element: <ExemploComponentes /> }] },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
