// Textos da navegação do topo (S59). "Entrar", "Sair" e "Meus perfis" vêm da tabela das telas de
// conta, para o rótulo ser o mesmo em todo lugar; "Comunicar agora" é o nome da própria tela.
import { TEXTOS_COMUNICAR } from '../features/comunicar/textos-comunicar';
import { TEXTOS_PERFIS } from '../features/entrar/textos';

export const TEXTOS_NAVEGACAO = {
  /** Nome da região, para quem usa leitor de tela. */
  nome: 'Navegação principal',
  /** Botão que abre e fecha a lista no celular. */
  menu: 'Menu',
  entrar: TEXTOS_PERFIS.entrar,
  sair: TEXTOS_PERFIS.sair,
  meusPerfis: TEXTOS_PERFIS.meusPerfis,
  meuPerfil: 'Meu perfil',
  comunicar: TEXTOS_COMUNICAR.linkNoPerfil,
} as const;
