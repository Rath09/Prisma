// Textos da tela "Comunicar agora" (D34). Linguagem da regra 6 do CLAUDE.md: primeira pessoa,
// frases curtas (leitura fácil, até 8 palavras), foco no que me ajuda, nada de déficit.
// Frases sem flexão de gênero de propósito: o cartão serve para qualquer pessoa, sem depender da A04.
// O produto está só em português do Brasil.

export type IdFrasePronta =
  'silencio' | 'nao_entendi' | 'pausa' | 'devagar' | 'por_escrito' | 'sobrecarga';

export const FRASES_PRONTAS: ReadonlyArray<{ id: IdFrasePronta; texto: string }> = [
  { id: 'silencio', texto: 'Preciso de silêncio agora.' },
  { id: 'nao_entendi', texto: 'Não entendi. Pode explicar de outro jeito?' },
  { id: 'pausa', texto: 'Preciso de uma pausa.' },
  { id: 'devagar', texto: 'Por favor, fale mais devagar.' },
  { id: 'por_escrito', texto: 'Prefiro responder por escrito.' },
  { id: 'sobrecarga', texto: 'Estou em sobrecarga. É muita coisa agora.' },
];

/**
 * Termo de busca ARASAAC (pt) de cada frase, para o pictograma do modo figuras (S54b).
 * Todos já estão em public/pictogramas/manifesto.json: nada novo para baixar.
 */
export const BUSCA_ARASAAC_FRASES: Readonly<Record<IdFrasePronta, string>> = {
  silencio: 'silêncio',
  nao_entendi: 'explicar',
  pausa: 'descansar',
  devagar: 'devagar',
  por_escrito: 'escrever',
  sobrecarga: 'tapar os ouvidos',
};

export const TEXTOS_COMUNICAR = {
  titulo: 'Preciso comunicar agora',
  subtitulo: 'Toque num cartão para mostrar em tela cheia. Nada é enviado a ninguém.',
  novoCartao: 'Criar cartão',
  formTitulo: 'Meu cartão novo',
  campoFrase: 'Frase do cartão',
  campoFraseDica: 'Escreva do seu jeito. Exemplo: Posso usar meu fone de ouvido?',
  adicionar: 'Salvar cartão',
  cancelar: 'Cancelar',
  avisoVazio: 'Escreva uma frase antes de salvar.',
  apagarCartao: 'Apagar cartão',
  confirmarApagar: 'Apagar este cartão? Não dá para desfazer.',
  falarDeNovo: 'Falar em voz alta',
  fechar: 'Fechar',
  rodape: 'Estes cartões não substituem a comunicação alternativa (CAA). Não são para emergências.',
  linkNoPerfil: 'Comunicar agora',
  descricaoLinkNoPerfil: 'Frases prontas para mostrar quando falar fica difícil.',
} as const;
