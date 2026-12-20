// Reconhecimento de fala (Web Speech API): a pessoa fala e o navegador devolve o texto. Sem React.
// Só o suficiente para "Falar o nome". Se o navegador não tem, `reconhecimentoSuportado()` é false
// e a tela não oferece o botão. A voz passa pelo serviço do navegador (isso é dito na tela).

import { IDIOMA_FALA } from './fala';

interface AlternativaVoz {
  transcript: string;
}
interface ResultadoVoz {
  0: AlternativaVoz;
  length: number;
}
export interface EventoResultadoVoz {
  results: ArrayLike<ResultadoVoz>;
}

/** O pedaço de `SpeechRecognition` que usamos (o TypeScript não traz esse tipo). */
export interface ReconhecedorVoz {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: EventoResultadoVoz) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type FabricaReconhecedor = new () => ReconhecedorVoz;

function fabrica(): FabricaReconhecedor | null {
  const g = globalThis as {
    SpeechRecognition?: FabricaReconhecedor;
    webkitSpeechRecognition?: FabricaReconhecedor;
  };
  return g.SpeechRecognition ?? g.webkitSpeechRecognition ?? null;
}

export function reconhecimentoSuportado(): boolean {
  return fabrica() !== null;
}

export interface OpcoesReconhecimento {
  /** Texto reconhecido (um resultado só). */
  aoTexto: (texto: string) => void;
  /** Terminou, com ou sem texto, ou deu erro. */
  aoTerminar: (erro: string | null) => void;
}

/** Começa a ouvir (pt-BR, um resultado). Devolve "parar", ou null se o navegador não tem. */
export function ouvirUmaVez(opcoes: OpcoesReconhecimento): (() => void) | null {
  const Fabrica = fabrica();
  if (!Fabrica) return null;
  const r = new Fabrica();
  r.lang = IDIOMA_FALA;
  r.continuous = false;
  r.interimResults = false;
  r.maxAlternatives = 1;
  let erro: string | null = null;
  r.onresult = (e) => {
    const texto = e.results[0]?.[0]?.transcript?.trim() ?? '';
    if (texto !== '') opcoes.aoTexto(texto);
  };
  r.onerror = (e) => {
    erro = e.error ?? 'erro';
  };
  r.onend = () => opcoes.aoTerminar(erro);
  try {
    r.start();
  } catch {
    opcoes.aoTerminar('erro');
    return () => {};
  }
  return () => r.abort();
}
