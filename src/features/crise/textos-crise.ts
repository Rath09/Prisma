// Textos do botão e do diálogo "Em caso de crise" (S51, D33). O aviso fixo da regra 7 vem de
// TEXTOS_INTERFACE (AvisoCrise) e CVV/SAMU de TEXTOS_AJUDA: aqui só o que é deste diálogo.
// Linguagem da regra 6: o que ajuda, nunca déficit.

export const TEXTOS_CRISE = {
  botao: 'Em caso de crise',
  titulo: 'Em caso de crise',
  fechar: 'Fechar',
  ouvir: 'Ouvir',
  ouvirNome: 'Ouvir o que ajuda em caso de crise',
  // Convite do dono que ainda não respondeu (S15b): vai no lugar das respostas, no mesmo diálogo.
  conviteTitulo: 'Ainda não há respostas aqui',
  // Sem "quem puder ver": o perfil montado pela família sem autorização não compartilha (regra 1).
  convite: 'Conte o que ajuda num momento de crise. O que você responder fica reunido neste botão.',
  // Quem chega aqui pode já ter marcado "Momentos de crise"; o pedido é responder, não marcar.
  conviteDica: 'No questionário, responda as perguntas de Momentos de crise.',
  conviteLink: 'Responder no questionário',
} as const;

/** Frase de apoio sob o título: de quem são as respostas. */
export function textoApoioCrise(nome: string | null): string {
  return nome
    ? `O que ajuda ${nome} num momento de crise, nas palavras de quem respondeu.`
    : 'O que ajuda num momento de crise, nas palavras de quem respondeu.';
}
