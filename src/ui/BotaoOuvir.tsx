import { useEffect, useRef, useState } from 'react';
import { TEXTOS_INTERFACE } from '../app/textos-interface';
import { cancelarFala, falar } from '../lib/fala';
import { useVozPtBr } from './useVozPtBr';
import './ui.css';

export interface BotaoOuvirProps {
  /** O que será lido (já escolhido pelo app: texto curto, família, infantil...). */
  texto: string;
  /** Rótulo do botão; padrão "Ouvir a pergunta". */
  rotulo?: string;
  /**
   * Nome acessível quando o botão aparece mais de uma vez na tela (ex.: "Ouvir esta seção: Escola").
   * Deve começar pelo texto visível. Enquanto fala, vale o texto visível ("Parar de ouvir").
   */
  nomeAcessivel?: string;
  /** Ler sozinho ao abrir a tela (Prefs.ouvirAuto). O navegador pode exigir um toque antes. */
  lerAoAbrir?: boolean;
  /** Chamado quando a pessoa toca no botão e a leitura de fato começa (a camada 3 conta esses toques). */
  aoComecar?: () => void;
}

function IconeAlto() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
      <path d="M3 9v6h4l5 4V5L7 9H3z" />
      <path
        d="M15 8.5a5 5 0 0 1 0 7M17.5 6a8.5 8.5 0 0 1 0 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Botão "Ouvir a pergunta" (Web Speech). Some se não houver voz pt-BR. A fala é cortada ao trocar
 * o texto (outra pergunta) e ao sair da tela.
 */
export function BotaoOuvir({
  texto,
  rotulo,
  nomeAcessivel,
  lerAoAbrir = false,
  aoComecar,
}: BotaoOuvirProps) {
  const temVoz = useVozPtBr();
  // Guarda QUAL texto está sendo lido: trocar de pergunta zera o botão sem precisar de efeito.
  const [lendo, setLendo] = useState<string | null>(null);
  const falando = lendo === texto;
  // Numera as leituras: o fim de uma leitura já cortada (o Chrome o avisa depois) não apaga a nova.
  const leitura = useRef(0);

  /** Começa a ler `texto`. Devolve false se não deu (sem voz pt-BR). */
  function ler(): boolean {
    leitura.current += 1;
    const minha = leitura.current;
    const comecou = falar(texto, {
      aoTerminar: () => {
        if (leitura.current === minha) setLendo(null);
      },
    });
    setLendo(comecou ? texto : null);
    return comecou;
  }

  function comecar() {
    if (ler()) aoComecar?.();
  }

  function parar() {
    leitura.current += 1;
    cancelarFala();
    setLendo(null);
  }

  // Qual texto já foi lido sozinho: a leitura automática fala 1 vez por pergunta, mesmo que o efeito
  // rode de novo sem a pergunta mudar (a lista de vozes chega, a preferência muda, re-render).
  const lidoSozinho = useRef<string | null>(null);

  useEffect(() => {
    // Mudou o texto (outra pergunta) ou saiu da tela: corta a fala. No StrictMode (dev) o React
    // desmonta e monta de novo: o cancelamento zera `lidoSozinho`, então a leitura recomeça.
    return () => {
      leitura.current += 1;
      lidoSozinho.current = null;
      cancelarFala();
    };
  }, [texto]);

  useEffect(() => {
    if (!temVoz || !lerAoAbrir || lidoSozinho.current === texto) return;
    lidoSozinho.current = texto;
    ler();
    // `ler` só depende de `texto`, que já está na lista.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto, temVoz, lerAoAbrir]);

  if (!temVoz) return null;

  return (
    <button
      type="button"
      className="botao botao-secundario pergunta-ouvir"
      aria-label={falando ? undefined : nomeAcessivel}
      // A decisão (ler ou parar) vem do estado do próprio botão, nunca de `speechSynthesis.speaking`:
      // no Chrome ele continua true um instante depois de cancel() e travava o 1º clique da pergunta.
      onClick={falando ? parar : comecar}
    >
      <IconeAlto />
      {falando ? TEXTOS_INTERFACE.pararDeOuvir : (rotulo ?? TEXTOS_INTERFACE.ouvirPergunta)}
    </button>
  );
}
