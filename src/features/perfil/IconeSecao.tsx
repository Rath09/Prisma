import type { ReactNode } from 'react';

/**
 * Ícone de linha do título de cada seção do perfil (S39, D27: cara de app). Só enfeite: o título ao
 * lado diz tudo, então o círculo é `aria-hidden`. Escolhido pelo `id` da seção; seção que o desenho
 * ainda não conhece ganha o ícone de "página". Tudo traço de 2 px, sem texto dentro da imagem.
 */
const DESENHOS: Record<string, ReactNode> = {
  // Sobre mim: pessoa
  nucleo: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 20c.8-3.7 3.6-5.6 7-5.6s6.2 1.9 7 5.6" />
    </>
  ),
  // Escola e estudo: livro aberto
  escola: (
    <>
      <path d="M12 6.5C10 5 7.3 4.6 4 4.8v12.4c3.3-.2 6 .2 8 1.7 2-1.5 4.7-1.9 8-1.7V4.8c-3.3-.2-6 .2-8 1.7Z" />
      <path d="M12 6.5v12.4" />
    </>
  ),
  // Trabalho: maleta
  trabalho: (
    <>
      <rect x="3.5" y="7.5" width="17" height="12" rx="3" />
      <path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5" />
      <path d="M3.5 12.5h17" />
    </>
  ),
  // Esporte e lazer: bola
  lazer: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.8 10.5c3.6.3 6.4 2.4 8.2 5.6M20.2 10.5c-3.6.3-6.4 2.4-8.2 5.6M12 3.5v17" />
    </>
  ),
  // Saúde e consultas: cruz
  saude: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  // Terapia: balão de conversa
  terapia: (
    <>
      <path d="M5 5.5h14a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-6.5L8 20.5V17H5a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2Z" />
      <path d="M8 10h8M8 13h5" />
    </>
  ),
  // Casa e cuidadores: casa
  casa: (
    <>
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5.5 10v9.5h13V10" />
      <path d="M10 19.5v-5h4v5" />
    </>
  ),
  // Momentos de crise: boia
  crise: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M6 6l3.5 3.5M18 6l-3.5 3.5M6 18l3.5-3.5M18 18l-3.5-3.5" />
    </>
  ),
  // Saúde (opcional): cadeado
  opcional_sensivel: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="3" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
};

const PADRAO = (
  <>
    <rect x="5" y="3.5" width="14" height="17" rx="3" />
    <path d="M9 9h6M9 13h6M9 17h3.5" />
  </>
);

export function IconeSecao({ id }: { id: string }) {
  return (
    <span className="secao-perfil-icone" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        {DESENHOS[id] ?? PADRAO}
      </svg>
    </span>
  );
}
