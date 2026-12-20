import type { Origem, RespostaSalva } from '../tipos';

// Ajudantes para escrever fixtures (dados fictícios) sem repetir o formato de RespostaSalva.

export interface OpcoesResposta {
  origem: Origem;
  relacao?: string | null;
  acrescimo?: boolean;
  criadoEm: string;
  texto?: string;
  naoSei?: boolean;
}

/** Cria uma `RespostaSalva` com os valores das opções escolhidas. */
export function resposta(perguntaId: string, valores: string[], o: OpcoesResposta): RespostaSalva {
  return {
    pergunta_id: perguntaId,
    valores,
    texto_outro: o.texto ?? null,
    nao_sei: o.naoSei,
    origem: o.origem,
    ajudante_relacao: o.relacao ?? null,
    e_acrescimo: o.acrescimo ?? false,
    criado_em: o.criadoEm,
  };
}
