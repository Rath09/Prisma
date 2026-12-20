// Cartões que a pessoa cria em "Comunicar agora" (D34). Ficam só no aparelho (localStorage), um
// grupo por perfil; nada vai para o banco. Só lógica, sem React.

export interface CartaoProprio {
  id: string;
  texto: string;
}

/** Tamanho máximo da frase (PROPOSTA: o mesmo teto de 140 da "dica que funcionou"). */
export const MAX_FRASE = 140;

/** Chave própria no `localStorage`, uma por perfil. */
export function chaveCartoes(perfilId: string): string {
  return `comunicar-cartoes:${perfilId}`;
}

function ehCartao(valor: unknown): valor is CartaoProprio {
  if (typeof valor !== 'object' || valor === null) return false;
  const v = valor as Record<string, unknown>;
  return typeof v.id === 'string' && typeof v.texto === 'string' && v.texto.trim() !== '';
}

/**
 * Lê os cartões guardados deste perfil. Sem `localStorage` (modo privado, bloqueado), valor
 * ilegível ou fora do formato: lista vazia (a tela segue com as frases prontas).
 */
export function lerCartoesProprios(perfilId: string): CartaoProprio[] {
  try {
    const bruto = window.localStorage.getItem(chaveCartoes(perfilId));
    if (!bruto) return [];
    const dado: unknown = JSON.parse(bruto);
    return Array.isArray(dado) ? dado.filter(ehCartao) : [];
  } catch {
    return [];
  }
}

/**
 * Lista dos perfis cujos cartões foram guardados no teste sem conta. Serve para, ao sair do teste
 * (D20: o teste some), apagar só os cartões dele e nunca os de uma conta no mesmo aparelho. Cartões
 * guardados antes desta lista (sem dono conhecido) ficam como estão.
 */
export const CHAVE_CARTOES_ANONIMOS = 'comunicar-cartoes-anonimos';

function lerPerfisAnonimos(): string[] {
  try {
    const dado: unknown = JSON.parse(window.localStorage.getItem(CHAVE_CARTOES_ANONIMOS) ?? '[]');
    return Array.isArray(dado) ? dado.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Guarda a lista. Devolve false se o aparelho não deixou (o cartão vale só até fechar a tela).
 * `anonimo`: quem guarda está no teste sem conta, então o perfil entra na lista dos que somem ao sair.
 */
export function salvarCartoesProprios(
  perfilId: string,
  cartoes: CartaoProprio[],
  anonimo = false,
): boolean {
  try {
    // Registra na lista primeiro: se ela falhar, nada é gravado e nenhum cartão fica sem registro
    // (sem registro, o Sair não saberia apagá-lo).
    if (anonimo) {
      const perfis = lerPerfisAnonimos();
      if (!perfis.includes(perfilId)) {
        window.localStorage.setItem(CHAVE_CARTOES_ANONIMOS, JSON.stringify([...perfis, perfilId]));
      }
    }
    window.localStorage.setItem(chaveCartoes(perfilId), JSON.stringify(cartoes));
    return true;
  } catch {
    return false;
  }
}

/** Apaga os cartões guardados no teste sem conta (ao sair dele). Não toca nos de contas. */
export function apagarCartoesAnonimos(): void {
  try {
    lerPerfisAnonimos().forEach((id) => window.localStorage.removeItem(chaveCartoes(id)));
    window.localStorage.removeItem(CHAVE_CARTOES_ANONIMOS);
  } catch {
    // Sem localStorage: não há o que apagar.
  }
}

/** Limpa espaços nas pontas e repetidos no meio; corta no tamanho máximo. */
export function limparFrase(texto: string): string {
  return texto.replace(/\s+/g, ' ').trim().slice(0, MAX_FRASE);
}

let contador = 0;

/** Cria um cartão novo com id único no aparelho. */
export function criarCartao(texto: string, agora: number = Date.now()): CartaoProprio {
  contador += 1;
  return { id: `c${agora.toString(36)}${contador.toString(36)}`, texto: limparFrase(texto) };
}
