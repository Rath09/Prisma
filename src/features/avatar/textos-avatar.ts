// Textos fixos da tela de escolher o avatar (S37b). Só português do Brasil por enquanto.
// Os nomes das cores e das figuras são Record sobre as listas de src/lib/avatar.ts: se uma lista
// ganhar item novo, o compilador pede o nome aqui.

import type { CorAvatar, FiguraAvatar } from '../../lib/avatar';

export const TEXTOS_AVATAR = {
  titulo: 'Escolha o avatar do perfil',
  apoio: 'Aparece no topo do perfil. Escolha iniciais ou figura, e uma cor.',
  previa: 'Como vai ficar',
  grupoFormato: 'O que aparece no círculo',
  iniciais: 'Iniciais',
  grupoCor: 'Cor',
  salvar: 'Salvar avatar',
  salvando: 'Salvando...',
  tentarDeNovo: 'Tentar de novo',
  voltar: 'Voltar ao perfil',
  erroSalvar: 'Não deu para salvar. O perfil continua como estava. Tente de novo.',
  erroSemPermissao:
    'Só a pessoa do perfil, ou quem cuida dele com autorização dela, pode trocar o avatar.',
  erroTitulo: 'Não deu para abrir esta tela agora.',
  erroTexto: 'Nada se perdeu. Tente de novo em instantes.',
} as const;

export const NOME_DA_COR: Record<CorAvatar, string> = {
  azul: 'Azul',
  verde: 'Verde',
  rosa: 'Rosa',
  roxo: 'Roxo',
  laranja: 'Laranja',
  grafite: 'Grafite',
};

export const NOME_DA_FIGURA: Record<FiguraAvatar, string> = {
  trem: 'Trem',
  futebol: 'Futebol',
  musica: 'Música',
  videogame: 'Videogame',
  desenhar: 'Desenhar',
  tartaruga: 'Tartaruga',
};
