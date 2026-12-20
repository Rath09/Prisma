import { matchPath } from 'react-router';
import { TEXTOS_BARRA } from './textos-barra';

// Qual barra de navegação aparece embaixo no celular (D26). Função pura: só olha o endereço e se
// há sessão aberta. O desenho (e o "só em tela estreita") fica em BarraInferior.tsx e no CSS.

export type IconeBarra = 'inicio' | 'perfis' | 'perfil' | 'compartilhar';

export interface ItemBarra {
  chave: IconeBarra;
  para: string;
  texto: string;
}

/**
 * Telas sem a barra, de propósito:
 * - o convidado (`/v/:token`): quem recebe o link não tem conta nem navegação do app;
 * - o questionário e a abertura: uma pergunta por tela, sem atalhos que tirem a pessoa do caminho
 *   (as respostas se salvam sozinhas e a tela já tem "Parar e continuar depois");
 * - `/entrar`: ainda não há o que navegar.
 */
const SEM_BARRA = ['/v/:token', '/entrar', '/perfil/novo', '/perfil/:id/questionario'];

function idDoPerfil(pathname: string): string | null {
  const m = matchPath({ path: '/perfil/:id/*' }, pathname);
  const id = m?.params.id;
  return id && id !== 'novo' ? id : null;
}

/** Itens da barra para este endereço, ou `null` quando ela não deve aparecer. */
export function itensDaBarra(pathname: string, logado: boolean): ItemBarra[] | null {
  if (!logado) return null;
  if (SEM_BARRA.some((path) => matchPath({ path }, pathname))) return null;

  const itens: ItemBarra[] = [
    { chave: 'inicio', para: '/', texto: TEXTOS_BARRA.inicio },
    { chave: 'perfis', para: '/perfis', texto: TEXTOS_BARRA.meusPerfis },
  ];
  const id = idDoPerfil(pathname);
  if (id) {
    itens.push(
      { chave: 'perfil', para: `/perfil/${id}`, texto: TEXTOS_BARRA.perfil },
      {
        chave: 'compartilhar',
        para: `/perfil/${id}/compartilhar`,
        texto: TEXTOS_BARRA.compartilhar,
      },
    );
  }
  return itens;
}
