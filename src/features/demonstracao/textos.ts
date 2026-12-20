// Textos fixos da demonstração (S18b). Nenhum texto de pergunta aqui. Linguagem da regra 6 do
// CLAUDE.md. Os dois perfis são fictícios (seeds Bruno e Theo). Só português do Brasil por enquanto.

export const TEXTOS_DEMONSTRACAO = {
  /** Botão da `/` e de `/entrar`. */
  verDemonstracao: 'Ver demonstração',
  titulo: 'Ver uma demonstração',
  apoio: 'Escolha um perfil de exemplo. Sem conta e sem escrever nada.',
  avisoFicticio: 'Dados fictícios, só para demonstração.',
  grupo: 'Escolha uma demonstração',
  bruno: {
    nome: 'Bruno, 24 anos',
    linha: 'Adulto que montou o próprio perfil.',
    botao: 'Ver o perfil do Bruno',
  },
  theo: {
    nome: 'Theo, 8 anos (com a mãe)',
    linha: 'Criança. A mãe ajudou a montar, e você faz o papel dela.',
    botao: 'Ver o perfil do Theo',
  },
  erroLimite: 'Você já abriu 3 demonstrações. Use uma de Meus perfis.',
  erroGenerico: 'Não deu para abrir a demonstração agora. Tente de novo.',
  irParaMeusPerfis: 'Ir para Meus perfis',
  voltar: 'Voltar ao início',
  /** Chip no topo do perfil cujo nome termina em "(demonstração)". */
  faixaPerfil: 'Demonstração. Os dados são fictícios.',
} as const;

export type PersonaDemo = 'bruno' | 'theo';
