// Textos fixos da tela de compartilhar (S12). NUNCA texto de pergunta: títulos de seção e respostas vêm
// do motor (src/engine/perfil.ts). Linguagem da regra 6 do CLAUDE.md. Fica ao lado da tela, como
// src/features/perfil/textos-perfil.ts. Só português do Brasil por enquanto.
import type { PapelVisualizacao } from '../../engine/tipos';
import type { DiasDeValidade } from './dados';

/** Nome curto de cada papel, para o botão, a lista e a frase "visto por". A descrição vem do JSON. */
export const NOMES_DOS_PAPEIS: Record<PapelVisualizacao, string> = {
  professor: 'Professor ou escola',
  saude: 'Profissional de saúde',
  terapeuta: 'Terapeuta',
  trabalho: 'Gestor ou colega de trabalho',
  lazer: 'Treinador ou instrutor',
  cuidador: 'Cuidador',
  familia: 'Familiar',
};

export const TEXTOS_COMPARTILHAR = {
  /** Assunto do título da aba ("Compartilhar — Prisma"). */
  tituloAba: 'Compartilhar',
  tituloSemNome: 'Compartilhar o perfil',
  apoio: 'Você escolhe quem vê e quais partes. Pode parar quando quiser: o link deixa de abrir.',
  voltarAoPerfil: 'Voltar ao perfil',

  bloqueadoTitulo: 'Compartilhar está bloqueado',
  bloqueadoTexto:
    'Este perfil ainda não foi autorizado pela pessoa, então não dá para criar links. Dá para seguir montando.',

  quemTitulo: 'Quem vai ver?',
  parteTitulo: 'O que essa pessoa vai ver',
  parteApoio: 'Já marcamos o que costuma ajudar quem tem esse papel. Mude se quiser.',
  parteCondicaoAviso: 'Fica desmarcada de propósito. Marque só se quiser que essa pessoa veja.',
  semPartes: 'Escolha pelo menos uma parte para compartilhar.',
  perfilVazio: 'O perfil ainda não tem respostas. Responda algumas perguntas antes.',
  validadeTitulo: 'Por quanto tempo o link vale?',

  previaAbrir: 'Ver como',
  previaFechar: 'Fechar a prévia',
  previaTitulo: 'Assim essa pessoa vai ver',
  previaApoio: 'Só uma prévia: ninguém é avisado e não conta como "visto".',
  previaVazia: 'Marque pelo menos uma parte para ver a prévia.',

  criarLink: 'Criar link',
  criando: 'Criando o link...',
  erroCriar: 'Não deu para criar o link agora. Tente de novo.',
  semPermissaoCriar: 'Só a pessoa ou um familiar autorizado pode compartilhar este perfil.',

  linkCriadoTitulo: 'Link criado',
  linkCriadoTexto:
    'Copie e envie agora. Por segurança, o link não aparece de novo depois que você sair.',
  linkCampo: 'Link para enviar',
  copiar: 'Copiar link',
  copiado: 'Link copiado.',
  naoCopiou: 'Não deu para copiar. Selecione o link acima e copie.',
  criarOutro: 'Criar outro link',

  listaTitulo: 'Links que você já criou',
  listaVazia: 'Você ainda não criou nenhum link.',
  listaCarregando: 'Carregando os links...',
  listaSemPermissao: 'Só a pessoa ou um familiar autorizado vê os links deste perfil.',
  listaErro: 'Não deu para mostrar os links agora.',
  tentarDeNovo: 'Tentar de novo',
  nuncaVisto: 'Ainda ninguém abriu este link.',
  revogar: 'Parar de compartilhar',
  revogando: 'Parando...',
  revogado: 'Você parou de compartilhar. Este link não abre mais.',
  naoRevogou: 'Não deu para parar de compartilhar agora. Tente de novo.',
  linkCriadoRevogado: 'Você parou de compartilhar. O link não abre mais. Se quiser, crie outro.',
} as const;

export function tituloCompartilhar(nome: string | null): string {
  return nome ? `Compartilhar o perfil de ${nome}` : TEXTOS_COMPARTILHAR.tituloSemNome;
}

export function textoDias(dias: DiasDeValidade): string {
  return `${dias} dias`;
}

export function textoVerComo(nomePapel: string): string {
  return `${TEXTOS_COMPARTILHAR.previaAbrir} ${nomePapel.toLocaleLowerCase('pt-BR')}`;
}

export function textoVistoPor(nomePapel: string, data: string, vezes: number): string {
  const base = `Visto por ${nomePapel.toLocaleLowerCase('pt-BR')} em ${data}`;
  return vezes > 1 ? `${base} (${vezes} vezes)` : base;
}

export function textoParaPapel(nomePapel: string): string {
  return `Para: ${nomePapel}`;
}

export function textoPartes(titulos: string[]): string {
  return `Partes: ${titulos.join(', ')}`;
}

export function textoValeAte(data: string): string {
  return `Vale até ${data}`;
}

export function textoCriadoEm(data: string): string {
  return `Criado em ${data}`;
}

export function textoRevogadoEm(data: string): string {
  return `Compartilhamento parado em ${data}`;
}

export function textoExpirouEm(data: string): string {
  return `Expirou em ${data}`;
}

export function rotuloRevogar(nomePapel: string, data: string): string {
  return `Parar de compartilhar o link para ${nomePapel.toLocaleLowerCase('pt-BR')}, criado em ${data}`;
}

export function rotuloRevogando(nomePapel: string, data: string): string {
  return `Parando de compartilhar o link para ${nomePapel.toLocaleLowerCase('pt-BR')}, criado em ${data}`;
}
