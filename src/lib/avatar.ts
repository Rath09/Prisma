// Avatar do perfil (D23/D25, S36): sem foto, só cor + iniciais ou cor + figura (pictograma ARASAAC).
// O banco guarda um jsonb em `perfis.avatar` (migração 0005); aqui fica o tipo, a leitura defensiva
// do que chega (o JSON vem de fora: pode estar velho, vazio ou errado) e as iniciais do nome.
// Função pura: sem React e sem Supabase.

export const CORES_AVATAR = ['azul', 'verde', 'rosa', 'roxo', 'laranja', 'grafite'] as const;
export type CorAvatar = (typeof CORES_AVATAR)[number];

export const FIGURAS_AVATAR = [
  'trem',
  'futebol',
  'musica',
  'videogame',
  'desenhar',
  'tartaruga',
] as const;
export type FiguraAvatar = (typeof FIGURAS_AVATAR)[number];

/**
 * Cordões de identificação (D35, S55b). Ordem da tela de escolha: o girassol primeiro (o símbolo da
 * Lei 14.624/2023), depois os coloridos. Sem cordão = a chave `cordao` não existe no JSON.
 */
export const CORDOES_AVATAR = [
  'girassol',
  'azul',
  'roxo',
  'amarelo',
  'vermelho',
  'verde',
  'laranja',
  'rosa',
] as const;
export type CordaoAvatar = (typeof CORDOES_AVATAR)[number];

export type AvatarPerfil = (
  { tipo: 'iniciais'; cor: CorAvatar } | { tipo: 'figura'; figura: FiguraAvatar; cor: CorAvatar }
) & {
  /** Cordão no pescoço do avatar. Ausente = sem cordão (o padrão). Escolher conta como marcar (regra 4). */
  cordao?: CordaoAvatar;
};

/** Quem ainda não escolheu: iniciais sobre azul (o mesmo padrão da coluna no banco). */
export const AVATAR_PADRAO: AvatarPerfil = { tipo: 'iniciais', cor: 'azul' };

/**
 * Cor da faixa de cada cordão. Sempre desenhada com um contorno escuro por fora (claro no contraste
 * alto), então a faixa se separa do fundo e do círculo seja qual for a cor dos dois.
 */
export const COR_DO_CORDAO: Record<CordaoAvatar, string> = {
  girassol: '#1b7a3d', // faixa verde, com flores amarelas por cima
  azul: '#2f80ed',
  roxo: '#8e44ad',
  amarelo: '#ffd23f',
  vermelho: '#d62828',
  verde: '#3fae5a',
  laranja: '#f57c00',
  rosa: '#ec5fa3',
};

/** Cores do avatar. Texto branco sobre todas: de 5,3 a 13,6:1 (conferido na S34). */
export const COR_DO_AVATAR: Record<CorAvatar, string> = {
  azul: '#1d5fa8',
  verde: '#1f7a4d',
  rosa: '#a8326b',
  roxo: '#5b3fa0',
  laranja: '#a63e0a',
  grafite: '#2b2e33',
};

const ehCor = (v: unknown): v is CorAvatar => (CORES_AVATAR as readonly unknown[]).includes(v);
const ehFigura = (v: unknown): v is FiguraAvatar =>
  (FIGURAS_AVATAR as readonly unknown[]).includes(v);
export const ehCordao = (v: unknown): v is CordaoAvatar =>
  (CORDOES_AVATAR as readonly unknown[]).includes(v);

/**
 * Lê o avatar que veio do banco ou da RPC. Qualquer coisa fora da forma esperada (nulo, texto, cor
 * ou figura que não existe) vira o padrão: a tela nunca quebra por causa do avatar. Figura sem cor
 * válida mantém a figura e usa o azul; cor sem tipo conhecido vira iniciais na cor dada. Cordão
 * desconhecido (ou "nenhum") vira sem cordão: nunca se mostra um cordão que a pessoa não escolheu.
 */
export function lerAvatar(json: unknown): AvatarPerfil {
  if (typeof json !== 'object' || json === null || Array.isArray(json)) return AVATAR_PADRAO;
  const o = json as Record<string, unknown>;
  const cor = ehCor(o.cor) ? o.cor : AVATAR_PADRAO.cor;
  const base: AvatarPerfil =
    o.tipo === 'figura' && ehFigura(o.figura)
      ? { tipo: 'figura', figura: o.figura, cor }
      : { tipo: 'iniciais', cor };
  return ehCordao(o.cordao) ? { ...base, cordao: o.cordao } : base;
}

/** O mesmo avatar com outro cordão (`null` tira o cordão: a chave some do JSON). */
export function comCordao(avatar: AvatarPerfil, cordao: CordaoAvatar | null): AvatarPerfil {
  const base: AvatarPerfil =
    avatar.tipo === 'figura'
      ? { tipo: 'figura', figura: avatar.figura, cor: avatar.cor }
      : { tipo: 'iniciais', cor: avatar.cor };
  return cordao ? { ...base, cordao } : base;
}

/** Condições de A09 que têm um cordão próprio (D35). As demais, ou mais de uma, sugerem o girassol. */
const CORDAO_DA_CONDICAO: Partial<Record<string, CordaoAvatar>> = {
  autismo: 'azul',
  tdah: 'laranja',
  deficiencia_intelectual: 'amarelo',
};

/**
 * Cordão que a tela sugere a partir das condições marcadas em A09 (D35). Só sugere: quem escolhe é
 * a pessoa, e o padrão continua "sem cordão". Nenhuma condição (ou só "Prefiro não dizer"): sem
 * sugestão. Uma com cordão próprio: o dela. Outra condição, ou mais de uma: girassol.
 */
export function sugerirCordao(condicoes: readonly string[]): CordaoAvatar | null {
  const marcadas = [...new Set(condicoes)].filter((c) => c !== '' && c !== 'prefiro_nao_dizer');
  if (marcadas.length === 0) return null;
  if (marcadas.length > 1) return 'girassol';
  return CORDAO_DA_CONDICAO[marcadas[0] ?? ''] ?? 'girassol';
}

/** Caminho do pictograma da figura (arquivo em `public/pictogramas/`). */
export function caminhoFigura(figura: FiguraAvatar): string {
  return `/pictogramas/${figura}.png`;
}

// Palavras que ligam partes do sobrenome e não entram nas iniciais ("Maria da Silva" = MS).
const LIGACOES = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);

/**
 * Até 2 letras, em maiúscula, para o círculo do avatar. Duas ou mais palavras: a 1ª letra da primeira
 * e da última (sem "de", "da"...). Uma palavra só: as duas primeiras letras ("Bruno" = BR). O que
 * vem entre parênteses sai (a cópia de demonstração se chama "Theo (demonstração)"). Sem nenhuma
 * letra no nome: texto vazio (o avatar então mostra o pictograma de pessoa).
 */
export function iniciaisDoNome(nome: string | null | undefined): string {
  const limpo = (nome ?? '').replace(/\([^)]*\)/g, ' ');
  const palavras = (limpo.match(/\p{L}[\p{L}'’-]*/gu) ?? []).map((p) => p.replace(/^[-'’]+/, ''));
  const uteis = palavras.filter((p) => p !== '');
  if (uteis.length === 0) return '';
  const letras = (p: string) => [...p];
  const primeira = letras(uteis[0] ?? '');
  const resto = uteis.slice(1).filter((p) => !LIGACOES.has(p.toLocaleLowerCase('pt-BR')));
  const ultima = letras(resto[resto.length - 1] ?? '');
  const iniciais =
    ultima.length > 0 ? (primeira[0] ?? '') + (ultima[0] ?? '') : primeira.slice(0, 2).join('');
  return iniciais.toLocaleUpperCase('pt-BR');
}

/** Rótulo de leitor de tela do avatar quando ele aparece sozinho (sem o nome ao lado). */
export function rotuloDoAvatar(nome: string | null | undefined): string {
  const n = (nome ?? '').trim();
  return n ? `Avatar de ${n}` : 'Avatar';
}
