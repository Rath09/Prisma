// Adaptação da tela escolhida na barra do alto (S52, D34): tamanho do texto, contraste alto e fonte
// para dislexia. Vale por aparelho (localStorage) e por cima do preset do questionário.
// Só lógica, sem React: o que a barra mostra e o que vai para a raiz (`<html>`) saem daqui.

export const TAMANHOS = ['normal', 'grande', 'maior'] as const;
export type Tamanho = (typeof TAMANHOS)[number];

export interface AdaptacaoTela {
  /** `null` = a pessoa ainda não mexeu: sem `data-tamanho`, vale o `data-fonte` do preset. */
  tamanho: Tamanho | null;
  contraste: boolean;
  dislexia: boolean;
}

export const ADAPTACAO_TELA_INICIAL: AdaptacaoTela = {
  tamanho: null,
  contraste: false,
  dislexia: false,
};

/** Chave própria no `localStorage` (por aparelho, não por perfil). */
export const CHAVE_ADAPTACAO_TELA = 'adaptacao-tela';

function ehTamanho(valor: unknown): valor is Tamanho {
  return typeof valor === 'string' && (TAMANHOS as readonly string[]).includes(valor);
}

/** Lê o que ficou guardado. Sem `localStorage`, valor ilegível ou fora do esperado: tudo desligado. */
export function lerAdaptacaoTela(): AdaptacaoTela {
  try {
    const bruto = window.localStorage.getItem(CHAVE_ADAPTACAO_TELA);
    if (!bruto) return ADAPTACAO_TELA_INICIAL;
    const dado: unknown = JSON.parse(bruto);
    if (typeof dado !== 'object' || dado === null) return ADAPTACAO_TELA_INICIAL;
    const { tamanho, contraste, dislexia } = dado as Record<string, unknown>;
    return {
      tamanho: ehTamanho(tamanho) ? tamanho : null,
      contraste: contraste === true,
      dislexia: dislexia === true,
    };
  } catch {
    return ADAPTACAO_TELA_INICIAL;
  }
}

/** Guarda a escolha. Se o aparelho não deixa gravar, a tela continua adaptada, só não lembra. */
export function gravarAdaptacaoTela(estado: AdaptacaoTela): void {
  try {
    window.localStorage.setItem(CHAVE_ADAPTACAO_TELA, JSON.stringify(estado));
  } catch {
    // sem localStorage (modo privado, cota cheia): segue sem lembrar
  }
}

/**
 * Liga ou tira os atributos na raiz. Só mexe nos três da barra (`data-tamanho`, `data-contraste`,
 * `data-dislexia`); `data-fonte`, `data-figuras` e `data-leitura` são do preset do questionário.
 */
export function aplicarAdaptacaoTela(estado: AdaptacaoTela): void {
  const raiz = document.documentElement;
  if (estado.tamanho) raiz.setAttribute('data-tamanho', estado.tamanho);
  else raiz.removeAttribute('data-tamanho');
  if (estado.contraste) raiz.setAttribute('data-contraste', 'alto');
  else raiz.removeAttribute('data-contraste');
  if (estado.dislexia) raiz.setAttribute('data-dislexia', 'sim');
  else raiz.removeAttribute('data-dislexia');
}

/** Quantos ajustes estão ligados (tamanho só conta se for diferente do padrão). */
export function contarAjustes(estado: AdaptacaoTela, tamanhoEfetivo: Tamanho): number {
  return (
    (tamanhoEfetivo !== 'normal' ? 1 : 0) + (estado.contraste ? 1 : 0) + (estado.dislexia ? 1 : 0)
  );
}

/**
 * Tamanho que está valendo de fato: o da barra, ou (sem escolha) o do preset, lido do `data-fonte`.
 */
export function tamanhoEfetivo(estado: AdaptacaoTela, fontePreset: string | null): Tamanho {
  if (estado.tamanho) return estado.tamanho;
  return fontePreset === 'grande' ? 'grande' : 'normal';
}

/** Liga a adaptação guardada o quanto antes (ao carregar o módulo), para a tela não piscar. */
export function iniciarAdaptacaoTela(): void {
  if (typeof document === 'undefined') return;
  aplicarAdaptacaoTela(lerAdaptacaoTela());
}
