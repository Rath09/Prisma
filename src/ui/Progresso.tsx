import { textoProgresso } from '../app/textos-interface';
import './ui.css';

export interface ProgressoProps {
  /** Posição da pergunta no contador; null = esta tela não conta (aprofundamento, pausa): sem número. */
  posicao: number | null;
  total: number | null;
  /** Texto no lugar do número quando `posicao` é null (ex.: "Mais 1 pergunta sobre isso"); vem do app. */
  textoSemNumero?: string;
  /**
   * Telas com texto próprio ("Antes de começar: 3 de 9") que também querem a barra fina: a barra
   * mostra esta fração e o texto continua sendo `textoSemNumero`. Sem isso, só o texto aparece.
   */
  barraDe?: { posicao: number; total: number };
}

/**
 * "Pergunta X de N" sempre visível, com a barra decorativa embaixo. O texto fica numa região
 * `aria-live="polite"`: o leitor de tela avisa a troca de pergunta sem interromper.
 */
export function Progresso({ posicao, total, textoSemNumero, barraDe }: ProgressoProps) {
  const temNumero = posicao !== null && total !== null && total > 0;
  const texto = temNumero ? textoProgresso(posicao, total) : (textoSemNumero ?? '');
  const base = temNumero ? { posicao, total } : barraDe && barraDe.total > 0 ? barraDe : null;
  const percentual = base
    ? Math.min(100, Math.max(0, Math.round((base.posicao / base.total) * 100)))
    : 0;

  return (
    <div className="progresso">
      <p className="progresso-texto" aria-live="polite" aria-atomic="true">
        {texto}
      </p>
      {base && (
        <div className="progresso-trilha" aria-hidden="true">
          <div className="progresso-preenchido" style={{ width: `${percentual}%` }} />
        </div>
      )}
    </div>
  );
}
