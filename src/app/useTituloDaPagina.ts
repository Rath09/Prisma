import { useEffect } from 'react';
import { APP_NAME } from './constantes';

/** "Assunto — Prisma": o título da aba, que o leitor de tela lê primeiro ao abrir a página. */
export function tituloDaPagina(assunto: string): string {
  return `${assunto} — ${APP_NAME}`;
}

/** Muda o título da aba enquanto a tela está aberta e devolve o padrão (`APP_NAME`) ao sair. */
export function useTituloDaPagina(titulo: string) {
  useEffect(() => {
    document.title = titulo;
    return () => {
      document.title = APP_NAME;
    };
  }, [titulo]);
}
