// Textos novos do perfil do dono e do convidado na proposta A da S42 (S44b). Ficam num arquivo só
// deste trabalho, e não em src/app/textos-interface.ts, para não disputar aquele arquivo com a S44a;
// o CEO pode juntar as tabelas depois. O convidado importa daqui. Só português do Brasil.
// Linguagem da regra 6 do CLAUDE.md.

export const TEXTOS_VISUAL = {
  /** Nome da faixa fixa de baixo do perfil (revisar e compartilhar), para leitor de tela. */
  barraNome: 'Revisão e compartilhamento',
  /** Legenda dos selos no guia do convidado (antes uma frase só, agora uma linha por origem). */
  legendaSemSelo: 'Sem selo: foi a própria pessoa.',
  legendaComApoio: '"Com apoio de…": a pessoa respondeu com ajuda.',
  legendaFamiliaDiz:
    '"A família diz": alguém da família respondeu, e a resposta da pessoa aparece ao lado.',
  /** Texto curto ao lado do X do cabeçalho da pergunta (o nome acessível continua "Parar e continuar depois"). */
  pausar: 'Pausar',
} as const;
