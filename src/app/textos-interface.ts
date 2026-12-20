// Textos fixos da interface (botões, avisos de tela). NUNCA texto de pergunta: esse vem só de
// src/data/questionario-perfil.json. Linguagem da regra 6 do CLAUDE.md (o que ajuda, nada de déficit).
// O produto está só em português do Brasil; se entrar outro idioma, esta tabela vira uma por idioma.

export const TEXTOS_INTERFACE = {
  voltar: 'Voltar',
  naoSei: 'Não sei',
  pular: 'Pular',
  continuar: 'Continuar',
  ouvir: 'Ouvir',
  ouvirPergunta: 'Ouvir a pergunta',
  pararDeOuvir: 'Parar de ouvir',
  salvoSozinho: 'Tudo é salvo sozinho.',
  grupoAcoes: 'Ações da pergunta',
  semResposta: 'Escolha uma resposta, "Não sei" ou "Pular".',
  semRespostaObrigatoria: 'Escolha uma resposta para continuar.',
  semRespostaNaoSei: 'Escolha uma resposta ou "Não sei".',
  semRespostaPular: 'Escolha uma resposta ou "Pular".',
  naoSalvou: 'Não deu para salvar. Suas respostas seguem na tela; tente de novo.',

  // Wizard (S08)
  carregando: 'Carregando...',
  perfilNaoEncontrado: 'Não encontramos este perfil.',
  perfilNaoEncontradoApoio: 'Talvez tenha sido apagado. Volte para Meus perfis.',
  comecarNovo: 'Começar um perfil novo',
  irParaInicio: 'Ir para o início',
  campoOutro: 'Outra resposta (opcional)',
  avisoCrise: 'Não use contenção física, ameaças ou castigo.',
  avisoCriseApoio: 'Este perfil não é documento médico.',
  avisoSemNaoSei: 'Se ainda não perguntou, volte e escolha "Ainda não perguntamos".',
  pararDepois: 'Parar e continuar depois',
  pausaTitulo: 'Hora de uma pausa',
  pausaTexto: 'Respire um pouco. Continue quando quiser.',
  fimTitulo: 'Pronto, chegou ao fim!',
  fimTexto: 'Tudo salvo. Revise seu perfil antes de mostrar a alguém.',
  verMeuPerfil: 'Ver meu perfil',
  falarNome: 'Falar o nome',
  falarNomeRotulo: 'Falar o nome para o aparelho escrever',
  falarNomeParar: 'Parar de ouvir',
  falarNomeOuvindo: 'Estou ouvindo. Pode falar.',
  falarNomeApoio: 'Sua voz passa pelo serviço do navegador para virar texto.',
  falarNomeErro: 'Não deu para ouvir. Você pode escrever o nome.',
  // Camada 3 (S20): sugestão de ler as perguntas sozinho, depois de a pessoa usar o "Ouvir" várias vezes.
  sugestaoLeituraPergunta: 'Quer que eu leia as perguntas sozinho?',
  sugestaoLeituraSim: 'Sim, pode ler',
  sugestaoLeituraNao: 'Agora não',
  leituraSozinhaLigada: 'Certo. Vou ler cada pergunta sozinho.',
  leituraSozinhaDesligada: 'Certo, parei de ler sozinho. O "Ouvir a pergunta" continua aqui.',
  pararDeLerSozinho: 'Parar de ler sozinho',
  // Assunto do título da aba no wizard ("Antes de começar — Prisma"); a pergunta usa `textoProgresso`.
  abaAbertura: 'Antes de começar',
  abaQuestionario: 'Questionário',
  paradoTitulo: 'Tudo bem, paramos aqui.',
  paradoTexto: 'Nada foi guardado. Volte quando um adulto responsável puder autorizar.',
  // Início (S44a): a frase de antes, dividida em duas (balão do esquilo + apoio) e as três vantagens.
  inicioBalao: 'Monte um perfil para contar quem você é e do que precisa.',
  inicioApoio:
    'Pode ser o seu ou o de alguém da família. Você escolhe quem vê cada parte do perfil.',
  inicioVantagemLeitura: 'Perguntas do seu jeito: ler, ouvir ou ver figuras.',
  inicioVantagemQuemVe: 'Escola, saúde ou trabalho: cada um vê só o que você liberar.',
  inicioVantagemRevogar: 'Tire o acesso de alguém quando quiser.',
} as const;

/** Abertura não entra no contador do questionário: "Antes de começar: 3 de 11". */
export function textoProgressoAbertura(posicao: number, total: number): string {
  return `Antes de começar: ${posicao} de ${total}`;
}

/** "Pergunta 3 de 12": o número e o total vêm do motor (contador). */
export function textoProgresso(posicao: number, total: number): string {
  return `Pergunta ${posicao} de ${total}`;
}
