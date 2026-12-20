// Textos fixos da tela do perfil (S11). NUNCA texto de pergunta: títulos e respostas vêm do motor
// (src/engine/perfil.ts), que lê src/data/questionario-perfil.json. Linguagem da regra 6 do CLAUDE.md.
// Fica ao lado da tela, e não em src/app/textos-interface.ts, para não disputar o arquivo com outras
// sprints; o CEO pode juntar as duas tabelas quando quiser. Só português do Brasil por enquanto.

export const TEXTOS_PERFIL = {
  tituloSemNome: 'Meu perfil',
  apoio:
    'Aqui está o perfil como ele fica pronto. Cada resposta mostra quem a deu. Quando a família acrescenta algo, a resposta da pessoa continua aqui, ao lado.',
  acoes: 'O que você quer fazer agora',
  compartilhar: 'Compartilhar',
  verComo: 'Ver como',
  /** Continuação só para leitor de tela: o nome acessível começa pelo texto visível "Ver como". */
  verComoApoio: ' outra pessoa vê este perfil',
  continuar: 'Continuar respondendo',
  souAssim: 'Sou assim:',
  trocarAvatar: 'Trocar avatar',
  /** Títulos dos três blocos do cartão curto no topo (S49, D32). */
  cartaoBlocos: {
    comunico: 'Como me comunico',
    ajuda: 'O que me ajuda',
    evite: 'Evite',
  },
  montadoPelaPessoa: 'Montado pela própria pessoa',
  /** Parte do título que só o leitor de tela ouve; na tela fica só o nome. */
  perfilDe: 'Perfil de',
  compartilharBloqueado:
    'Compartilhar fica bloqueado: este perfil ainda não foi autorizado pela pessoa.',
  ouvirSecao: 'Ouvir esta seção',
  condicaoNota:
    'Esta seção aparece porque foi escolhido contar. Quem vê cada seção você decide na hora de compartilhar.',
  semRevisao: 'Ainda não revisado',
  tudoCertoTitulo: 'Revisou tudo?',
  tudoCertoTexto: 'Ao marcar, o perfil fica como revisado. Você pode mudar o que quiser depois.',
  tudoCertoNovasTexto:
    'Entraram respostas novas depois da última revisão. Confira e marque de novo.',
  tudoCerto: 'Está tudo certo',
  salvando: 'Salvando...',
  naoMarcou: 'Não deu para marcar agora. Tente de novo.',
  vazioTitulo: 'O perfil ainda está vazio',
  vazioTexto: 'Responda algumas perguntas e as respostas aparecem aqui, organizadas por assunto.',
  erroTitulo: 'Não deu para abrir o perfil agora.',
  erroTexto: 'Suas respostas não se perderam. Tente de novo em instantes.',
  tentarDeNovo: 'Tentar de novo',
} as const;

export function tituloDoPerfil(nome: string | null): string {
  return nome ? `Perfil de ${nome}` : TEXTOS_PERFIL.tituloSemNome;
}

export function textoMontadoComAjuda(relacao: string | null): string {
  return relacao ? `Montado com ajuda (${relacao})` : 'Montado com ajuda';
}

export function textoMontadoPelaFamilia(relacao: string | null): string {
  return relacao ? `Montado pela família (${relacao})` : 'Montado pela família';
}

/** Nome acessível do botão "Ouvir esta seção": começa pelo texto visível e diz qual seção. */
export function nomeOuvirSecao(tituloDaSecao: string): string {
  return `${TEXTOS_PERFIL.ouvirSecao}: ${tituloDaSecao}`;
}

export function textoRevisadoEm(data: string): string {
  return `Revisado em ${data}`;
}

export function textoSecoesNovas(titulos: string[]): string {
  return `Respostas novas em: ${titulos.join(', ')}.`;
}

export function textoAprovadoEm(data: string): string {
  return `Pronto! Este perfil foi marcado como revisado em ${data}.`;
}
