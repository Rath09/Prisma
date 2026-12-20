// Textos fixos da tela do convidado (S13). NUNCA texto de pergunta: títulos de seção e respostas vêm
// do motor (src/engine/perfil.ts). Linguagem da regra 6 do CLAUDE.md. Escrita para quem nunca viu o
// app e precisa entender em menos de 1 minuto o que está vendo e por quê. Só português do Brasil.
import { NOMES_DOS_PAPEIS } from '../compartilhar/textos-compartilhar';

export const TEXTOS_CONVIDADO = {
  tituloSemNome: 'Perfil compartilhado com você',
  liberadoPara: 'Liberado para',
  ultimaRevisao: 'Última revisão',

  comoLerTitulo: 'Como ler este perfil',
  comoLerSelos:
    'Sem selo: foi a própria pessoa. "Com apoio de…": a pessoa respondeu com ajuda. "A família diz": alguém da família respondeu, e a resposta da pessoa aparece ao lado.',
  comoLerPartes: 'Você vê só as partes que foram liberadas para você. Não precisa de conta.',
  comoLerParar:
    'Quem compartilhou pode parar a qualquer momento. Depois disso, este link deixa de abrir.',

  /** Botão que abre e fecha as seções inteiras abaixo do cartão curto (D32). */
  perfilCompleto: 'Ver perfil completo',

  condicaoNota: 'Esta parte aparece porque a pessoa escolheu contar.',

  vazioTitulo: 'Ainda não há nada para mostrar',
  vazioTexto: 'As partes liberadas para você ainda não têm respostas. Volte mais tarde.',

  inativoTitulo: 'Este link não está mais ativo',
  inativoTexto:
    'Pode ser que a pessoa tenha parado de compartilhar ou que o prazo do link tenha acabado. Peça um link novo para quem enviou este.',

  erroTitulo: 'Não deu para abrir o perfil agora.',
  erroTexto: 'Confira sua conexão e tente de novo.',
  tentarDeNovo: 'Tentar de novo',
} as const;

/** Assunto da aba do navegador em cada estado; o " — Prisma" é posto por `tituloDaPagina`. */
export function assuntoDaAba(
  situacao: 'carregando' | 'erro' | 'inativo' | 'ativo',
  nome: string | null,
): string {
  switch (situacao) {
    case 'carregando':
      return 'Abrindo o perfil';
    case 'erro':
      return 'Não deu para abrir o perfil';
    case 'inativo':
      return 'Link não está mais ativo';
    case 'ativo':
      return tituloDoConvidado(nome);
  }
}

export function tituloDoConvidado(nome: string | null): string {
  return nome ? `Perfil de ${nome}` : TEXTOS_CONVIDADO.tituloSemNome;
}

export function textoApresentacao(nome: string | null): string {
  return `Este perfil ajuda você a conhecer ${nome ?? 'a pessoa'} e a saber o que ajuda no dia a dia.`;
}

/** Nome do papel do acesso; um papel que a tela não conhece volta como veio. */
export function nomeDoPapel(papel: string): string {
  return (NOMES_DOS_PAPEIS as Record<string, string | undefined>)[papel] ?? papel;
}
