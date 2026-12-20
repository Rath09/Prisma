// Textos fixos das telas de entrar e de "Meus perfis". Nada de texto de pergunta aqui.
// Linguagem da regra 6 do CLAUDE.md. Produto só em português do Brasil.

export const TEXTOS_ENTRAR = {
  tituloEntrar: 'Entrar',
  tituloCriar: 'Criar conta',
  apoioEntrar: 'Use o e-mail e a senha da sua conta.',
  apoioCriar: 'Com conta, suas respostas ficam guardadas.',
  abaEntrar: 'Já tenho conta',
  abaCriar: 'Criar conta',
  grupoAbas: 'Escolha o que quer fazer',
  email: 'E-mail',
  senha: 'Senha',
  dicaSenha: 'Pelo menos 8 caracteres.',
  mostrarSenha: 'Mostrar a senha',
  botaoEntrar: 'Entrar',
  botaoCriar: 'Criar conta e começar',
  enviando: 'Aguarde...',
  faltaEmail: 'Falta escrever o e-mail.',
  faltaSenha: 'Falta escrever a senha.',
  senhaCurta: 'A senha precisa ter pelo menos 8 caracteres.',
  testarSemConta: 'Testar sem criar conta',
  testarApoio: 'Sem e-mail e sem senha. Ao sair, o teste some.',
  avisoTestando: 'Teste sem conta. Ele some ao sair.',
  naoConfigurado: 'O servidor não está ligado aqui. A equipe precisa conferir o .env.local.',
} as const;

export const TEXTOS_PERFIS = {
  titulo: 'Meus perfis',
  apoio: 'Perfis que você montou ou ajuda a montar.',
  vazioTitulo: 'Você ainda não tem um perfil.',
  vazioApoio: 'Leva poucos minutos. Suas respostas ficam guardadas.',
  comecar: 'Começar um perfil',
  comecarOutro: 'Começar outro perfil',
  verPerfil: 'Ver perfil',
  sair: 'Sair',
  entrar: 'Entrar',
  meusPerfis: 'Meus perfis',
  paradoSalvo: 'Tudo salvo. Depois, continue de onde parou.',
  comecouTitulo: 'Um perfil que você começou',
  comecouApoio: 'Ainda não terminou. As respostas ficam só neste aparelho.',
  comecouContinuar: 'Continuar de onde parei',
  comecouEm: 'Última resposta em',
  erro: 'Não deu para carregar seus perfis agora.',
  tentarDeNovo: 'Tentar de novo',
  criadoEm: 'Criado em',
  faixas: {
    ate11: 'Até 11 anos',
    '12a17': '12 a 17 anos',
    '18mais': '18 anos ou mais',
  } as Record<string, string>,
  modos: {
    pessoa: 'Montado pela própria pessoa',
    familia_autorizada: 'Montado pela família, com autorização da pessoa',
    familia_sem_autorizacao: 'Montado pela família, sem autorização da pessoa (sem compartilhar)',
  } as Record<string, string>,
} as const;

export const TEXTOS_CRIAR_PERFIL = {
  criando: 'Criando o seu perfil...',
  erroTitulo: 'Não deu para criar o perfil agora.',
  erroApoio: 'Suas respostas continuam guardadas neste aparelho. Tente de novo.',
  tentarDeNovo: 'Tentar de novo',
  voltar: 'Voltar às perguntas',
} as const;
