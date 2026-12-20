// Entrada SÓ DE DESENVOLVIMENTO para ver "Comunicar agora" sem login:
//   npm run dev  ->  http://localhost:5173/exemplos/comunicar.html?perfil=bruno   (ou theo: modo figuras)
// `&estado=carregando` ou `&estado=erro` mostram esses estados. Usa os perfis fictícios Theo e Bruno.
// Não entra no build de produção (o Vite só empacota o index.html).
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { Layout } from '../../app/Layout';
import type { FontePerfilDono } from '../perfil/dados';
import { ID_BRUNO, ID_THEO, criarFonteFixtures } from '../perfil/fonte-fixtures';
import { chaveCartoes } from './cartoes-proprios';
import { ComunicarPagina } from './ComunicarPagina';
import '../../styles.css';

// Para as capturas (navegador sem clique):
//   &contraste=1  liga o contraste alto da barra     &cartao=1  põe um cartão da pessoa no aparelho
//   &abrir=N      abre a frase pronta N (0 a 5) em tela cheia
//   &form=1       abre o formulário                  &form=vazio  e tenta salvar vazio (aviso)
const params = new URLSearchParams(window.location.search);
const id = params.get('perfil') === 'theo' ? ID_THEO : ID_BRUNO;
try {
  if (params.get('contraste') === '1') {
    window.localStorage.setItem(
      'adaptacao-tela',
      JSON.stringify({ tamanho: null, contraste: true, dislexia: false }),
    );
  }
  if (params.get('cartao') === '1') {
    window.localStorage.setItem(
      chaveCartoes(id),
      JSON.stringify([{ id: 'exemplo', texto: 'Posso usar meu fone de ouvido?' }]),
    );
  }
} catch {
  // sem localStorage: a página abre sem esses extras
}

/** Aperta o botão quando ele aparecer (a tela carrega o perfil antes). */
function apertarQuandoAparecer(achar: () => HTMLElement | null | undefined, depois?: () => void) {
  const vez = window.setInterval(() => {
    const botao = achar();
    if (!botao) return;
    window.clearInterval(vez);
    botao.click();
    if (depois) window.setTimeout(depois, 100);
  }, 100);
}

const abrir = params.get('abrir');
if (abrir !== null) {
  apertarQuandoAparecer(
    () => document.querySelectorAll<HTMLElement>('.comunicar-cartao')[Number(abrir)],
  );
}
const form = params.get('form');
if (form) {
  apertarQuandoAparecer(
    () => document.getElementById('comunicar-novo'),
    form === 'vazio'
      ? () => document.querySelector<HTMLElement>('.comunicar-form [type="submit"]')?.click()
      : undefined,
  );
}
const estado = params.get('estado');
const fixtures = criarFonteFixtures({ falharAoCarregar: estado === 'erro' });
const fonte: FontePerfilDono =
  estado === 'carregando' ? { ...fixtures, carregar: () => new Promise(() => {}) } : fixtures;

const router = createMemoryRouter(
  [
    {
      element: <Layout />,
      children: [{ path: '/perfil/:id/comunicar', element: <ComunicarPagina fonte={fonte} /> }],
    },
  ],
  { initialEntries: [`/perfil/${id}/comunicar`] },
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
