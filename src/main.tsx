import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { iniciarAdaptacaoTela } from './app/adaptacao-tela';
import { router } from './app/routes';
import { limparFalaAoSair } from './lib/fala';
import '@fontsource/atkinson-hyperlegible/latin-400.css';
import '@fontsource/atkinson-hyperlegible/latin-700.css';
import '@fontsource-variable/nunito/wght.css';
import './styles.css';

// Fila de fala do navegador vazia ao abrir, ao fechar e ao esconder a página (nada fala sozinho depois).
limparFalaAoSair();

// Tamanho, contraste e dislexia guardados no aparelho entram antes da primeira pintura da tela (D34).
iniciarAdaptacaoTela();

const raiz = document.getElementById('root');
if (!raiz) throw new Error('Elemento #root não encontrado no index.html');

createRoot(raiz).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
