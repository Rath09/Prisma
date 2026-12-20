// Textos fixos de "Dica que funcionou" (S21b, regra 10): o bloco nas seções, o formulário do
// convidado e a tela do dono. NUNCA texto de pergunta. Linguagem da regra 6 do CLAUDE.md: uma dica é
// uma estratégia que ajudou, nunca contagem de comportamento. Só português do Brasil por enquanto.
import { NOMES_DOS_PAPEIS } from '../compartilhar/textos-compartilhar';

export const LIMITE_DICA = 140;

export const TEXTOS_DICAS = {
  // ---- bloco dentro da seção (convidado e dono) ----
  tituloUma: 'Dica que funcionou',
  tituloVarias: 'Dicas que funcionaram',

  // ---- formulário do convidado ----
  sugerir: 'Sugerir uma dica que funcionou',
  campoRotulo: 'Uma dica que funcionou',
  campoApoio: 'Uma frase sobre algo que ajudou. A pessoa vê antes de aparecer no perfil.',
  campoExemplo: 'Por exemplo: avisar com antecedência quando a atividade vai mudar.',
  limiteAtingido: `Chegou ao limite de ${LIMITE_DICA} caracteres.`,
  enviar: 'Enviar',
  enviando: 'Enviando...',
  cancelar: 'Cancelar',
  enviada: 'Dica enviada. A pessoa vê antes de aparecer no perfil.',
  erroVazio: 'Escreva a dica antes de enviar.',
  erroLinkInativo: 'Este link não está mais ativo. Peça um link novo a quem enviou este.',
  erroSecao: 'Esta parte não está liberada neste link, então não dá para sugerir uma dica aqui.',
  erroTextoInvalido: `A dica precisa ter de 1 a ${LIMITE_DICA} caracteres.`,
  erroLimite: 'Você já enviou 10 dicas hoje por este link. Tente de novo amanhã.',
  erroGeral: 'Não deu para enviar agora. Confira sua conexão e tente de novo.',

  // ---- tela do dono ----
  tituloAba: 'Dicas que chegaram',
  tituloSemNome: 'Dicas que chegaram',
  apoio:
    'Quem recebeu um link do perfil pode sugerir uma frase sobre algo que ajudou. Nada aparece no perfil sem a sua aprovação.',
  voltarAoPerfil: 'Voltar ao perfil',
  pendentesTitulo: 'Esperando por você',
  pendentesVazio: 'Nenhuma dica esperando agora.',
  aprovadasTitulo: 'Já estão no perfil',
  aprovadasVazio: 'Ainda não há dicas no perfil.',
  aprovar: 'Aprovar',
  recusar: 'Recusar',
  tirar: 'Tirar do perfil',
  salvando: 'Salvando...',
  aprovou: 'Dica aprovada. Ela já aparece no perfil, na parte certa.',
  recusou: 'Dica recusada. Ela não vai aparecer no perfil.',
  tirou: 'Dica tirada do perfil.',
  naoSalvou: 'Não deu para salvar agora. Tente de novo.',
  semPermissao: 'Só a pessoa ou um familiar autorizado vê e decide sobre as dicas deste perfil.',
  erroTitulo: 'Não deu para mostrar as dicas agora.',
  erroTexto: 'Nada se perdeu. Tente de novo em instantes.',
  tentarDeNovo: 'Tentar de novo',
  carregando: 'Carregando as dicas...',
} as const;

/** "Dica de professor ou escola"; sem papel (link apagado), "Dica de quem recebeu um link". */
export function textoDicaDe(papel: string | null): string {
  const nome = papel ? (NOMES_DOS_PAPEIS as Record<string, string | undefined>)[papel] : undefined;
  return nome ? `Dica de ${nome.toLocaleLowerCase('pt-BR')}` : 'Dica de quem recebeu um link';
}

export function textoContador(n: number): string {
  return `${n} de ${LIMITE_DICA} caracteres`;
}

/** Nome acessível do botão "Sugerir": começa pelo texto visível e diz em qual seção. */
export function nomeSugerir(tituloDaSecao: string): string {
  return `${TEXTOS_DICAS.sugerir} em ${tituloDaSecao}`;
}

export function tituloDicasDoDono(nome: string | null): string {
  return nome ? `Dicas que chegaram para ${nome}` : TEXTOS_DICAS.tituloSemNome;
}

/** O link do perfil do dono: com pendentes, só o número, sem alarde; sem pendentes, só o nome. */
export function textoLinkDicas(pendentes: number): string {
  return pendentes > 0 ? `${TEXTOS_DICAS.tituloAba} (${pendentes})` : TEXTOS_DICAS.tituloAba;
}

export function textoSugeridaPor(papel: string | null, data: string): string {
  const nome = papel ? (NOMES_DOS_PAPEIS as Record<string, string | undefined>)[papel] : undefined;
  return nome
    ? `Sugerida por ${nome.toLocaleLowerCase('pt-BR')} em ${data}`
    : `Sugerida em ${data}`;
}

export function textoDaSecao(titulo: string): string {
  return `Parte do perfil: ${titulo}`;
}

/** Nome acessível dos botões de cada dica: começa pelo texto visível e cita a dica. */
export function nomeDecisao(acao: string, texto: string): string {
  return `${acao}: ${texto}`;
}
