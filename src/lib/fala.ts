// Fala (Web Speech API): lê um texto em voz alta, só com voz pt-BR. Sem React.
// Se o aparelho não tem voz pt-BR, `vozPtBrDisponivel()` devolve false e o botão "Ouvir" some:
// melhor não oferecer do que ler em sotaque errado (regra de acessibilidade do CLAUDE.md).

export const IDIOMA_FALA = 'pt-BR';

function sintese(): SpeechSynthesis | null {
  const s = (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
  return s ?? null;
}

function ehPtBr(voz: Pick<SpeechSynthesisVoice, 'lang'>): boolean {
  // Alguns sistemas escrevem "pt_BR" (Android). Português de Portugal (pt-PT) não serve.
  return voz.lang.replace('_', '-').toLowerCase() === 'pt-br';
}

/** Velocidade da leitura: um pouco abaixo do normal, mais fácil de acompanhar. */
export const VELOCIDADE_FALA = 0.95;

const VOZ_NATURAL = /natural|online/i; // vozes neurais do Edge ("Microsoft Francisca Online (Natural)")
const VOZ_GOOGLE = /google/i; // "Google português do Brasil" (Chrome)
const VOZ_FEMININA = /\b(maria|luciana|francisca|thalita|fernanda|vit[óo]ria)\b/i;

/** Quanto mais alto, melhor: natural > Google > feminina conhecida > qualquer; depois desempates. */
function pontosDaVoz(v: SpeechSynthesisVoice): number {
  const grupo = VOZ_NATURAL.test(v.name)
    ? 4
    : VOZ_GOOGLE.test(v.name)
      ? 3
      : VOZ_FEMININA.test(v.name)
        ? 2
        : 1;
  // Dentro do grupo: voz feminina conhecida, depois a do aparelho e a padrão (só desempate).
  return (
    grupo * 100 +
    (VOZ_FEMININA.test(v.name) ? 10 : 0) +
    (v.localService ? 2 : 0) +
    (v.default ? 1 : 0)
  );
}

/**
 * Escolhe a melhor voz pt-BR disponível. Ordem: nome com "Natural" ou "Online"; "Google português
 * do Brasil"; vozes femininas conhecidas; qualquer pt-BR. `localService` e `default` só desempatam.
 */
export function escolherVozPtBr(
  vozes: readonly SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
  let melhor: SpeechSynthesisVoice | null = null;
  for (const v of vozes.filter(ehPtBr)) {
    if (melhor === null || pontosDaVoz(v) > pontosDaVoz(melhor)) melhor = v;
  }
  return melhor;
}

/** O navegador tem Web Speech de fala? (não diz nada sobre a voz) */
export function falaSuportada(): boolean {
  return sintese() !== null && typeof globalThis.SpeechSynthesisUtterance === 'function';
}

/** Tem voz pt-BR agora? Em alguns navegadores a lista chega depois: ouça `aoMudarVozes`. */
export function vozPtBrDisponivel(): boolean {
  const s = sintese();
  if (!s || !falaSuportada()) return false;
  return escolherVozPtBr(s.getVoices()) !== null;
}

/** Avisa quando a lista de vozes muda (ela costuma chegar depois da página). Devolve o "desligar". */
export function aoMudarVozes(ouvinte: () => void): () => void {
  const s = sintese();
  if (!s || typeof s.addEventListener !== 'function') return () => {};
  s.addEventListener('voiceschanged', ouvinte);
  return () => s.removeEventListener('voiceschanged', ouvinte);
}

export interface OpcoesFala {
  /** Chamado quando a fala termina, é cortada ou dá erro. */
  aoTerminar?: () => void;
}

// Numera as falas pedidas por esta página: só a última é a "atual".
let falaAtual = 0;

/**
 * Lê o texto. Devolve false (sem fazer nada) se não houver voz pt-BR.
 *
 * `speak()` ENFILEIRA, e a fila é do navegador (no Chrome sobrevive a troca de aba). Por isso aqui
 * há sempre `cancel()` antes de `speak()`: nunca fica mais de uma fala na fila. O `resume()` (fila
 * "pausada" do Chrome) só vem depois, e só se a fila estiver vazia: resumir uma fila com falas
 * antigas é o que as soltava todas de uma vez, minutos depois.
 */
export function falar(texto: string, opcoes: OpcoesFala = {}): boolean {
  const s = sintese();
  if (!s || !falaSuportada() || texto.trim() === '') return false;
  const voz = escolherVozPtBr(s.getVoices());
  if (!voz) return false;
  s.cancel();
  if (s.pending) s.cancel(); // o motor preso do Chrome às vezes não esvazia na 1ª vez
  if (s.paused && !s.pending) s.resume();
  const minha = ++falaAtual;
  const fala = new SpeechSynthesisUtterance(texto);
  fala.lang = IDIOMA_FALA;
  fala.voice = voz;
  fala.rate = VELOCIDADE_FALA;
  // Uma fala antiga que começa a tocar depois de outra ter sido pedida é lixo da fila: corta.
  fala.onstart = () => {
    if (falaAtual !== minha) s.cancel();
  };
  if (opcoes.aoTerminar) {
    fala.onend = opcoes.aoTerminar;
    fala.onerror = opcoes.aoTerminar;
  }
  s.speak(fala);
  return true;
}

/** Para qualquer fala em curso (ao trocar de tela, por exemplo). Sem efeito se não houver fala. */
export function cancelarFala(): void {
  falaAtual += 1;
  sintese()?.cancel();
}

/**
 * Limpa a fila agora (ao abrir a app) e de novo sempre que a página é fechada, recarregada ou
 * escondida, para nada ficar na fila do navegador esperando para falar sozinho depois.
 * Chame uma vez ao montar a app. Devolve o "desligar".
 */
export function limparFalaAoSair(): () => void {
  cancelarFala();
  const aoSair = () => cancelarFala();
  const aoMudarVisibilidade = () => {
    if (document.visibilityState === 'hidden') cancelarFala();
  };
  window.addEventListener('pagehide', aoSair);
  document.addEventListener('visibilitychange', aoMudarVisibilidade);
  return () => {
    window.removeEventListener('pagehide', aoSair);
    document.removeEventListener('visibilitychange', aoMudarVisibilidade);
  };
}
